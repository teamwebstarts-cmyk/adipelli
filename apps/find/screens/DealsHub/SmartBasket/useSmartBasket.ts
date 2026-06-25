/**
 * Smart Basket hook (Find app) — extracted from the previous SmartBasketSheet
 * so it can be reused by both the new `SmartBasketScreen` and the cart screen.
 *
 * Behavior contract:
 *  - Hydrates from session cache → AsyncStorage → saved basket → default load.
 *  - Persists `selectedComparisonKeys` to the saved basket on every toggle.
 *  - Exposes the typeahead / compare-search flow exactly as before.
 *  - Heart icon: optimistic flip on tap; debounced sync (check + at most one toggle).
 *  - Tracks which comparison lines the user has added to cart via `cartService`.
 *  - `refresh()` re-pulls defaults from the backend ignoring any local cache.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { dealsHubService, favoriteService, searchService } from '../../../services';
import { resolveImageUrl } from '../../../services/utils';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';

import { mergeComparisonItems, isSmartBasketDealItem, type ComparisonItem } from './smartBasketAssets';

const SMART_BASKET_LOCAL_KEY = '@find/smart-basket-v2';
const SMART_BASKET_CART_LINES_KEY = '@find/smart-basket-cart-lines';
const SMART_BASKET_FAVORITES_KEY = '@find/smart-basket-favorites';
const DEFAULT_CACHE_TTL_MS = 60 * 60 * 1000;
/** Wait for rapid heart taps to settle before syncing server (optimistic UI). */
const FAVORITE_SYNC_DEBOUNCE_MS = 400;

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
  showcasePinnedKeys: string[];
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
  refreshing: boolean;
  comparisonItems: ComparisonItem[];
  selectedKeys: string[];
  defaultKeys: string[];
  showcasePinnedKeys: string[];
  hasManualSelection: boolean;
  savedBasketId: string | null;

  /** Comparison keys for products the user added to cart. */
  cartLineKeys: string[];
  /** Product ids favorited on this screen (local cache + POST toggle on heart tap). */
  favoritedProductIds: string[];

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
  /** Toggle favorite — optimistic UI; server sync is debounced per product. */
  toggleFavorite: (productId: string) => void;
  /** Add/remove a comparison line from the local cart. */
  toggleCartLine: (key: string) => Promise<void>;

  /** Re-fetch the comparison list from the backend. */
  refresh: () => Promise<void>;
};

