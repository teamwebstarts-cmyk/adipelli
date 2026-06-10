import { useCallback, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';

import { searchService } from '../../services';

export type ScanLookupResult = {
  upc: string;
  productId?: string;
  productName?: string;
};

/**
 * Resolves a scanned or manually entered UPC via the Find API.
 * Navigates to scan-success or scan-error — never uses Alert dialogs.
 */
export function useScanUpcLookup() {
  const navigation = useNavigation<any>();
  const [lookingUp, setLookingUp] = useState(false);
  const inFlightRef = useRef(false);

  const resolveUpcLookup = useCallback(
    async (rawUpc: string) => {
      const upc = rawUpc.trim();
      if (!upc || inFlightRef.current) return;

      inFlightRef.current = true;
      setLookingUp(true);

      try {
        const result = await searchService.getByUpc(upc);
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
              .catch(() => {});
          }

          navigation.navigate('scan-success', {
            upc,
            productId: productId || undefined,
            productName: product.name,
          });
          return;
        }

        navigation.navigate('scan-error', { upc });
      } catch {
        navigation.navigate('scan-error', { upc });
      } finally {
        setLookingUp(false);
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
