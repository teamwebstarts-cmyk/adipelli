import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { AxiosError } from 'axios';

import { searchService } from '../../services';

export type ScanLookupResult = {
  upc: string;
  productId?: string;
  productName?: string;
};

export type ScanErrorReason = 'not_found' | 'network' | 'invalid';

/**
 * Minimum number of digits we'll accept before calling the backend. Anything
 * shorter is almost certainly a misread barcode or a typo — better to surface
 * that locally than to spend an API round-trip.
 */
const MIN_UPC_LENGTH = 6;
/** Hard cap that matches the longest EAN-13 + a checksum digit. */
const MAX_UPC_LENGTH = 14;

function normalizeUpc(raw: string): string {
  return raw.replace(/\D/g, '');
}

function isLikelyValidUpc(raw: string): boolean {
  const digits = normalizeUpc(raw);
  return digits.length >= MIN_UPC_LENGTH && digits.length <= MAX_UPC_LENGTH;
}

/**
 * Best-effort detection of a "product not found" 404 from the backend. The
 * search service wraps the call in try/catch and returns an empty result for
 * not-found, so this branch fires only when something downstream bubbles the
 * 404 to us (e.g. a permissive interceptor or a future backend change).
 */
function looksLikeNotFound(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const ax = err as AxiosError<{ error?: string; code?: string }>;
  if (ax.response?.status === 404) return true;
  const body = ax.response?.data as { error?: string; code?: string } | undefined;
  if (body && (body.code === 'NOT_FOUND' || /not\s*found/i.test(body.error ?? ''))) {
    return true;
  }
  // Network errors (no response, ECONNABORTED, ETIMEDOUT, ERR_NETWORK) are
  // surfaced via `isNetworkError` from apiConfig.
  return false;
}

function isNetworkError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const ax = err as AxiosError;
  if (!ax.code && !ax.message) return false;
  const code = (ax.code || '').toLowerCase();
  const msg = (ax.message || '').toLowerCase();
  return (
    code === 'err_network' ||
    code === 'econnaborted' ||
    code === 'etimedout' ||
    code === 'enotfound' ||
    code === 'econnrefused' ||
    msg.includes('network error') ||
    msg.includes('network request failed')
  );
}

/**
 * Resolves a scanned or manually entered UPC via the Find API.
 * Navigates to scan-success or scan-error — never uses Alert dialogs.
 */
export function useScanUpcLookup() {
  const navigation = useNavigation<any>();
  const [lookingUp, setLookingUp] = useState(false);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const resolveUpcLookup = useCallback(
    async (rawUpc: string) => {
      const upc = normalizeUpc(rawUpc);
      if (!upc || inFlightRef.current) return;

      if (!isLikelyValidUpc(upc)) {
        if (mountedRef.current) {
          navigation.navigate('scan-error', { upc, reason: 'invalid' });
        }
        return;
      }

      inFlightRef.current = true;
      setLookingUp(true);

      try {
        const result = await searchService.getByUpc(upc);
        if (!mountedRef.current) return;
        const product = result?.product;

        if (product) {
          const productId = product._id || product.productId;
          if (productId) {
            searchService
              .record({
                term: product.name || upc,
                type: 'product',
                targetId: productId,
              })
              .catch(() => { });
          }

          navigation.navigate('scan-success', {
            upc,
            productId: productId || undefined,
            productName: product.name,
          });
          return;
        }

        navigation.navigate('scan-error', { upc, reason: 'not_found' });
      } catch (err) {
        if (!mountedRef.current) return;
        const reason: ScanErrorReason = looksLikeNotFound(err) ? 'not_found' : 'network';
        navigation.navigate('scan-error', { upc, reason });
      } finally {
        if (mountedRef.current) {
          setLookingUp(false);
        }
        inFlightRef.current = false;
      }
    },
    [navigation],
  );

  const resetLookupGuard = useCallback(() => {
    inFlightRef.current = false;
  }, []);

  return { resolveUpcLookup, lookingUp, resetLookupGuard };
}
