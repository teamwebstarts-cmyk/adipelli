/**
 * Smart Basket hook (Find app) — extracted from the previous SmartBasketSheet
 * so it can be reused by both the new `SmartBasketScreen` and the cart screen.
 *
 * Behavior contract:
 *  - Hydrates from session cache → AsyncStorage → saved basket → default load.
 *  - Persists `selectedComparisonKeys` to the saved basket on every toggle.
 *  - Exposes the typeahead / compare-search flow exactly as before.
 *  - Tracks which products the user has favorited (heart) via `favoriteService`.
 *  - Tracks which comparison lines the user has added to cart via `cartService`.
 *  - `refresh()` re-pulls defaults from the backend ignoring any local cache.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { cartService, dealsHubService, favoriteService, locationService, searchService } from '../../../services';
import { resolveImageUrl } from '../../../services/utils';
import { hydrateUserLocation } from '../../../services/locationHydration';
import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';

import { type ComparisonItem } from './smartBasketAssets';

// Fallback coordinates (San Francisco downtown) used only when no real
// location is available. The real backend accepts whatever the client
// passes, so this just keeps the Smart Basket screen populated for the
// UI testing scenario where the navigator never provides lat/lng.
const DEFAULT_LAT = 37.7749;
const DEFAULT_LNG = -122.4194;

const SMART_BASKET_LOCAL_KEY = '@find/smart-basket-v2';
const SMART_BASKET_CART_LINES_KEY = '@find/smart-basket-cart-lines';
const SMART_BASKET_FAVORITES_KEY = '@find/smart-basket-favorites';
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
  refreshing: boolean;
  comparisonItems: ComparisonItem[];
  selectedKeys: string[];
  defaultKeys: string[];
  hasManualSelection: boolean;
  savedBasketId: string | null;

  /** Comparison keys for products the user added to cart. */
  cartLineKeys: string[];
  /** Product ids the user has favorited (best-effort cache from `favoriteService.listProducts`). */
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
  /** Toggle a product favorite; optimistically updates the cache, then writes to the backend. */
  toggleFavorite: (productId: string) => Promise<void>;
  /** Add/remove a comparison line from the local cart. */
  toggleCartLine: (key: string) => Promise<void>;

  /** Re-fetch the comparison list and product favorites from the backend. */
  refresh: () => Promise<void>;
};