export function useSmartBasket({ visible, lat, lng, addedItems }: UseSmartBasketArgs): UseSmartBasketResult {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [comparisonItems, setComparisonItems] = useState<ComparisonItem[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [defaultKeys, setDefaultKeys] = useState<string[]>([]);
  const [showcasePinnedKeys, setShowcasePinnedKeys] = useState<string[]>([]);
  const [hasManualSelection, setHasManualSelection] = useState(false);
  const [savedBasketId, setSavedBasketId] = useState<string | null>(null);
  const [cartLineKeys, setCartLineKeys] = useState<string[]>([]);
  const [favoritedProductIds, setFavoritedProductIds] = useState<string[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [typeaheadLoading, setTypeaheadLoading] = useState(false);

  const [compareLoading, setCompareLoading] = useState(false);
  const [compareSearchTerm, setCompareSearchTerm] = useState('');
  const [compareOutcome, setCompareOutcome] = useState<CompareOutcome | null>(null);

  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const favoritedIdsRef = useRef<string[]>([]);
  const favoriteDebounceRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const favoriteSyncingRef = useRef<Set<string>>(new Set());
  const addedItemsKey = useMemo(
    () => addedItems.map((item) => String(item.productId)).join(','),
    [addedItems],
  );

  /* ---------- Local persistence: cart lines + favorites ---------- */
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    (async () => {
      try {
        const [cartRaw, favRaw] = await Promise.all([
          AsyncStorage.getItem(SMART_BASKET_CART_LINES_KEY),
          AsyncStorage.getItem(SMART_BASKET_FAVORITES_KEY),
        ]);
        if (cancelled) return;
        if (cartRaw) {
          const parsed = JSON.parse(cartRaw);
          if (Array.isArray(parsed)) setCartLineKeys(parsed.filter((k) => typeof k === 'string'));
        }
        if (favRaw) {
          const parsed = JSON.parse(favRaw);
          if (Array.isArray(parsed)) setFavoritedProductIds(parsed.filter((k) => typeof k === 'string'));
        }
      } catch (err) {
        console.warn('[useSmartBasket] hydrate local storage failed', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible]);

  useEffect(() => {
    favoritedIdsRef.current = favoritedProductIds;
  }, [favoritedProductIds]);

  useEffect(() => {
    if (visible) return;
    favoriteDebounceRef.current.forEach((timer) => clearTimeout(timer));
    favoriteDebounceRef.current.clear();
  }, [visible]);

  const applyFavoriteIds = useCallback((ids: string[]) => {
    favoritedIdsRef.current = ids;
    setFavoritedProductIds(ids);
    void AsyncStorage.setItem(SMART_BASKET_FAVORITES_KEY, JSON.stringify(ids));
  }, []);

  const setProductFavorited = useCallback(
    (productId: string, favorited: boolean) => {
      const prev = favoritedIdsRef.current;
      const has = prev.includes(productId);
      if (favorited === has) return;
      const next = favorited ? [...prev, productId] : prev.filter((id) => id !== productId);
      applyFavoriteIds(next);
    },
    [applyFavoriteIds],
  );

  const syncFavoriteToServer = useCallback(
    async (productId: string) => {
      if (favoriteSyncingRef.current.has(productId)) return;
      favoriteSyncingRef.current.add(productId);
      try {
        const want = favoritedIdsRef.current.includes(productId);
        let { isFavorite } = await favoriteService.checkProduct(productId);
        if (isFavorite === want) return;

        const first = await favoriteService.toggleProduct(productId);
        isFavorite = first.status === 'added';
        if (isFavorite !== want) {
          const second = await favoriteService.toggleProduct(productId);
          isFavorite = second.status === 'added';
        }
        if (isFavorite !== want) {
          const checked = await favoriteService.checkProduct(productId);
          setProductFavorited(productId, checked.isFavorite);
        }
      } catch (err: any) {
        const status = err?.response?.status;
        if (status === 401) {
          console.warn('[useSmartBasket] favorite sync kept local (401 — sign in to sync)');
          return;
        }
        if (status === 409) {
          // ponytail: concurrent toggle race — reconcile once, no rollback toast
          try {
            const { isFavorite } = await favoriteService.checkProduct(productId);
            setProductFavorited(productId, isFavorite);
          } catch {
            /* keep optimistic */
          }
          return;
        }
        console.warn('[useSmartBasket] favorite sync failed', err);
        try {
          const { isFavorite } = await favoriteService.checkProduct(productId);
          setProductFavorited(productId, isFavorite);
        } catch {
          /* keep optimistic */
        }
      } finally {
        favoriteSyncingRef.current.delete(productId);
      }
    },
    [setProductFavorited],
  );

  const scheduleFavoriteSync = useCallback(
    (productId: string) => {
      const pending = favoriteDebounceRef.current.get(productId);
      if (pending) clearTimeout(pending);
      const timer = setTimeout(() => {
        favoriteDebounceRef.current.delete(productId);
        void syncFavoriteToServer(productId);
      }, FAVORITE_SYNC_DEBOUNCE_MS);
      favoriteDebounceRef.current.set(productId, timer);
    },
    [syncFavoriteToServer],
  );

  const applyState = useCallback((payload: SmartBasketState) => {
    setComparisonItems(payload.comparisonItems);
    setSelectedKeys(payload.selectedKeys);
    setDefaultKeys(payload.defaultKeys);
    setShowcasePinnedKeys(payload.showcasePinnedKeys);
    setHasManualSelection(payload.hasManualSelection);
    setSavedBasketId(payload.savedBasketId);
  }, []);

  /* Re-usable hydration: can be triggered on first load AND on pull-to-refresh. */
  const hydrateCoreRef = useRef<((force?: boolean) => Promise<void>) | null>(null);
  const hydrateCore = useCallback(
    async (force: boolean = false) => {
      if (typeof lat !== 'number' || typeof lng !== 'number') return;
      if (force) {
        sessionSmartBasketCache = null;
        try {
          await AsyncStorage.removeItem(SMART_BASKET_LOCAL_KEY);
        } catch {
          /* noop */
        }
      }

      const loadDefaultCards = async () => {
        const response = await dealsHubService.searchSmartBasket({
          lat: lat!,
          lng: lng!,
          maxComparisons: 50,
          excludeProductIds: addedItems.map((item) => String(item.productId)),
        });
        const defaults = (response.comparisonItems || []) as ComparisonItem[];
        const priced = defaults.filter(
          (item) =>
            item.bestOffer &&
            Number.isFinite(item.bestOffer.effectivePrice) &&
            item.bestOffer.effectivePrice > 0,
        );
        const dealKeys = priced.filter(isSmartBasketDealItem).map((item) => item.comparisonKey);
        const showcaseKeys =
          Array.isArray(response.showcaseItemKeys) && response.showcaseItemKeys.length > 0
            ? response.showcaseItemKeys.filter((key) => dealKeys.includes(key))
            : dealKeys.slice(0, 10);
        console.log('[useSmartBasket] searchSmartBasket', {
          lat,
          lng,
          total: defaults.length,
          priced: priced.length,
          showcase: showcaseKeys.length,
          sample: priced.slice(0, 8).map((item) => ({
            name: item.productName,
            stores: item.offers?.length ?? 0,
            price: item.bestOffer?.effectivePrice,
            category: item.category,
          })),
        });
        const payload: SmartBasketState = {
          comparisonItems: defaults,
          selectedKeys: [],
          defaultKeys: showcaseKeys,
          showcasePinnedKeys: [],
          hasManualSelection: false,
          savedBasketId: null,
          loadedAt: Date.now(),
        };
        applyState(payload);
        await AsyncStorage.setItem(
          SMART_BASKET_LOCAL_KEY,
          JSON.stringify({ ...payload, selectedComparisonKeys: [], id: null }),
        );
        sessionSmartBasketCache = payload;
      };

      if (
        !force &&
        sessionSmartBasketCache &&
        !sessionSmartBasketCache.hasManualSelection &&
        sessionSmartBasketCache.comparisonItems.length > 0 &&
        Date.now() - sessionSmartBasketCache.loadedAt < DEFAULT_CACHE_TTL_MS
      ) {
        applyState(sessionSmartBasketCache);
        return;
      }

      if (!force) {
        try {
          const localRaw = await AsyncStorage.getItem(SMART_BASKET_LOCAL_KEY);
          if (localRaw) {
            const local = JSON.parse(localRaw);
            const localPayload: SmartBasketState = {
              comparisonItems: Array.isArray(local.comparisonItems) ? local.comparisonItems : [],
              selectedKeys: Array.isArray(local.selectedComparisonKeys) ? local.selectedComparisonKeys : [],
              defaultKeys: Array.isArray(local.defaultKeys) ? local.defaultKeys : [],
              showcasePinnedKeys: [],
              hasManualSelection:
                Array.isArray(local.selectedComparisonKeys) && local.selectedComparisonKeys.length > 0,
              savedBasketId: typeof local.id === 'string' ? local.id : null,
              loadedAt: Number(local.loadedAt) || Date.now(),
            };
            if (localPayload.hasManualSelection) {
              /* Legacy compare-search cache — refresh showcase from API instead. */
            } else {
              const dealCount = localPayload.comparisonItems.filter(isSmartBasketDealItem).length;
              const cacheFresh =
                localPayload.comparisonItems.length > 0 &&
                Date.now() - (Number(local.loadedAt) || 0) < DEFAULT_CACHE_TTL_MS;
              const cacheUsable = cacheFresh && dealCount >= 4;
              applyState(localPayload);
              sessionSmartBasketCache = localPayload;
              if (cacheUsable) {
                return;
              }
            }
          }
        } catch (err) {
          console.warn('[useSmartBasket] read local cache failed', err);
        }
      }

      try {
        const saved = await dealsHubService.listSavedSmartBaskets();
        const latest = saved[0];
        const savedItems = (latest?.comparisonItems || []) as ComparisonItem[];
        const savedIsCompareMode = (latest?.selectedComparisonKeys || []).length > 0;
        if (latest && savedItems.length > 0 && !savedIsCompareMode) {
          const savedDealKeys = savedItems
            .filter(isSmartBasketDealItem)
            .map((item) => item.comparisonKey)
            .slice(0, 10);
          if (savedDealKeys.length >= 4) {
            const payload: SmartBasketState = {
              comparisonItems: savedItems,
              selectedKeys: latest.selectedComparisonKeys || [],
              defaultKeys: savedDealKeys,
              showcasePinnedKeys: [],
              hasManualSelection: false,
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
        }
        await loadDefaultCards();
      } catch (error) {
        console.warn('[DealsHub] smart basket hydrate error:', error);
        // Fall back to live default cards so the user always sees something
        try {
          await loadDefaultCards();
        } catch (innerErr) {
          console.warn('[DealsHub] smart basket loadDefaultCards error:', innerErr);
        }
      }
    },
    [lat, lng, addedItems, applyState],
  );

  useEffect(() => {
    hydrateCoreRef.current = hydrateCore;
  }, [hydrateCore]);

  const refresh = useCallback(async () => {
    if (typeof lat !== 'number' || typeof lng !== 'number') return;
    setRefreshing(true);
    try {
      await hydrateCoreRef.current?.(true);
    } finally {
      setRefreshing(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    if (!visible) return;
    let mounted = true;
    const run = async () => {
      setLoading(true);
      try {
        await hydrateCoreRef.current?.(false);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    run();
    return () => {
      mounted = false;
    };
  }, [visible, lat, lng, addedItemsKey]);

  // Typeahead
  useEffect(() => {
    if (!visible) return;
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    const q = searchQuery.trim();
    if (!q || q.length < 2) {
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
          limit: 4,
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
          .slice(0, 4)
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
    }, 150);

    return () => {
      if (searchDebounce.current) clearTimeout(searchDebounce.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [searchQuery, visible, lat, lng]);

  const selectSuggestionAndCompare = useCallback(
    async (suggestion: Suggestion) => {
      if (typeof lat !== 'number' || typeof lng !== 'number') return;
      setCompareLoading(true);
      setSuggestions([]);
      setSearchQuery('');
      setCompareOutcome(null);
      setCompareSearchTerm('');
      try {
        const response = await dealsHubService.searchSmartBasket({
          lat,
          lng,
          productIds: [suggestion.productId],
          maxComparisons: 5,
          excludeProductIds: addedItems.map((item) => String(item.productId)),
        });
        const items = (response.comparisonItems || []) as ComparisonItem[];

        if (items.length === 0) {
          Alert.alert(
            'Price Unavailable',
            'This product does not have a price at nearby stores yet. Try another product.',
          );
          return;
        }

        const match = items[0];
        const mergedItems = mergeComparisonItems(comparisonItems, items);
        const nextCartLineKeys = cartLineKeys.includes(match.comparisonKey)
          ? cartLineKeys
          : [...cartLineKeys, match.comparisonKey];

        setComparisonItems(mergedItems);
        setCartLineKeys(nextCartLineKeys);
        setHasManualSelection(false);
        setCompareOutcome(null);

        const payload: SmartBasketState = {
          comparisonItems: mergedItems,
          selectedKeys: [],
          defaultKeys,
          showcasePinnedKeys: [],
          hasManualSelection: false,
          savedBasketId,
          loadedAt: Date.now(),
        };
        sessionSmartBasketCache = payload;
        await AsyncStorage.multiSet([
          [SMART_BASKET_LOCAL_KEY, JSON.stringify({ ...payload, selectedComparisonKeys: [], id: savedBasketId })],
          [SMART_BASKET_CART_LINES_KEY, JSON.stringify(nextCartLineKeys)],
        ]);
      } catch (error) {
        console.warn('[DealsHub] smart basket add-from-search error:', error);
      } finally {
        setCompareLoading(false);
      }
    },
    [lat, lng, savedBasketId, addedItems, comparisonItems, defaultKeys, cartLineKeys],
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
          showcasePinnedKeys,
          hasManualSelection: nextKeys.length > 0,
          savedBasketId: savedBasketId || sessionSmartBasketCache?.savedBasketId || null,
          loadedAt: Date.now(),
        };
      } catch (error) {
        console.warn('[DealsHub] smart basket save error:', error);
      }
    },
    [comparisonItems, defaultKeys, savedBasketId, searchQuery, showcasePinnedKeys],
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

  /* ---------- Favorite (heart) toggle — optimistic + debounced server sync ---------- */
  const toggleFavorite = useCallback(
    (productId: string) => {
      const trimmed = String(productId);
      if (!trimmed) return;
      const has = favoritedIdsRef.current.includes(trimmed);
      const next = has
        ? favoritedIdsRef.current.filter((id) => id !== trimmed)
        : [...favoritedIdsRef.current, trimmed];
      applyFavoriteIds(next);
      scheduleFavoriteSync(trimmed);
    },
    [applyFavoriteIds, scheduleFavoriteSync],
  );

  /* ---------- Cart line toggle (local Smart Basket list only) ---------- */
  const toggleCartLine = useCallback(
    async (comparisonKey: string) => {
      if (!comparisonKey) return;
      const isAlreadyInCart = cartLineKeys.includes(comparisonKey);
      const nextCartLineKeys = isAlreadyInCart
        ? cartLineKeys.filter((key) => key !== comparisonKey)
        : [...cartLineKeys, comparisonKey];
      setCartLineKeys(nextCartLineKeys);
      await AsyncStorage.setItem(SMART_BASKET_CART_LINES_KEY, JSON.stringify(nextCartLineKeys));
    },
    [cartLineKeys],
  );

  return {
    loading,
    refreshing,
    comparisonItems,
    selectedKeys,
    defaultKeys,
    showcasePinnedKeys,
    hasManualSelection,
    savedBasketId,
    cartLineKeys,
    favoritedProductIds,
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
    toggleFavorite,
    toggleCartLine,
    refresh,
  };
}

export { resolveImageUrl };
