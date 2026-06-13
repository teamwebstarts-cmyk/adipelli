/**
 * Smart Basket hook (Find app) — extracted from the previous SmartBasketSheet
 * so it can be reused by both the new `SmartBasketScreen` and the cart screen.
 *
 * Behavior contract (unchanged):
 *  - Hydrates from session cache → AsyncStorage → saved basket → default load.
 *  - Persists `selectedComparisonKeys` to the saved basket on every toggle.
 *  - Exposes the typeahead / compare-search flow exactly as before.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { dealsHubService, searchService } from '../../../services';
import { resolveImageUrl } from '../../../services/utils';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';

import { type ComparisonItem } from './smartBasketAssets';

const SMART_BASKET_LOCAL_KEY = '@find/smart-basket-v2';
const DEFAULT_CACHE_TTL_MS = 60 * 60 * 1000;

type Suggestion = {
  comparisonKey: string;
  productId: string;
  productName: string;
  category?: string;
  image?: string;
};

type CompareOutcome =
  | { kind: 'multi' }
  | { kind: 'single'; storeName: string; price: number | null; productName: string; storeId: string }
  | { kind: 'none'; productName: string };

export type SuggestServiceResponse = {
  products: Array<{
    id?: string;
    _id?: string;
    productId?: string;
    name: string;
    category?: string;
    image?: string;
  }>;
};

type SmartBasketState = {
  comparisonItems: ComparisonItem[];
  selectedKeys: string[];
  defaultKeys: string[];
  hasManualSelection: boolean;
  savedBasketId: string | null;
  loadedAt: number;
};

let sessionSmartBasketCache: SmartBasketState | null = null;

export type UseSmartBasketArgs = {
  visible: boolean;
  lat?: number;
  lng?: number;
  addedItems: IDealCard[];
};

export type UseSmartBasketResult = {
  loading: boolean;
  comparisonItems: ComparisonItem[];
  selectedKeys: string[];
  defaultKeys: string[];
  hasManualSelection: boolean;
  savedBasketId: string | null;

  searchQuery: string;
  setSearchQuery: (q: string) => void;
  suggestions: Suggestion[];
  typeaheadLoading: boolean;
  clearSearch: () => void;
  selectSuggestionAndCompare: (s: Suggestion) => Promise<void>;

  compareLoading: boolean;
  compareSearchTerm: string;
  compareOutcome: CompareOutcome | null;

  toggleSaved: (key: string) => void;
};

export function useSmartBasket({ visible, lat, lng, addedItems }: UseSmartBasketArgs): UseSmartBasketResult {
  const [loading, setLoading] = useState(false);
  const [comparisonItems, setComparisonItems] = useState<ComparisonItem[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [defaultKeys, setDefaultKeys] = useState<string[]>([]);
  const [hasManualSelection, setHasManualSelection] = useState(false);
  const [savedBasketId, setSavedBasketId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [typeaheadLoading, setTypeaheadLoading] = useState(false);

  const [compareLoading, setCompareLoading] = useState(false);
  const [compareSearchTerm, setCompareSearchTerm] = useState('');
  const [compareOutcome, setCompareOutcome] = useState<CompareOutcome | null>(null);

  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const initializedRef = useRef(false);
  const addedItemsKey = useMemo(
    () => addedItems.map((item) => String(item.productId)).join(','),
    [addedItems],
  );

  const applyState = useCallback((payload: SmartBasketState) => {
    setComparisonItems(payload.comparisonItems);
    setSelectedKeys(payload.selectedKeys);
    setDefaultKeys(payload.defaultKeys);
    setHasManualSelection(payload.hasManualSelection);
    setSavedBasketId(payload.savedBasketId);
  }, []);

  useEffect(() => {
    if (!visible || typeof lat !== 'number' || typeof lng !== 'number') return;
    let mounted = true;

    const loadDefaultCards = async () => {
      const response = await dealsHubService.searchSmartBasket({
        lat,
        lng,
        maxComparisons: 18,
        excludeProductIds: addedItems.map((item) => String(item.productId)),
      });
      const defaults = (response.comparisonItems || []) as ComparisonItem[];
      const randomTwo = [...defaults]
        .sort(() => Math.random() - 0.5)
        .slice(0, 2)
        .map((item) => item.comparisonKey);
      const payload: SmartBasketState = {
        comparisonItems: defaults,
        selectedKeys: [],
        defaultKeys: randomTwo,
        hasManualSelection: false,
        savedBasketId: null,
        loadedAt: Date.now(),
      };
      if (!mounted) return;
      applyState(payload);
      await AsyncStorage.setItem(
        SMART_BASKET_LOCAL_KEY,
        JSON.stringify({ ...payload, selectedComparisonKeys: [], id: null }),
      );
      sessionSmartBasketCache = payload;
    };

    const hydrate = async () => {
      if (initializedRef.current && sessionSmartBasketCache) {
        applyState(sessionSmartBasketCache);
        return;
      }
      initializedRef.current = true;

      if (
        sessionSmartBasketCache &&
        Date.now() - sessionSmartBasketCache.loadedAt < DEFAULT_CACHE_TTL_MS
      ) {
        applyState(sessionSmartBasketCache);
        return;
      }

      setLoading(true);
      try {
        const localRaw = await AsyncStorage.getItem(SMART_BASKET_LOCAL_KEY);
        if (localRaw && mounted) {
          const local = JSON.parse(localRaw);
          const localPayload: SmartBasketState = {
            comparisonItems: Array.isArray(local.comparisonItems) ? local.comparisonItems : [],
            selectedKeys: Array.isArray(local.selectedComparisonKeys) ? local.selectedComparisonKeys : [],
            defaultKeys: Array.isArray(local.defaultKeys) ? local.defaultKeys : [],
            hasManualSelection:
              Array.isArray(local.selectedComparisonKeys) && local.selectedComparisonKeys.length > 0,
            savedBasketId: typeof local.id === 'string' ? local.id : null,
            loadedAt: Number(local.loadedAt) || Date.now(),
          };
          applyState(localPayload);
          sessionSmartBasketCache = localPayload;
          if (Date.now() - (Number(local.loadedAt) || 0) < DEFAULT_CACHE_TTL_MS) {
            return;
          }
        }

        const saved = await dealsHubService.listSavedSmartBaskets();
        if (!mounted) return;
        const latest = saved[0];
        if (latest) {
          const payload: SmartBasketState = {
            comparisonItems: (latest.comparisonItems || []) as ComparisonItem[],
            selectedKeys: latest.selectedComparisonKeys || [],
            defaultKeys: [],
            hasManualSelection: (latest.selectedComparisonKeys || []).length > 0,
            savedBasketId: String(latest._id),
            loadedAt: Date.now(),
          };
          applyState(payload);
          await AsyncStorage.setItem(
            SMART_BASKET_LOCAL_KEY,
            JSON.stringify({ ...payload, selectedComparisonKeys: payload.selectedKeys, id: payload.savedBasketId }),
          );
          sessionSmartBasketCache = payload;
          return;
        }
        await loadDefaultCards();
      } catch (error) {
        console.warn('[DealsHub] smart basket hydrate error:', error);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    hydrate();
    return () => {
      mounted = false;
    };
  }, [visible, lat, lng, addedItemsKey, applyState, addedItems]);

  // Typeahead
  useEffect(() => {
    if (!visible) return;
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    const q = searchQuery.trim();
    if (!q) {
      setSuggestions([]);
      setTypeaheadLoading(false);
      return;
    }
    setTypeaheadLoading(true);
    searchDebounce.current = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const response = await searchService.suggest({
          q,
          types: 'product',
          limit: 5,
          ...(typeof lat === 'number' && typeof lng === 'number' ? { lat, lng } : {}),
        });
        if (controller.signal.aborted) return;
        const products = (response?.products || []) as SuggestServiceResponse['products'];
        const seen = new Set<string>();
        const mapped = products
          .filter((p) => {
            const id = String(p.id || p._id || p.productId || p.name);
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          })
          .slice(0, 5)
          .map((p) => ({
            comparisonKey: String(p.id || p._id || p.productId || ''),
            productId: String(p.id || p._id || p.productId || ''),
            productName: p.name,
            category: p.category,
            image: p.image,
          }));
        setSuggestions(mapped);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      } finally {
        if (!controller.signal.aborted) setTypeaheadLoading(false);
      }
    }, 200);

    return () => {
      if (searchDebounce.current) clearTimeout(searchDebounce.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [searchQuery, visible, lat, lng]);

  const selectSuggestionAndCompare = useCallback(
    async (suggestion: Suggestion) => {
      if (typeof lat !== 'number' || typeof lng !== 'number') return;
      setCompareLoading(true);
      setCompareSearchTerm(suggestion.productName);
      setSuggestions([]);
      setSearchQuery('');
      setCompareOutcome(null);
      try {
        const response = await dealsHubService.searchSmartBasket({
          lat,
          lng,
          productIds: [suggestion.productId],
          maxComparisons: 20,
          excludeProductIds: addedItems.map((item) => String(item.productId)),
        });
        const items = (response.comparisonItems || []) as ComparisonItem[];

        if (items.length === 0) {
          setCompareOutcome({ kind: 'none', productName: suggestion.productName });
          return;
        }

        const allOffers = items.flatMap((i) => i.offers);
        const uniqueStores = new Set(allOffers.map((o) => String(o.storeId)));

        if (uniqueStores.size <= 1) {
          const firstOffer = allOffers[0];
          const hasPrice =
            firstOffer?.effectivePrice != null &&
            Number.isFinite(firstOffer.effectivePrice) &&
            firstOffer.effectivePrice > 0;
          setCompareOutcome({
            kind: 'single',
            productName: suggestion.productName,
            storeName: firstOffer?.storeName ?? 'Nearby store',
            storeId: String(firstOffer?.storeId ?? ''),
            price: hasPrice ? firstOffer.effectivePrice : null,
          });
          setComparisonItems(items);
          setSelectedKeys(items.map((i) => i.comparisonKey));
          setDefaultKeys([]);
          setHasManualSelection(true);
          return;
        }

        const keys = items.map((item) => item.comparisonKey);
        setComparisonItems(items);
        setSelectedKeys(keys);
        setDefaultKeys([]);
        setHasManualSelection(true);
        setCompareOutcome({ kind: 'multi' });

        const payload: SmartBasketState = {
          comparisonItems: items,
          selectedKeys: keys,
          defaultKeys: [],
          hasManualSelection: true,
          savedBasketId,
          loadedAt: Date.now(),
        };
        sessionSmartBasketCache = payload;
        await AsyncStorage.setItem(
          SMART_BASKET_LOCAL_KEY,
          JSON.stringify({ ...payload, selectedComparisonKeys: keys, id: savedBasketId }),
        );
      } catch (error) {
        console.warn('[DealsHub] smart basket compare error:', error);
      } finally {
        setCompareLoading(false);
      }
    },
    [lat, lng, savedBasketId, addedItems],
  );

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setSuggestions([]);
    setCompareOutcome(null);
  }, []);

  const saveSelection = useCallback(
    async (nextKeys: string[]) => {
      const selectedSet = new Set(nextKeys);
      const selectedItems = comparisonItems.filter((item) => selectedSet.has(item.comparisonKey));
      const payload = {
        name: 'My Comparison',
        query: searchQuery.trim() || undefined,
        selectedComparisonKeys: nextKeys,
        comparisonItems: selectedItems,
      };
      try {
        await AsyncStorage.setItem(
          SMART_BASKET_LOCAL_KEY,
          JSON.stringify({ id: savedBasketId, ...payload, defaultKeys, loadedAt: Date.now() }),
        );
        if (savedBasketId) {
          await dealsHubService.updateSavedSmartBasket(savedBasketId, payload as unknown as Parameters<typeof dealsHubService.updateSavedSmartBasket>[1]);
        } else {
          const created = await dealsHubService.createSavedSmartBasket(payload as unknown as Parameters<typeof dealsHubService.createSavedSmartBasket>[0]);
          setSavedBasketId(String(created._id));
        }
        sessionSmartBasketCache = {
          comparisonItems,
          selectedKeys: nextKeys,
          defaultKeys,
          hasManualSelection: nextKeys.length > 0,
          savedBasketId: savedBasketId || sessionSmartBasketCache?.savedBasketId || null,
          loadedAt: Date.now(),
        };
      } catch (error) {
        console.warn('[DealsHub] smart basket save error:', error);
      }
    },
    [comparisonItems, defaultKeys, savedBasketId, searchQuery],
  );

  const toggleSaved = useCallback(
    (comparisonKey: string) => {
      const nextKeys = selectedKeys.includes(comparisonKey)
        ? selectedKeys.filter((key) => key !== comparisonKey)
        : [...selectedKeys, comparisonKey];
      setSelectedKeys(nextKeys);
      setHasManualSelection(nextKeys.length > 0);
      if (nextKeys.length === 0) {
        const randomTwo = [...comparisonItems]
          .sort(() => Math.random() - 0.5)
          .slice(0, 2)
          .map((item) => item.comparisonKey);
        setDefaultKeys(randomTwo);
      } else {
        setDefaultKeys([]);
      }
      void saveSelection(nextKeys);
    },
    [comparisonItems, saveSelection, selectedKeys],
  );

  return {
    loading,
    comparisonItems,
    selectedKeys,
    defaultKeys,
    hasManualSelection,
    savedBasketId,
    searchQuery,
    setSearchQuery,
    suggestions,
    typeaheadLoading,
    clearSearch,
    selectSuggestionAndCompare,
    compareLoading,
    compareSearchTerm,
    compareOutcome,
    toggleSaved,
  };
}

export { resolveImageUrl };