export function useSmartBasket({ visible, lat, lng, addedItems }: UseSmartBasketArgs): UseSmartBasketResult {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [comparisonItems, setComparisonItems] = useState<ComparisonItem[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [defaultKeys, setDefaultKeys] = useState<string[]>([]);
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

  /* Fallback lat/lng: SmartBasketScreen is mounted by the navigator
   * without explicit lat/lng props, so we read from `locationService`
   * (which the home dashboard keeps warm) and ultimately fall back to
   * a hard-coded default. Without this, every fetch inside the hook
   * bails at `typeof lat !== 'number'` and the screen renders the
   * empty-state forever. */
  const [resolvedCoords, setResolvedCoords] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // 1. explicit props win.
      if (typeof lat === 'number' && typeof lng === 'number') {
        if (!cancelled) setResolvedCoords({ lat, lng });
        return;
      }
      // 2. cached selected location from the dashboard.
      const cached = locationService.getCurrentLocation();
      if (cached && !cancelled) {
        setResolvedCoords({ lat: cached.lat, lng: cached.lng });
        return;
      }
      // 3. cached cached location.
      try {
        const c = await locationService.getCachedCurrentLocation();
        if (c && !cancelled) {
          setResolvedCoords({ lat: c.lat, lng: c.lng });
          return;
        }
      } catch {
        /* ignore */
      }
      // 4. attempt a fresh location hydrate (best-effort, no perms popup).
      try {
        const addr = await hydrateUserLocation();
        if (addr && !cancelled) {
          setResolvedCoords({ lat: addr.lat, lng: addr.lng });
          return;
        }
      } catch {
        /* ignore */
      }
      // 5. hard-coded default so the screen is never empty in mock mode.
      if (!cancelled) setResolvedCoords({ lat: DEFAULT_LAT, lng: DEFAULT_LNG });
    })();
    return () => {
      cancelled = true;
    };
  }, [lat, lng]);

  const effLat = typeof lat === 'number' ? lat : resolvedCoords?.lat;
  const effLng = typeof lng === 'number' ? lng : resolvedCoords?.lng;

  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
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

  /* Pull favorited product ids from the backend so the heart icon reflects reality. */
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    (async () => {
      try {
        const list = await favoriteService.listProducts();
        if (cancelled || !Array.isArray(list)) return;
        const ids = list
          .map((entry: any) => String(entry?.productId ?? entry?._id ?? entry?.id ?? ''))
          .filter(Boolean);
        if (!cancelled) {
          setFavoritedProductIds(ids);
          await AsyncStorage.setItem(SMART_BASKET_FAVORITES_KEY, JSON.stringify(ids));
        }
      } catch (err) {
        console.warn('[useSmartBasket] listProducts favorites failed', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const applyState = useCallback((payload: SmartBasketState) => {
    setComparisonItems(payload.comparisonItems);
    setSelectedKeys(payload.selectedKeys);
    setDefaultKeys(payload.defaultKeys);
    setHasManualSelection(payload.hasManualSelection);
    setSavedBasketId(payload.savedBasketId);
  }, []);

  /* Re-usable hydration: can be triggered on first load AND on pull-to-refresh. */
  const hydrateCoreRef = useRef<((force?: boolean) => Promise<void>) | null>(null);
  const hydrateCore = useCallback(
    async (force: boolean = false) => {
      if (typeof effLat !== 'number' || typeof effLng !== 'number') return;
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
          lat: effLat!,
          lng: effLng!,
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
        applyState(payload);
        await AsyncStorage.setItem(
          SMART_BASKET_LOCAL_KEY,
          JSON.stringify({ ...payload, selectedComparisonKeys: [], id: null }),
        );
        sessionSmartBasketCache = payload;
      };

      if (!force && sessionSmartBasketCache && Date.now() - sessionSmartBasketCache.loadedAt < DEFAULT_CACHE_TTL_MS) {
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
        } catch (err) {
          console.warn('[useSmartBasket] read local cache failed', err);
        }
      }

      try {
        const saved = await dealsHubService.listSavedSmartBaskets();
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
        // Fall back to live default cards so the user always sees something
        try {
          await loadDefaultCards();
        } catch (innerErr) {
          console.warn('[DealsHub] smart basket loadDefaultCards error:', innerErr);
        }
      }
    },
    [effLat, effLng, addedItems, applyState],
  );

  useEffect(() => {
    hydrateCoreRef.current = hydrateCore;
  }, [hydrateCore]);

  const refresh = useCallback(async () => {
    if (typeof effLat !== 'number' || typeof effLng !== 'number') return;
    setRefreshing(true);
    try {
      await hydrateCoreRef.current?.(true);
    } finally {
      setRefreshing(false);
    }
  }, [effLat, effLng]);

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
  }, [visible, effLat, effLng, addedItemsKey]);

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
          ...(typeof effLat === 'number' && typeof effLng === 'number' ? { lat: effLat, lng: effLng } : {}),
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
  }, [searchQuery, visible, effLat, effLng]);

  const selectSuggestionAndCompare = useCallback(
    async (suggestion: Suggestion) => {
      if (typeof effLat !== 'number' || typeof effLng !== 'number') return;
      setCompareLoading(true);
      setCompareSearchTerm(suggestion.productName);
      setSuggestions([]);
      setSearchQuery('');
      setCompareOutcome(null);
      try {
        const response = await dealsHubService.searchSmartBasket({
          lat: effLat,
          lng: effLng,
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
    [effLat, effLng, savedBasketId, addedItems],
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

  /* ---------- Favorite (heart) toggle ---------- */
  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!productId) return;
      const trimmed = String(productId);
      const isCurrentlyFavorited = favoritedProductIds.includes(trimmed);
      // Optimistic update
      const nextFavorites = isCurrentlyFavorited
        ? favoritedProductIds.filter((id) => id !== trimmed)
        : [...favoritedProductIds, trimmed];
      setFavoritedProductIds(nextFavorites);
      try {
        await AsyncStorage.setItem(SMART_BASKET_FAVORITES_KEY, JSON.stringify(nextFavorites));
        // Backend service is the source of truth; pass productId only.
        await favoriteService.toggleProduct(trimmed);
      } catch (err) {
        console.warn('[useSmartBasket] toggleFavorite failed, rolling back', err);
        // Rollback on failure
        setFavoritedProductIds(favoritedProductIds);
        await AsyncStorage.setItem(SMART_BASKET_FAVORITES_KEY, JSON.stringify(favoritedProductIds));
        throw err;
      }
    },
    [favoritedProductIds],
  );

  /* ---------- Cart line toggle ---------- */
  const toggleCartLine = useCallback(
    async (comparisonKey: string) => {
      if (!comparisonKey) return;
      const isAlreadyInCart = cartLineKeys.includes(comparisonKey);
      const item = comparisonItems.find((entry) => entry.comparisonKey === comparisonKey);
      if (!item) return;

      // Resolve a stable product id. Falls back to the comparison key so the cart
      // still has a unique reference even if the comparison item has no product.
      const productId =
        item.productId && String(item.productId).trim()
          ? String(item.productId)
          : comparisonKey;

      // Optimistic update
      const nextCartLineKeys = isAlreadyInCart
        ? cartLineKeys.filter((key) => key !== comparisonKey)
        : [...cartLineKeys, comparisonKey];
      setCartLineKeys(nextCartLineKeys);
      await AsyncStorage.setItem(SMART_BASKET_CART_LINES_KEY, JSON.stringify(nextCartLineKeys));

      try {
        // Get (or create) the active cart, then PATCH the items array with the new/removed product.
        const carts = await cartService.find();
        let cart: any = null;
        if (Array.isArray(carts) && carts.length > 0) {
          cart = carts[0];
        } else {
          cart = await cartService.add({} as any);
        }
        if (!cart) return;

        const cartId: string = String(cart._id || cart.id || '');
        if (!cartId) return;

        const existingItems: any[] = Array.isArray(cart.items) ? cart.items : [];
        const alreadyHasProduct = existingItems.some(
          (line) => String(line?.productId) === productId,
        );

        let nextItems: any[];
        if (isAlreadyInCart) {
          nextItems = existingItems.filter(
            (line) => String(line?.productId) !== productId,
          );
        } else if (alreadyHasProduct) {
          nextItems = existingItems;
        } else {
          nextItems = [
            ...existingItems,
            {
              productId,
              qty: 1,
              status: 'pending',
              productSnapshot: {
                name: item.productName,
                price: item.offers?.[0]?.effectivePrice ?? undefined,
              },
              addedAt: new Date().toISOString(),
            },
          ];
        }
        await cartService.modify(cartId, { items: nextItems });
      } catch (err) {
        console.warn('[useSmartBasket] cart mutation failed, rolling back', err);
        // Rollback
        setCartLineKeys(cartLineKeys);
        await AsyncStorage.setItem(SMART_BASKET_CART_LINES_KEY, JSON.stringify(cartLineKeys));
        throw err;
      }
    },
    [cartLineKeys, comparisonItems],
  );

  return {
    loading,
    refreshing,
    comparisonItems,
    selectedKeys,
    defaultKeys,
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
