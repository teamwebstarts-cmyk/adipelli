import React, { useState, useRef, useCallback, useEffect, useMemo, memo } from 'react';
import { View, Text, TextInput, TouchableOpacity, Pressable, ScrollView, FlatList, StyleSheet, StatusBar, Platform, ActivityIndicator, Alert, Modal, RefreshControl, AppState, AppStateStatus, Dimensions, Image } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useHardwareBackHandler } from '../../hooks/useHardwareBack';
import { Plus, Minus, ShoppingCart, Check, X, AlertCircle, ArrowLeft, Search, Package, Clock, Grid3x3, List, ChevronRight, TrendingUp, Filter, Store, ArrowRight, ScanBarcode } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { styles } from "./styles"
import {
  storeNotFoundTitleStyle,
  storeNotFoundSubtitleStyle,
  storeNotFoundCtaLabelStyle,
} from '../../styles/storeNotFoundEmptyState';
import {
  pendingApprovalHeaderStyle,
  pendingApprovalScrollContent,
} from '../../styles/pendingApprovalEmptyState';
import { LinearGradient } from 'expo-linear-gradient';
import { cartService, inventoryService, purchaseService, productService, storeProductConfigService, notificationService, categoryService } from '../../services';
import { ICart, ICartItem, CartItemStatus } from '@adipeli/shared-types/src/cart';
import { InventoryStatus } from '@adipeli/shared-types/src/inventory'; // Import Inventory types
import { IPurchaseItem, PaymentType, PurchaseStatus } from '@adipeli/shared-types/src/purchase';
import { useAuth } from '../../hooks/useAuth';
import { useCartQuery } from '../../hooks/useCartQuery';
import { prefetchCache } from '../../utils/prefetchCache';
import { useFeedback } from '../../components/FeedbackSystem';
import { InventoryListSkeleton } from '../../components/SkeletonLoader';
import { useInitialSkeleton } from '../../hooks/useInitialSkeleton';
import { cartEvents } from '../../utils/cartEvents';
import { UPCScannerModal } from '../../components/UPCScannerModal';
import { useSession } from '../../contexts/SessionContext';
import { UserRole } from '@adipeli/shared-types/src/user';
import SelfCartView, { type SelfCartProductRow } from './SelfCartView';
import FilterProductsModal from '../Inventory/FilterProductsModal';
import ShoppingCartView from './ShoppingCartView';
import ShoppingModeView, { type ShoppingModeItem } from './ShoppingModeView';
import CheckoutSummaryView, { type CheckoutSummaryLine } from './CheckoutSummaryView';
import {
  categoriesMatch,
  normalizeProductFindResponse,
  resolveCategoryForProductQuery,
} from './categoryFilterUtils';

const STATUSBAR_HEIGHT = Platform.OS === 'ios' ? 44 : StatusBar.currentHeight || 0;
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;
const isShortScreen = SCREEN_HEIGHT < 700;

// Helper function to format product name as "brand + name"
const formatProductName = (product: any): string => {
  const brand = product.brand || '';
  const name = product.name || 'Unknown Product';
  return brand ? `${brand} ${name}` : name;
};

function mapApiProductToCartItem(product: any, index: number) {
  let productId: string;
  if (product._id) {
    productId = typeof product._id === 'string' ? product._id : product._id.toString();
  } else if (product.id) {
    productId = typeof product.id === 'string' ? product.id : product.id.toString();
  } else {
    productId = `product-${index}`;
  }

  return {
    id: productId,
    productId,
    name: product.name || 'Unknown Product',
    category: product.category || 'Uncategorized',
    price: product.price || 0,
    sku: product.skuOrUPC || product.sku || product.upc || '',
    upc: product.upc || '',
    skuOrUPC: product.skuOrUPC || product.sku || product.upc || '',
    brand: product.brand || '',
    sizeOrVariant: product.sizeOrVariant || '',
    images: product.images || [],
    quantity: 0,
    status: 'in_stock',
    thresholdLow: 0,
  };
}

// Memoized Product Card Components for Performance
const ProductCardGrid = memo(({ item, isInCart, onAddToCart }: { item: any; isInCart: boolean; onAddToCart: (item: any) => void }) => {
  const isOutOfStock = item.status === 'out_of_stock' || item.stock === 0;
  const isLowStock = item.stock && item.stock > 0 && item.stock <= 10;
  const priceNumber = typeof item.price === 'number' ? item.price : parseFloat(String(item.price ?? 0));
  const priceText = Number.isFinite(priceNumber) ? priceNumber.toFixed(2) : '0.00';

  const handlePress = useCallback(() => {
    if (isOutOfStock) return;
    onAddToCart(item);
  }, [item, onAddToCart, isOutOfStock]);

  return (
    <TouchableOpacity
      style={[styles.productCardGrid, isInCart && styles.productCardGridInCart]}
      onPress={handlePress}
      disabled={isOutOfStock}
      activeOpacity={0.85}
    >
      <View style={styles.productImagePlaceholder}>
        <View style={styles.productImageContainer}>
          {item.images && Array.isArray(item.images) && item.images.length > 0 && item.images[0] ? (
            <Image
              source={{ uri: item.images[0] }}
              style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 14 : 16 }}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.productEmoji}>{item.emoji || '📦'}</Text>
          )}
        </View>
        {isInCart && (
          <View style={styles.inCartBadge}>
            <Check color="#FFF" size={isSmallScreen ? 12 : 14} strokeWidth={3} />
          </View>
        )}
        {isOutOfStock && (
          <View style={styles.outOfStockOverlay}>
            <Text style={styles.outOfStockText}>Out of Stock</Text>
          </View>
        )}
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>{formatProductName(item)}</Text>
        <View style={styles.productMetaRow}>
          <Text style={styles.productCategory} numberOfLines={1}>
            {item.category || 'Uncategorized'}
          </Text>
          {(item.sku || item.upc) && (
            <Text style={styles.productSku} numberOfLines={1}>
              {item.sku && `• SKU: ${item.sku} `}
              {item.upc && `• UPC: ${item.upc}`}
            </Text>
          )}
        </View>
        {item.sizeOrVariant && (
          <Text style={styles.productVariant} numberOfLines={1}>{item.sizeOrVariant}</Text>
        )}
        <Text style={styles.productPriceGrid}>${priceText}</Text>
        {(isLowStock || item.stock) && !isOutOfStock && (
          <Text style={styles.productStock}>
            {item.stock ? `${item.stock} left` : 'In stock'}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}, (prevProps, nextProps) => {
  // Custom comparison function for better memoization
  return prevProps.item.productId === nextProps.item.productId &&
    prevProps.isInCart === nextProps.isInCart &&
    prevProps.item.status === nextProps.item.status &&
    prevProps.item.stock === nextProps.item.stock &&
    prevProps.item.price === nextProps.item.price;
});
ProductCardGrid.displayName = 'ProductCardGrid';

const ProductCardList = memo(({ item, isInCart, onAddToCart }: { item: any; isInCart: boolean; onAddToCart: (item: any) => void }) => (
  <View style={[styles.productCardList, isInCart && styles.productCardListInCart]}>
    <View style={styles.productImagePlaceholderList}>
      {item.images && Array.isArray(item.images) && item.images.length > 0 && item.images[0] ? (
        <Image
          source={{ uri: item.images[0] }}
          style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 10 : 12 }}
          resizeMode="contain"
        />
      ) : (
        <Text style={{ fontSize: isSmallScreen ? 36 : 40 }}>📦</Text>
      )}
    </View>
    <View style={styles.productInfoList}>
      <Text style={styles.productNameList} numberOfLines={2}>{formatProductName(item)}</Text>
      <Text style={styles.productCategoryList} numberOfLines={1}>
        {item.category || 'Uncategorized'}
        {item.sizeOrVariant ? ` • ${item.sizeOrVariant}` : ''}
        {item.sku && ` • SKU: ${item.sku}`}
        {item.upc && ` • UPC: ${item.upc}`}
      </Text>
      {(() => {
        const pn = typeof item.price === 'number' ? item.price : parseFloat(String(item.price ?? 0));
        const display = Number.isFinite(pn) ? pn.toFixed(2) : '0.00';
        return <Text style={styles.productPriceList}>${display}</Text>;
      })()}
    </View>
    <TouchableOpacity
      style={[styles.addToCartBtnList, item.status === 'out_of_stock' && styles.addToCartBtnDisabled]}
      onPress={() => onAddToCart(item)}
      disabled={item.status === 'out_of_stock'}
      activeOpacity={0.7}
    >
      <Plus color="#FFF" size={isSmallScreen ? 18 : 20} strokeWidth={2.5} />
    </TouchableOpacity>
  </View>
), (prevProps, nextProps) => {
  // Custom comparison function for better memoization
  return prevProps.item.productId === nextProps.item.productId &&
    prevProps.isInCart === nextProps.isInCart &&
    prevProps.item.status === nextProps.item.status &&
    prevProps.item.price === nextProps.item.price;
});
ProductCardList.displayName = 'ProductCardList';

const SelfCartSystem = () => {
  const navigation = useNavigation();
  const { user, store, isLoading: authLoading } = useAuth();
  const { isLoggedIn } = useSession();
  const feedback = useFeedback();

  // Some cart operations can legitimately race (e.g. rapid add/remove across screens)
  // and the backend may respond with "item not found" even though the UI is already updated.
  // Treat these specific cases as non-fatal and avoid showing an error banner.
  const isIgnorableCartError = useCallback((err: any) => {
    if (!err) return false;
    const status = err?.response?.status;
    const rawMessage = err?.response?.data?.message || err?.message || '';
    const message = typeof rawMessage === 'string' ? rawMessage.toLowerCase() : String(rawMessage).toLowerCase();

    if (status === 404 && (message.includes('item not found') || message.includes('cart item not found'))) {
      return true;
    }
    if (message.includes('item not found') || message.includes('cart item not found')) {
      return true;
    }
    return false;
  }, []);

  const cartQuery = useCartQuery(store?._id, user?._id);
  const hasCachedCart = Boolean(cartQuery.data);
  const [currentScreen, setCurrentScreen] = useState('create');
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [shoppingItems, setShoppingItems] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]); // All products fetched from API
  const [searchResults, setSearchResults] = useState<any[] | null>(null); // Backend search results (null = no search)
  const [isSearching, setIsSearching] = useState(false);
  const [categories, setCategories] = useState<string[]>([]); // Categories seen in loaded product batches
  const [productCategories, setProductCategories] = useState<string[]>([]); // Full catalog from category API
  const [categoryCountsFromServer, setCategoryCountsFromServer] = useState<Record<string, number>>({});
  const [searchInputValue, setSearchInputValue] = useState(''); // Immediate value for TextInput
  const [searchQuery, setSearchQuery] = useState(''); // Debounced value for filtering
  const searchDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const fetchUnreadNotificationCount = useCallback(async () => {
    if (!user?._id) {
      setUnreadNotificationCount(0);
      return;
    }
    try {
      const result = await notificationService.getUnreadCount(user._id, 'inapp', true);
      setUnreadNotificationCount(result?.count ?? 0);
    } catch {
      setUnreadNotificationCount(0);
    }
  }, [user?._id]);

  const handlePressNotifications = useCallback(() => {
    (navigation as any).navigate('alerts');
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      fetchUnreadNotificationCount();
    }, [fetchUnreadNotificationCount])
  );

  const handleCartHardwareBack = useCallback((): boolean => {
    if (showUpcScanner) {
      setShowUpcScanner(false);
      return true;
    }
    if (cartFilterVisible) {
      setCartFilterVisible(false);
      return true;
    }
    if (showCartView) {
      setShowCartView(false);
      return true;
    }
    if (currentScreen === 'checkout') {
      setCurrentScreen('shopping');
      return true;
    }
    if (currentScreen === 'shopping') {
      isInShoppingModeRef.current = false;
      setCurrentScreen('create');
      setShowCartView(true);
      return true;
    }
    if (currentScreen === 'create' && user && store && store.verified) {
      const nav = navigation as { canGoBack?: () => boolean; goBack?: () => void };
      if (nav.canGoBack?.()) {
        nav.goBack?.();
        return true;
      }
    }
    return false;
  }, [
    showUpcScanner,
    cartFilterVisible,
    showCartView,
    currentScreen,
    user,
    store,
    navigation,
  ]);

  useHardwareBackHandler(handleCartHardwareBack);

  // Stable handler for search input - updates input immediately, filters after delay
  const handleSearchChange = useCallback((text: string) => {
    // Update input value immediately for responsive UI
    setSearchInputValue(text);

    // Clear existing timer
    if (searchDebounceTimerRef.current) {
      clearTimeout(searchDebounceTimerRef.current);
    }

    // Debounce the actual search query update to prevent excessive filtering
    searchDebounceTimerRef.current = setTimeout(() => {
      setSearchQuery(text);
      if (text === '' || searchQuery === '') {
        isLoadingMoreRef.current = false;
      }
    }, 400); // 400ms delay for filtering - longer delay to prevent keyboard closing
  }, [searchQuery]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (searchDebounceTimerRef.current) {
        clearTimeout(searchDebounceTimerRef.current);
      }
    };
  }, []);

  // Reset load-more state when search is cleared
  useEffect(() => {
    if (searchQuery === '') {
      isLoadingMoreRef.current = false;
    }
  }, [searchQuery]);

  // Backend search when user types - searches across ALL products (not just loaded)
  const searchQueryRef = useRef('');
  useEffect(() => {
    const q = searchQuery.trim();
    searchQueryRef.current = q;
    if (q.length === 0) {
      setSearchResults(null);
      setIsSearching(false);
      return;
    }
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    // Backend search: regex on name, brand, upc, sku, skuOrUPC, category (works for UPC/SKU/name)
    productService
      .find({ search: q, limit: 300, ...(canViewStoreProductConfigs ? { includeUnverified: true } : {}) })
      .then((products: any[]) => {
        if (searchQueryRef.current !== q) return;
        const results = products || [];
        const mapped = results.map((product: any, index: number) => {
          let productId: string;
          if (product._id) productId = String(product._id);
          else if (product.id) productId = String(product.id);
          else productId = `product-${index}`;
          return {
            id: productId,
            productId,
            name: product.name || 'Unknown Product',
            category: product.category || 'Uncategorized',
            price: product.price || 0,
            sku: product.sku || product.upc || '',
            upc: product.upc || '',
            brand: product.brand || '',
            sizeOrVariant: product.sizeOrVariant || '',
            images: product.images || [],
            quantity: 0,
            status: 'in_stock',
            thresholdLow: 0,
          };
        });
        setSearchResults(mapped);
      })
      .catch((err) => {
        if (searchQueryRef.current !== q) return;
        console.error('[Cart] Search error:', err);
        setSearchResults([]);
      })
      .finally(() => {
        if (searchQueryRef.current === q) setIsSearching(false);
      });
  }, [searchQuery]);

  // Clear search handler
  const handleClearSearch = useCallback(() => {
    setSearchInputValue('');
    setSearchQuery('');
    setSearchResults(null);
    isLoadingMoreRef.current = false;
    if (searchDebounceTimerRef.current) {
      clearTimeout(searchDebounceTimerRef.current);
      searchDebounceTimerRef.current = null;
    }
  }, []);
  const [viewMode, setViewMode] = useState('list');
  const [cartFilterVisible, setCartFilterVisible] = useState(false);
  const [selectedProductCategory, setSelectedProductCategory] = useState('All');
  const [categoryFilterProducts, setCategoryFilterProducts] = useState<any[] | null>(null);
  const [isLoadingCategoryFilter, setIsLoadingCategoryFilter] = useState(false);
  const [showUpcScanner, setShowUpcScanner] = useState(false);
  const INITIAL_FETCH_LIMIT = 100; // First batch for catalog (infinite scroll loads more)
  const ITEMS_INCREMENT = 80; // Next batches on scroll
  const CATEGORY_FETCH_BATCH = 100;
  const [totalProductsCount, setTotalProductsCount] = useState<number | null>(null);
  const [isLoadingMoreProducts, setIsLoadingMoreProducts] = useState(false);
  const [hasReachedEnd, setHasReachedEnd] = useState(false);
  const [showCartView, setShowCartView] = useState(false);
  const [currentCartId, setCurrentCartId] = useState<string | null>(null);
  const [selectedCartCategory, setSelectedCartCategory] = useState<string>('All');
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingQuantityId, setEditingQuantityId] = useState<string | null>(null);
  const [editingTakenQuantityId, setEditingTakenQuantityId] = useState<string | null>(null);
  const [tempQuantityValue, setTempQuantityValue] = useState<string>('');
  const [tempTakenQuantityValue, setTempTakenQuantityValue] = useState<string>('');
  const productListRef = useRef<FlatList>(null);
  const scrollPositionRef = useRef(0);
  const isAddingToCartRef = useRef(false);
  const addingToCartProductsRef = useRef<Set<string>>(new Set()); // Track products being added
  const currentCartIdRef = useRef<string | null>(null); // Track current cart ID to avoid stale closure
  const hasLoadedShoppingModeRef = useRef(false);
  const isLoadingCartRef = useRef(false);
  const lastSavedCartRef = useRef<string>('');
  const isInShoppingModeRef = useRef(false);
  const isLoadingMoreRef = useRef(false);
  const scrollOffsetBeforeLoadRef = useRef(0);
  const isFetchingProductsRef = useRef(false);
  const isFetchingCountRef = useRef(false);
  const loadedProductsCountRef = useRef(0); // Track actual fetched count from API (not displayed count)
  const hasReachedEndRef = useRef(false); // True when API returns 0 or fewer than limit (no more products)
  const hasInitialLoadRef = useRef(false);
  const scrollThrottleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastScrollYRef = useRef(0);
  const categoryFilterRequestRef = useRef(0);

  // Store-specific pricing (productPrice, dealPrice...) is stored in StoreProductConfig.
  // Only owners/managers/admins are allowed to read those configs in the backend.
  const canViewStoreProductConfigs =
    user?.role === UserRole.ADMIN ||
    user?.role === UserRole.OWNER ||
    user?.role === UserRole.STORE_MANAGER;

  const storeProductConfigPriceFetchedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    storeProductConfigPriceFetchedRef.current = new Set();
  }, [store?._id]);

  // Calculate total cart items count (memoized to prevent recalculation)
  const totalCartItems = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
  }, [cartItems]);

  // Update navigation params with cart badge count
  // Use ref to track previous value and only update when it changes
  const prevCartCountRef = useRef<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      // Only update if the count actually changed
      if (prevCartCountRef.current !== totalCartItems) {
        prevCartCountRef.current = totalCartItems;
        try {
          (navigation as any).setParams({ badgeCount: totalCartItems });
        } catch (error) {
          // Ignore errors if navigation is not ready
          console.log('[Cart] Navigation params update skipped:', error);
        }
      }

      // Cleanup function
      return () => {
        // Optional: Reset on blur if needed
      };
    }, [totalCartItems, navigation])
  );

  // Refresh store-specific pricing when returning to Self Cart.
  useFocusEffect(
    useCallback(() => {
      storeProductConfigPriceFetchedRef.current = new Set();
    }, [])
  );


  const mergeCategoryNames = useCallback((...sources: (string | undefined | null)[][]) => {
    const merged = new Set<string>();
    sources.forEach((list) => {
      list.forEach((name) => {
        if (name) merged.add(name);
      });
    });
    setCategories((prev) => {
      const next = new Set([...prev, ...merged]);
      return Array.from(next).sort((a, b) => a.localeCompare(b));
    });
  }, []);

  const fetchCatalogCategories = useCallback(async () => {
    try {
      const countParams = canViewStoreProductConfigs ? { includeUnverified: true } : undefined;
      const [counts, catalogRows] = await Promise.all([
        productService.getCategoryCounts(countParams),
        categoryService.find({ type: 'products' }),
      ]);
      const countMap = counts || {};
      setCategoryCountsFromServer(countMap);
      const catalogNames = (catalogRows || [])
        .map((c: { name?: string }) => c.name)
        .filter((name): name is string => Boolean(name))
        .sort((a, b) => a.localeCompare(b));
      setProductCategories(catalogNames);
      mergeCategoryNames(catalogNames, Object.keys(countMap));
    } catch (err: any) {
      console.error('[Cart] Error fetching catalog categories:', err);
    }
  }, [mergeCategoryNames, canViewStoreProductConfigs]);

  // Fetch products count
  const fetchProductsCount = useCallback(async () => {
    // Prevent multiple simultaneous calls
    if (isFetchingCountRef.current) {
      return;
    }

    isFetchingCountRef.current = true;
    try {
      const countResult = await productService.count(canViewStoreProductConfigs ? { includeUnverified: true } : {});
      if (countResult && typeof countResult.count === 'number') {
        setTotalProductsCount(countResult.count);
        console.log('[Cart] Total products count:', countResult.count);
      } else {
        console.warn('[Cart] Invalid count response:', countResult);
      }
    } catch (err: any) {
      console.error('[Cart] Error fetching products count:', err);
    } finally {
      isFetchingCountRef.current = false;
    }
  }, []);

  // Override catalog pricing using storeProductConfigs for the current store.
  // If storeProductConfig.productPrice is not set, we fall back to Product.price.
  useEffect(() => {
    if (!store?._id) return;
    if (!canViewStoreProductConfigs) return;
    if (!allProducts || allProducts.length === 0) return;

    const productIds = Array.from(
      new Set(
        allProducts
          .map((p: any) => (p?.productId ? String(p.productId) : p?.id ? String(p.id) : null))
          .filter(Boolean) as string[]
      )
    );

    const idsToFetch = productIds.filter((pid) => !storeProductConfigPriceFetchedRef.current.has(pid));
    if (idsToFetch.length === 0) return;

    let cancelled = false;
    storeProductConfigService
      .getBatch(store._id, idsToFetch)
      .then((byPid) => {
        if (cancelled) return;
        const priceById: Record<string, number> = {};
        idsToFetch.forEach((pid) => {
          const doc = byPid[pid];
          if (doc && doc.productPrice != null) priceById[pid] = doc.productPrice;
        });

        if (Object.keys(priceById).length > 0) {
          setAllProducts((prev) =>
            prev.map((p: any) => {
              const pid = p?.productId ? String(p.productId) : p?.id ? String(p.id) : '';
              if (pid && priceById[pid] != null) {
                return { ...p, price: priceById[pid] };
              }
              return p;
            })
          );
        }

        idsToFetch.forEach((pid) => storeProductConfigPriceFetchedRef.current.add(pid));
      })
      .catch(() => {
        idsToFetch.forEach((pid) => storeProductConfigPriceFetchedRef.current.add(pid));
      });

    return () => {
      cancelled = true;
    };
  }, [allProducts, canViewStoreProductConfigs, store?._id]);

  // When using backend search results, apply store-specific pricing there too.
  useEffect(() => {
    if (!store?._id) return;
    if (!canViewStoreProductConfigs) return;
    if (searchResults === null || !searchResults || searchResults.length === 0) return;

    const productIds = Array.from(
      new Set(
        searchResults
          .map((p: any) => (p?.productId ? String(p.productId) : p?.id ? String(p.id) : null))
          .filter(Boolean) as string[]
      )
    );

    const idsToFetch = productIds.filter((pid) => !storeProductConfigPriceFetchedRef.current.has(pid));
    if (idsToFetch.length === 0) return;

    let cancelled = false;
    storeProductConfigService
      .getBatch(store._id, idsToFetch)
      .then((byPid) => {
        if (cancelled) return;
        const priceById: Record<string, number> = {};
        idsToFetch.forEach((pid) => {
          const doc = byPid[pid];
          if (doc && doc.productPrice != null) priceById[pid] = doc.productPrice;
        });

        if (Object.keys(priceById).length > 0) {
          setSearchResults((prev) =>
            prev
              ? prev.map((p: any) => {
                const pid = p?.productId ? String(p.productId) : p?.id ? String(p.id) : '';
                if (pid && priceById[pid] != null) {
                  return { ...p, price: priceById[pid] };
                }
                return p;
              })
              : prev
          );
        }

        idsToFetch.forEach((pid) => storeProductConfigPriceFetchedRef.current.add(pid));
      })
      .catch(() => {
        idsToFetch.forEach((pid) => storeProductConfigPriceFetchedRef.current.add(pid));
      });

    return () => {
      cancelled = true;
    };
  }, [searchResults, canViewStoreProductConfigs, store?._id]);

  // When a category filter is active, apply store-specific pricing to that list too.
  useEffect(() => {
    if (!store?._id) return;
    if (!canViewStoreProductConfigs) return;
    if (!categoryFilterProducts || categoryFilterProducts.length === 0) return;

    const productIds = Array.from(
      new Set(
        categoryFilterProducts
          .map((p: any) => (p?.productId ? String(p.productId) : p?.id ? String(p.id) : null))
          .filter(Boolean) as string[],
      ),
    );

    const idsToFetch = productIds.filter((pid) => !storeProductConfigPriceFetchedRef.current.has(pid));
    if (idsToFetch.length === 0) return;

    let cancelled = false;
    storeProductConfigService
      .getBatch(store._id, idsToFetch)
      .then((byPid) => {
        if (cancelled) return;
        const priceById: Record<string, number> = {};
        idsToFetch.forEach((pid) => {
          const doc = byPid[pid];
          if (doc && doc.productPrice != null) priceById[pid] = doc.productPrice;
        });

        if (Object.keys(priceById).length > 0) {
          setCategoryFilterProducts((prev) =>
            prev
              ? prev.map((p: any) => {
                const pid = p?.productId ? String(p.productId) : p?.id ? String(p.id) : '';
                if (pid && priceById[pid] != null) {
                  return { ...p, price: priceById[pid] };
                }
                return p;
              })
              : prev,
          );
        }

        idsToFetch.forEach((pid) => storeProductConfigPriceFetchedRef.current.add(pid));
      })
      .catch(() => {
        idsToFetch.forEach((pid) => storeProductConfigPriceFetchedRef.current.add(pid));
      });

    return () => {
      cancelled = true;
    };
  }, [categoryFilterProducts, canViewStoreProductConfigs, store?._id]);

  const fetchProductsForCategory = useCallback(
    async (category: string) => {
      const requestId = ++categoryFilterRequestRef.current;
      setIsLoadingCategoryFilter(true);
      setError(null);
      const findOpts = canViewStoreProductConfigs ? { includeUnverified: true } : {};
      const countKeys = Object.keys(categoryCountsFromServer);
      const apiCategory = resolveCategoryForProductQuery(
        category,
        countKeys,
        productCategories,
        categories,
      );
      try {
        let skip = 0;
        const mapped: any[] = [];
        const seenIds = new Set<string>();
        while (true) {
          const raw = await productService.find({
            category: apiCategory,
            limit: CATEGORY_FETCH_BATCH,
            skip,
            ...findOpts,
          });
          const products = normalizeProductFindResponse(raw);
          if (!products.length) break;
          for (const p of products) {
            const item = mapApiProductToCartItem(p, mapped.length);
            const pid = String(item.productId || item.id);
            if (!seenIds.has(pid)) {
              seenIds.add(pid);
              mapped.push(item);
            }
          }
          skip += products.length;
          if (products.length < CATEGORY_FETCH_BATCH) break;
        }

        let result = mapped;
        if (result.length === 0) {
          result = allProducts.filter((p) => categoriesMatch(p.category, apiCategory));
        }

        if (categoryFilterRequestRef.current === requestId) {
          setCategoryFilterProducts(result);
        }
      } catch (err: any) {
        console.error('[Cart] Error fetching category products:', err);
        if (categoryFilterRequestRef.current === requestId) {
          const fallback = allProducts.filter((p) => categoriesMatch(p.category, apiCategory));
          setCategoryFilterProducts(fallback);
          if (fallback.length === 0) {
            setError(err?.response?.data?.message || err?.message || 'Failed to load category products');
          }
        }
      } finally {
        if (categoryFilterRequestRef.current === requestId) {
          setIsLoadingCategoryFilter(false);
        }
      }
    },
    [
      allProducts,
      canViewStoreProductConfigs,
      categoryCountsFromServer,
      productCategories,
      categories,
    ],
  );

  const handleApplyCatalogCategoryFilter = useCallback(
    async (category: string) => {
      setCartFilterVisible(false);
      if (category === 'All') {
        setSelectedProductCategory('All');
        setCategoryFilterProducts(null);
        setIsLoadingCategoryFilter(false);
        return;
      }
      setSelectedProductCategory(category);
      setCategoryFilterProducts(null);
      setIsLoadingCategoryFilter(true);
      await fetchProductsForCategory(category);
    },
    [fetchProductsForCategory],
  );

  // Fetch products in batches. silentBackground = true: no loading spinner (for prefetch/background refresh)
  const fetchAllProducts = useCallback(async (isRefresh: boolean = false, loadMore: boolean = false, silentBackground: boolean = false) => {
    // Prevent multiple simultaneous calls (except for refresh)
    if (!isRefresh && !loadMore && isFetchingProductsRef.current) {
      return;
    }
    if (loadMore && isFetchingProductsRef.current) {
      return;
    }

    isFetchingProductsRef.current = true;
    try {
      if (isRefresh) {
        loadedProductsCountRef.current = 0;
        hasReachedEndRef.current = false;
        setHasReachedEnd(false);
        isLoadingMoreRef.current = false;
      }

      // Only show loading when not silent (prefetch cache = instant display, no spinner)
      if (!silentBackground) {
        if (isRefresh) {
          setIsRefreshing(true);
        } else if (loadMore) {
          setIsLoadingMoreProducts(true);
        } else {
          setIsLoading(true);
        }
      }
      setError(null);

      const limit = loadMore ? ITEMS_INCREMENT : INITIAL_FETCH_LIMIT;
      // Use allProducts.length for skip when we had duplicates (allProducts < ref) - backend sort fix should prevent this, but fallback helps
      const skip = loadMore
        ? (allProducts.length < loadedProductsCountRef.current ? allProducts.length : loadedProductsCountRef.current)
        : 0;

      console.log('[Cart] Fetching products...', { limit, skip, loadMore, refCount: loadedProductsCountRef.current, stateLength: allProducts.length });
      const products = await productService.find({ limit, skip, ...(canViewStoreProductConfigs ? { includeUnverified: true } : {}) });

      if (!products || products.length === 0) {
        console.log('[Cart] No products found', { loadMore, isRefresh });
        if (loadMore) {
          hasReachedEndRef.current = true;
          setHasReachedEnd(true);
          console.log('[Cart] Reached end of products');
        }
        if (!loadMore) {
          // Only clear if initial load or refresh
          setAllProducts([]);
          setCategories([]);
          loadedProductsCountRef.current = 0;
          hasReachedEndRef.current = false;
          setHasReachedEnd(false);
        }
        if (isRefresh) {
          setIsRefreshing(false);
        }
        if (loadMore) {
          setIsLoadingMoreProducts(false);
        }
        isFetchingProductsRef.current = false;
        isLoadingMoreRef.current = false;
        return;
      }

      const mappedProducts = (products || []).map((product: any, index: number) =>
        mapApiProductToCartItem(product, index),
      );

      if (loadMore) {
        // Update ref immediately (outside setState) so next fetch uses correct skip
        loadedProductsCountRef.current += mappedProducts.length;
        // If we got fewer than limit, we've reached the end
        if (mappedProducts.length < limit) {
          hasReachedEndRef.current = true;
          setHasReachedEnd(true);
          console.log('[Cart] Reached end (got', mappedProducts.length, '< limit', limit, ')');
        }
        // Append products, filter duplicates for display
        setAllProducts(prev => {
          const existingIds = new Set(prev.map(p => String(p.productId || p.id)));
          const newProducts = mappedProducts.filter(p => {
            const pid = String(p.productId || p.id);
            return !existingIds.has(pid);
          });
          if (newProducts.length < mappedProducts.length) {
            console.log('[Cart] Filtered', mappedProducts.length - newProducts.length, 'duplicates for display');
          }
          console.log('[Cart] Added', newProducts.length, 'new products. Total displayed:', prev.length + newProducts.length, 'Total fetched from API:', loadedProductsCountRef.current);
          mergeCategoryNames(mappedProducts.map((p) => p.category));
          return [...prev, ...newProducts];
        });
      } else {
        // Replace all products on refresh or first load
        if (isRefresh || !hasInitialLoadRef.current) {
          hasReachedEndRef.current = mappedProducts.length < limit;
          setHasReachedEnd(mappedProducts.length < limit);
          if (!hasInitialLoadRef.current) {
            hasInitialLoadRef.current = true;
          }

          setAllProducts(mappedProducts);
          loadedProductsCountRef.current = mappedProducts.length;
          mergeCategoryNames(mappedProducts.map((p) => p.category));

          if (store?._id && user?._id) {
            prefetchCache.setCartProducts(
              store._id,
              user._id,
              mappedProducts,
              totalProductsCount,
            );
          }
        }
      }

      console.log('[Cart] Loaded', mappedProducts.length, 'products', loadMore ? '(more)' : isRefresh ? '(refresh)' : '(initial)', 'Total loaded:', loadedProductsCountRef.current);

      // Reset loading states AFTER products are set
      // Use setTimeout to ensure state updates are applied before resetting loading
      if (loadMore) {
        // Brief delay to prevent rapid re-triggers from scroll
        setTimeout(() => {
          isLoadingMoreRef.current = false;
          setIsLoadingMoreProducts(false);
          isFetchingProductsRef.current = false;
        }, 200);
      } else {
        // For initial load and refresh, ensure products are set before resetting loading
        // Use requestAnimationFrame to ensure React has rendered the products first
        requestAnimationFrame(() => {
          setTimeout(() => {
            setIsLoading(false);
            setIsRefreshing(false);
            isLoadingMoreRef.current = false;
            isFetchingProductsRef.current = false;
          }, 50); // Small delay to ensure state updates are applied
        });
      }
    } catch (err: any) {
      console.error('[Cart] Error fetching products:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load products');
      if (!loadMore) {
        setAllProducts([]);
        setCategories([]);
      }
      // Reset loading states on error
      setIsLoading(false);
      if (isRefresh) {
        setIsRefreshing(false);
      }
      if (loadMore) {
        setIsLoadingMoreProducts(false);
      }
      isFetchingProductsRef.current = false;
      isLoadingMoreRef.current = false;
    }
  }, [allProducts.length, canViewStoreProductConfigs, mergeCategoryNames, store?._id, user?._id, totalProductsCount]);

  // Memoize cart item IDs set for O(1) lookup instead of O(n) .some() calls
  const cartItemIds = useMemo(() => {
    return new Set(cartItems.map(item => item.productId || item.id));
  }, [cartItems]);

  // Use searchResults when user has searched (backend), else filter allProducts (client-side with brand)
  const availableProducts = useMemo(() => {
    const searchText = searchQuery.trim();
    const useBackendResults = searchText.length >= 2 && searchResults !== null;
    const q = searchText.length >= 2 ? searchText.toLowerCase() : '';

    const matchesSearch = (item: any) =>
      q === '' ||
      (item.name && item.name.toLowerCase().includes(q)) ||
      (item.brand && item.brand.toLowerCase().includes(q)) ||
      ((item.brand || '') + ' ' + (item.name || '')).toLowerCase().includes(q) ||
      (item.sku && item.sku.toLowerCase().includes(q)) ||
      (item.upc && item.upc.toLowerCase().includes(q)) ||
      (item.skuOrUPC && item.skuOrUPC.toLowerCase().includes(q)) ||
      (item.category && item.category.toLowerCase().includes(q));

    // Category filter: always use server-fetched list (never client-filter partial allProducts).
    if (selectedProductCategory !== 'All' && !useBackendResults) {
      if (isLoadingCategoryFilter && categoryFilterProducts === null) {
        return [];
      }
      if (categoryFilterProducts === null) {
        return [];
      }
      return categoryFilterProducts.filter(matchesSearch);
    }

    const source = useBackendResults ? searchResults : allProducts;
    if (!source || source.length === 0) return [];

    return source.filter((item: any) => {
      if (
        useBackendResults &&
        selectedProductCategory !== 'All' &&
        !categoriesMatch(item.category, selectedProductCategory)
      ) {
        return false;
      }
      return matchesSearch(item);
    });
  }, [
    allProducts,
    searchResults,
    searchQuery,
    selectedProductCategory,
    categoryFilterProducts,
    isLoadingCategoryFilter,
  ]);

  const hasCatalogProducts = allProducts.length > 0;
  const isCatalogInitialFetch =
    currentScreen === 'create' &&
    selectedProductCategory === 'All' &&
    searchResults === null &&
    isLoading &&
    !isRefreshing &&
    !isLoadingMoreProducts &&
    !isLoadingCategoryFilter;
  const showCatalogSkeleton = useInitialSkeleton(isCatalogInitialFetch, hasCatalogProducts);

  // Fetch products on mount - use prefetch cache for instant display (like Inventory), then refresh in background
  React.useEffect(() => {
    if (!authLoading && user?._id && store?._id) {
      const cached = prefetchCache.getCartProducts(store._id, user._id);
      const hasCache = Boolean(cached?.products?.length);

      if (cached && cached.products && cached.products.length > 0) {
        // Show cached data instantly - no loading spinner (same as Inventory)
        setAllProducts(cached.products);
        setTotalProductsCount(cached.totalCount);
        mergeCategoryNames(cached.products.map((p: any) => p.category));
        loadedProductsCountRef.current = cached.products.length;
        const atEnd =
          cached.products.length < INITIAL_FETCH_LIMIT ||
          (cached.totalCount != null && cached.products.length >= cached.totalCount);
        hasReachedEndRef.current = atEnd;
        setHasReachedEnd(atEnd);
        setIsLoading(false);
      }

      const shouldLoad = !hasInitialLoadRef.current && !isFetchingProductsRef.current;
      if (shouldLoad) {
        isFetchingProductsRef.current = false;
        isFetchingCountRef.current = false;
        fetchProductsCount();
        fetchCatalogCategories();
        // If we have cache: silent background refetch (no spinner). If not: show loading
        fetchAllProducts(false, false, hasCache);
      } else if (allProducts.length > 0 && !hasInitialLoadRef.current) {
        hasInitialLoadRef.current = true;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?._id, store?._id]);

  // Storage key for cart persistence (per user/store combination)
  const getCartStorageKey = useCallback(() => {
    if (!user?._id || !store?._id) return null;
    return `cart_${user._id}_${store._id}`;
  }, [user?._id, store?._id]);

  // Save cart to local storage
  // Helper function to update cart ID in both state and ref
  const updateCurrentCartId = useCallback((cartId: string | null) => {
    currentCartIdRef.current = cartId;
    setCurrentCartId(cartId);
  }, []);

  // Sync React Query cache to state so revisits show instantly (iOS + Android)
  useEffect(() => {
    const cart = cartQuery.data;
    if (!cart || cart.metadata?.completed || !cart.items?.length) return;
    const mappedItems = cart.items.map((item: any) => {
      const productDetails = typeof item.productId === 'object' && item.productId !== null ? item.productId : {};
      const productId = typeof item.productId === 'string' ? item.productId : (item.productId?._id || item.productId);
      return {
        id: item._id || item.id,
        productId,
        quantity: item.qty || item.quantity || 0,
        name: productDetails.name || item.snapshot?.name || 'Unknown Product',
        price: productDetails.price || item.snapshot?.price || 0,
        category: productDetails.category || item.snapshot?.category || '',
        sku: productDetails.skuOrUPC || productDetails.sku || item.snapshot?.sku || '',
        brand: productDetails.brand || '',
        sizeOrVariant: productDetails.sizeOrVariant || item.snapshot?.sizeOrVariant || '',
      };
    });
    setCartItems(mappedItems);
    if (cart._id) updateCurrentCartId(cart._id);
  }, [cartQuery.data, updateCurrentCartId]);

  const saveCartToStorage = useCallback(async (itemsToSave?: any[], cartIdToSave?: string | null) => {
    const storageKey = getCartStorageKey();
    if (!storageKey) {
      return;
    }

    try {
      // Use provided items/cartId or fall back to current state/ref
      const items = itemsToSave !== undefined ? itemsToSave : cartItems;
      const cartId = cartIdToSave !== undefined ? cartIdToSave : currentCartIdRef.current;

      const cartData = {
        cartItems: items,
        currentCartId: cartId,
        timestamp: Date.now()
      };
      await AsyncStorage.setItem(storageKey, JSON.stringify(cartData));
      console.log('[Cart] Saved cart to storage:', {
        itemsCount: items.length,
        cartId: cartId,
        storageKey
      });
    } catch (err) {
      console.error('[Cart] Error saving cart to storage:', err);
    }
  }, [getCartStorageKey]); // Remove cartItems and currentCartId from deps - they're passed as params or accessed via closure

  // Load cart from local storage
  const loadCartFromStorage = useCallback(async () => {
    // Prevent multiple simultaneous calls
    if (isLoadingCartRef.current) {
      return;
    }

    const storageKey = getCartStorageKey();
    if (!storageKey || !user?._id || !store?._id) {
      return;
    }

    isLoadingCartRef.current = true;
    try {
      // First try to load from backend to get latest data
      try {
        const cart: any = await cartService.getByStoreAndOwner(store._id, user._id);
        // Skip loading if cart is marked as completed (purchase was saved)
        if (cart && cart.metadata?.completed) {
          console.log('[Cart] Cart is marked as completed, skipping load');
          // Clear local storage if cart is completed
          try {
            await AsyncStorage.removeItem(storageKey);
          } catch (clearErr) {
            console.error('[Cart] Error clearing completed cart from storage:', clearErr);
          }
          setCartItems([]);
          updateCurrentCartId(null);
          return;
        }
        if (cart && cart.items && cart.items.length > 0) {
          console.log('[Cart] Loaded cart from backend:', {
            itemsCount: cart.items.length,
            cartId: cart._id
          });
          const mappedItems = cart.items.map((item: any) => {
            // Handle populated productId (object) or string ID
            const productDetails = typeof item.productId === 'object' && item.productId !== null
              ? item.productId
              : {};
            const productId = typeof item.productId === 'string'
              ? item.productId
              : (item.productId?._id || item.productId);

            return {
              id: item._id || item.id,
              productId: productId,
              quantity: item.qty || item.quantity || 0,
              name: productDetails.name || item.snapshot?.name || 'Unknown Product',
              price: productDetails.price || item.snapshot?.price || 0,
              category: productDetails.category || item.snapshot?.category || '',
              sku: productDetails.skuOrUPC || productDetails.sku || item.snapshot?.sku || '',
              brand: productDetails.brand || '',
              sizeOrVariant: productDetails.sizeOrVariant || item.snapshot?.sizeOrVariant || '',
            };
          });
          setCartItems(mappedItems);
          if (cart._id) {
            updateCurrentCartId(cart._id);
          }
          // Update navigation params with cart count for BottomBar badge
          const totalCount = mappedItems.reduce((sum: number, item: any) => sum + (item.quantity || 0), 0);
          try {
            (navigation as any).setParams({ badgeCount: totalCount });
          } catch (error) {
            // Ignore navigation errors
          }
          // Update storage with latest data (directly, not using saveCartToStorage to avoid dependency loop)
          const cartData = {
            cartItems: mappedItems,
            currentCartId: cart._id,
            timestamp: Date.now()
          };
          await AsyncStorage.setItem(storageKey, JSON.stringify(cartData));
          return;
        }
        if (cart && cart._id) {
          setCartItems([]);
          updateCurrentCartId(cart._id);
          return;
        }
      } catch (backendErr) {
        console.log('[Cart] Backend cart not found, loading from storage');
      }

      // Fallback to storage if backend doesn't have cart
      const storedData = await AsyncStorage.getItem(storageKey);
      if (storedData) {
        const cartData = JSON.parse(storedData);
        console.log('[Cart] Loading cart from storage:', {
          itemsCount: cartData.cartItems?.length || 0,
          cartId: cartData.currentCartId,
          storageKey
        });

        if (cartData.cartItems && Array.isArray(cartData.cartItems) && cartData.cartItems.length > 0) {
          setCartItems(cartData.cartItems);
          // Update navigation params with cart count for BottomBar badge
          const totalCount = cartData.cartItems.reduce((sum: number, item: any) => sum + (item.quantity || 0), 0);
          try {
            (navigation as any).setParams({ badgeCount: totalCount });
          } catch (error) {
            // Ignore navigation errors
          }
        }
        if (cartData.currentCartId) {
          updateCurrentCartId(cartData.currentCartId);
        }
      } else {
        console.log('[Cart] No cart data found in storage for key:', storageKey);
        // Clear cart if no data found
        setCartItems([]);
        updateCurrentCartId(null);
      }
    } catch (err) {
      console.error('[Cart] Error loading cart from storage:', err);
    } finally {
      isLoadingCartRef.current = false;
    }
  }, [getCartStorageKey, user?._id, store?._id]);

  // Clear cart from local storage
  const clearCartFromStorage = useCallback(async () => {
    const storageKey = getCartStorageKey();
    if (!storageKey) return;

    try {
      await AsyncStorage.removeItem(storageKey);
    } catch (err) {
      console.error('[Cart] Error clearing cart from storage:', err);
    }
  }, [getCartStorageKey]);

  // Load shopping items from backend cart (sync with database)
  const loadShoppingItemsFromCart = useCallback(async (cart: any): Promise<any[]> => {
    if (!cart || !cart.items || !Array.isArray(cart.items) || cart.items.length === 0) {
      return [];
    }

    return cart.items.map((item: any) => {
      // Handle populated productId (object) or string ID
      const productDetails = typeof item.productId === 'object' && item.productId !== null
        ? item.productId
        : {};
      const productId = typeof item.productId === 'string'
        ? item.productId
        : (item.productId?._id || item.productId);

      // Map cart item status to UI status
      const uiStatus = mapCartToUIStatus(item.status || CartItemStatus.PENDING);
      // takenQuantity is the qty when status is TAKEN, otherwise 0
      const takenQuantity = item.status === CartItemStatus.TAKEN ? (item.qty || 0) : 0;

      return {
        id: item._id || item.id || productId,
        productId: productId,
        quantity: item.qty || item.quantity || 0,
        name: productDetails.name || 'Unknown Product',
        price: productDetails.price || 0,
        category: productDetails.category || '',
        sku: productDetails.skuOrUPC || productDetails.sku || '',
        brand: productDetails.brand || '',
        sizeOrVariant: productDetails.sizeOrVariant || '',
        images: productDetails.images || [],
        status: uiStatus,
        takenQuantity: takenQuantity,
      };
    });
  }, []);

  // Load cart from storage when component mounts or when user/store becomes available
  useEffect(() => {
    if (user?._id && store?._id && !authLoading) {
      const cached = prefetchCache.getCart(store._id, user._id);
      if (cached) {
        setCartItems(cached.mappedItems);
        updateCurrentCartId(cached.cartId);
      }
      requestAnimationFrame(() => {
        loadCartFromStorage();
      });
    }
  }, [user?._id, store?._id, loadCartFromStorage, authLoading, updateCurrentCartId]);

  // Listen for app state changes to refresh cart count when app comes to foreground
  const lastAppStateRef = useRef<AppStateStatus>(AppState.currentState);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      // Only reload if actually transitioning from background to active
      if (nextAppState === 'active' && lastAppStateRef.current !== 'active' && user?._id && store?._id && !isLoadingCartRef.current) {
        // Reload cart from storage when app comes to foreground
        console.log('[Cart] App came to foreground, reloading cart');
        loadCartFromStorage();
        // Also update navigation params with current cart count
        const currentCount = cartItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
        if (currentCount > 0) {
          try {
            (navigation as any).setParams({ badgeCount: currentCount });
          } catch (error) {
            // Ignore navigation errors
          }
        }
      }
      lastAppStateRef.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [user?._id, store?._id, loadCartFromStorage, cartItems, navigation]);

  const lastCartKeyRef = useRef<string | null>(null);

  // Load cart when screen is focused (always reload to ensure sync with backend)
  useFocusEffect(
    useCallback(() => {
      if (user?._id && store?._id) {
        const cartKey = `${user._id}_${store._id}`;
        lastCartKeyRef.current = cartKey;
        // Always reload from backend when screen is focused to ensure cart is up-to-date
        loadCartFromStorage();
      }
    }, [user?._id, store?._id, loadCartFromStorage])
  );

  // Subscribe to real-time cart updates from other screens (e.g., Dashboard)
  useEffect(() => {
    const unsubscribe = cartEvents.subscribe(() => {
      console.log('[Cart] Received cart update event, reloading cart');
      // Reload cart when update event is received
      if (user?._id && store?._id) {
        loadCartFromStorage();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [user?._id, store?._id, loadCartFromStorage]);

  // Save cart whenever it changes (with a small delay to ensure state is updated)
  // Only save if cart actually changed to prevent loops
  useEffect(() => {
    // Don't save if we're in shopping mode - it will cause loops
    if (isInShoppingModeRef.current) {
      return;
    }

    if (user?._id && store?._id && cartItems.length >= 0 && !isLoadingCartRef.current) {
      // Create a hash of cart items to detect actual changes
      const cartHash = JSON.stringify({
        items: cartItems.map(item => ({ id: item.id, quantity: item.quantity })),
        cartId: currentCartId
      });

      // Only save if cart actually changed
      if (cartHash !== lastSavedCartRef.current) {
        lastSavedCartRef.current = cartHash;
        // Use setTimeout to ensure state has been updated
        const timeoutId = setTimeout(() => {
          // Pass current values explicitly to avoid closure issues
          saveCartToStorage(cartItems, currentCartId);
        }, 300); // Increased delay to debounce
        return () => clearTimeout(timeoutId);
      }
    }
  }, [cartItems, currentCartId, saveCartToStorage, user?._id, store?._id]);

  // Map UI status to CartItemStatus
  const mapUIToCartStatus = (status: string): CartItemStatus => {
    switch (status) {
      case 'available':
        return CartItemStatus.TAKEN;
      case 'notAvailable':
        return CartItemStatus.NOT_AVAILABLE;
      case 'unmarked':
        return CartItemStatus.FORGOTTEN;
      default:
        return CartItemStatus.PENDING;
    }
  };

  // Map CartItemStatus to UI status
  const mapCartToUIStatus = (status: CartItemStatus): string => {
    switch (status) {
      case CartItemStatus.TAKEN:
        return 'available';
      case CartItemStatus.NOT_AVAILABLE:
        return 'notAvailable';
      case CartItemStatus.FORGOTTEN:
        return 'unmarked';
      default:
        return 'unmarked';
    }
  };

  // Memoize total filtered count to avoid recalculating on every scroll
  const totalFilteredCount = useMemo(() => {
    if (allProducts.length === 0) return 0;

    const lowerSearchQuery = searchQuery.toLowerCase();
    const hasSearch = searchQuery !== '';

    return allProducts.filter(item => {
      if (selectedProductCategory !== 'All' && item.category !== selectedProductCategory) {
        return false;
      }
      if (hasSearch) {
        const matchesSearch =
          item.name.toLowerCase().includes(lowerSearchQuery) ||
          (item.sku && item.sku.toLowerCase().includes(lowerSearchQuery)) ||
          ((item as any).upc && (item as any).upc.toLowerCase().includes(lowerSearchQuery)) ||
          ((item as any).skuOrUPC && (item as any).skuOrUPC.toLowerCase().includes(lowerSearchQuery)) ||
          (item.category && item.category.toLowerCase().includes(lowerSearchQuery));
        if (!matchesSearch) return false;
      }
      return true;
    }).length;
  }, [allProducts, searchQuery, selectedProductCategory]);

  // FlatList onEndReached: load more products when user scrolls near bottom (skip when search is active)
  // Use only refs for guards - state (isLoadingMoreProducts) causes stale closure, blocking taps after load completes
  const handleLoadMore = useCallback(() => {
    if (searchResults !== null) return;
    if (selectedProductCategory !== 'All') return;
    const hasMoreProducts = !hasReachedEndRef.current;
    const blocked = isLoadingMoreRef.current || isFetchingProductsRef.current;
    const shouldLoadMore = !blocked && hasMoreProducts;
    if (shouldLoadMore) {
      isLoadingMoreRef.current = true;
      fetchAllProducts(false, true);
    }
  }, [searchResults, fetchAllProducts, selectedProductCategory]);

  // Force load more when we've reached "end" but count says there are more (handles count/find inconsistency)
  const handleLoadRemaining = useCallback(() => {
    if (searchResults !== null) return;
    if (isLoadingMoreRef.current || isFetchingProductsRef.current) return;
    hasReachedEndRef.current = false;
    setHasReachedEnd(false);
    isLoadingMoreRef.current = true;
    fetchAllProducts(false, true);
  }, [searchResults, fetchAllProducts]);

  const handleCatalogRefresh = useCallback(() => {
    if (searchQuery.trim().length >= 2) {
      setSearchResults(null);
      setSearchQuery('');
      setSearchInputValue('');
    }
    if (selectedProductCategory !== 'All') {
      fetchCatalogCategories();
      fetchProductsForCategory(selectedProductCategory);
      return;
    }
    loadedProductsCountRef.current = 0;
    hasReachedEndRef.current = false;
    setHasReachedEnd(false);
    isLoadingMoreRef.current = false;
    setCategoryFilterProducts(null);
    fetchProductsCount();
    fetchCatalogCategories();
    fetchAllProducts(true, false);
  }, [
    searchQuery,
    fetchAllProducts,
    fetchProductsCount,
    fetchCatalogCategories,
    fetchProductsForCategory,
    selectedProductCategory,
  ]);

  // Track scroll position for add-to-cart scroll restore
  const handleListScroll = useCallback((event: any) => {
    if (!isAddingToCartRef.current) {
      scrollPositionRef.current = event.nativeEvent.contentOffset.y;
    }
  }, []);

  const addToCart = async (item: any) => {
    if (!user?._id || !store?._id) {
      Alert.alert('Error', 'Please log in and ensure you have a store set up.');
      return;
    }

    const productId = item.productId;
    if (!productId) {
      Alert.alert('Error', 'Product ID is required');
      return;
    }

    // Prevent multiple simultaneous calls for the same product
    if (addingToCartProductsRef.current.has(productId)) {
      console.log('[Cart] Already adding product to cart:', productId);
      return;
    }

    // Mark this product as being added
    addingToCartProductsRef.current.add(productId);
    isAddingToCartRef.current = true;
    const savedScrollY = scrollPositionRef.current;

    // Declare variables outside try block so they're accessible in catch block
    let existingItem: any = null;
    let originalQuantity = 0;
    let wasNewItem = false;

    try {
      setError(null);

      // Use functional state update to get latest cart items and avoid stale closure

      setCartItems(prevItems => {
        existingItem = prevItems.find(i => i.productId === productId);
        if (existingItem) {
          originalQuantity = existingItem.quantity;
          wasNewItem = false;
        } else {
          wasNewItem = true;
        }
        return prevItems; // Don't change state here, just read it
      });

      // Use ref to get current cart ID (always up-to-date)
      const currentCartIdValue = currentCartIdRef.current;

      // Optimistic UI update - update immediately using functional update
      setCartItems(prevItems => {
        const existing = prevItems.find(i => i.productId === productId);
        if (existing && existing.productId) {
          const newQuantity = existing.quantity + 1;
          return prevItems.map(i =>
            i.productId === productId ? { ...i, quantity: newQuantity } : i
          );
        } else {
          return [...prevItems, {
            ...item,
            quantity: 1,
            productId: productId,
            id: productId
          }];
        }
      });

      // Show success message after state update (deferred to avoid render-phase state update)
      if (wasNewItem) {
        // Use setTimeout to defer the feedback call until after render completes
        setTimeout(() => {
          feedback.success(`${formatProductName(item)} added to cart!`);
        }, 0);
      }

      // Get or create cart for this storeId/ownerId combination
      let cartId = currentCartIdValue;
      if (!cartId) {
        console.log('[Cart] Getting or creating cart for storeId:', store._id, 'ownerId:', user._id);
        // Try to get existing cart first
        let cart = await cartService.getByStoreAndOwner(store._id, user._id);

        if (!cart || !cart._id) {
          // Create new cart if it doesn't exist
          console.log('[Cart] Creating new cart');
          cart = await cartService.add({
            storeId: store._id,
            ownerId: user._id,
            name: 'Shopping Cart',
            items: [],
            metadata: {}
          });
        }
        cartId = cart._id || '';
        updateCurrentCartId(cartId);
        console.log('[Cart] Using cart:', cartId);

        // Update local state with cart items if cart was found (merge with optimistic update)
        if (cart.items && cart.items.length > 0) {
          const cartItemsArray = cart.items; // Store in variable to help TypeScript narrow type
          setCartItems(prevItems => {
            const mappedItems = cartItemsArray.map((cartItem: any) => {
              // Handle populated productId (object) or string ID
              const productDetails = typeof cartItem.productId === 'object' && cartItem.productId !== null
                ? cartItem.productId
                : {};
              const pid = typeof cartItem.productId === 'string'
                ? cartItem.productId
                : (cartItem.productId?._id || cartItem.productId);

              return {
                id: pid,
                productId: pid,
                name: productDetails.name || 'Unknown Product',
                price: productDetails.price || 0,
                category: productDetails.category || '',
                brand: productDetails.brand || '',
                sku: productDetails.skuOrUPC || productDetails.sku || '',
                quantity: cartItem.qty || 1,
                status: cartItem.status || CartItemStatus.PENDING,
              };
            });

            // Merge with existing optimistic updates
            const mergedItems = [...prevItems];
            mappedItems.forEach(mappedItem => {
              const existingIndex = mergedItems.findIndex(i => i.productId === mappedItem.productId);
              if (existingIndex >= 0) {
                // Keep the optimistic quantity if it's higher (user might have clicked multiple times)
                mergedItems[existingIndex] = {
                  ...mappedItem,
                  quantity: Math.max(mergedItems[existingIndex].quantity, mappedItem.quantity)
                };
              } else {
                mergedItems.push(mappedItem);
              }
            });
            return mergedItems;
          });
        }
      }

      // Sync with backend (non-blocking, fire and forget)
      // Use functional state update to get latest state when API call completes
      if (existingItem && existingItem.productId) {
        setCartItems(prevItems => {
          const currentItem = prevItems.find(i => i.productId === productId);
          const newQuantity = currentItem ? currentItem.quantity : existingItem.quantity + 1;
          console.log('[Cart] Syncing existing item update:', existingItem.productId, 'new qty:', newQuantity);

          cartService.updateItem(cartId, existingItem.productId, {
            qty: newQuantity
          }).then(() => {
            // Save to storage after successful API call - use functional update to get latest state
            setCartItems(latestItems => {
              saveCartToStorage(latestItems, cartId);
              return latestItems; // Don't change state
            });
            console.log('[Cart] Item quantity synced successfully');
          }).catch((err: any) => {
            console.error('[Cart] Error syncing item update:', err);
            const msg = err?.response?.data?.message || err?.message || '';
            setError(msg || 'Failed to sync cart');
            if (msg?.toLowerCase().includes('item not found in cart')) {
              loadCartFromStorage();
            } else {
              setCartItems(prev => prev.map(i =>
                i.productId === productId ? { ...i, quantity: existingItem.quantity } : i
              ));
            }
          });

          return prevItems; // Return unchanged for this update
        });
      } else {
        // Add new item via API
        console.log('[Cart] Syncing new item with productId:', productId);
        cartService.addItem(cartId, {
          productId: productId,
          qty: 1,
          status: CartItemStatus.PENDING
        }).then(() => {
          // Save to storage after successful API call - use functional update to get latest state
          setCartItems(latestItems => {
            saveCartToStorage(latestItems, cartId);
            return latestItems; // Don't change state
          });
          console.log('[Cart] Item synced successfully');
        }).catch((err: any) => {
          console.error('[Cart] Error syncing new item:', err);
          setError(err?.response?.data?.message || err?.message || 'Failed to sync cart');
          // Revert optimistic update on error
          setCartItems(prev => prev.filter(i => i.productId !== productId));
        });
      }

      // Restore scroll position after state update
      setTimeout(() => {
        if (productListRef.current && savedScrollY > 0) {
          productListRef.current.scrollToOffset({ offset: savedScrollY, animated: false });
        }
        isAddingToCartRef.current = false;
        addingToCartProductsRef.current.delete(productId);
      }, 50);
    } catch (err: any) {
      console.error('[Cart] Error in addToCart:', err);
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to add item to cart';
      setError(errorMessage);

      // Revert optimistic update on error using functional update
      setCartItems(prevItems => {
        if (wasNewItem) {
          // Remove the item if it was new
          return prevItems.filter(i => i.productId !== productId);
        } else {
          // Revert to original quantity if it was an existing item
          return prevItems.map(i =>
            i.productId === productId ? { ...i, quantity: originalQuantity } : i
          );
        }
      });

      // Restore scroll position even on error
      setTimeout(() => {
        if (productListRef.current && savedScrollY > 0) {
          productListRef.current.scrollToOffset({ offset: savedScrollY, animated: false });
        }
        isAddingToCartRef.current = false;
        addingToCartProductsRef.current.delete(productId);
      }, 50);
    }
  };

  const updateCartQuantity = async (productId: string, delta: number) => {
    setError(null);

    const item = cartItems.find(i => i.productId === productId || i.id === productId);
    if (!item) {
      return;
    }

    // Save previous state for potential revert
    const previousItems = [...cartItems];
    const previousQuantity = item.quantity;

    // Optimistic UI update - update immediately
    const newQuantity = Math.max(0, item.quantity + delta);

    if (newQuantity === 0) {
      // Remove item immediately from UI
      const filteredItems = cartItems.filter(cartItem => cartItem.productId !== productId && cartItem.id !== productId);
      setCartItems(filteredItems);

      // Sync with backend (non-blocking)
      if (currentCartId && item.productId) {
        cartService.removeItem(currentCartId, item.productId)
          .then(() => saveCartToStorage(filteredItems, currentCartId))
          .catch((err: any) => {
            console.error('Error removing item:', err);
            if (isIgnorableCartError(err)) {
              // Item is already missing on the server – keep local state as source of truth
              saveCartToStorage(filteredItems, currentCartId).catch((storageErr: any) => {
                console.error('Error saving cart after ignorable removeItem error:', storageErr);
              });
              return;
            }
            setError(err?.response?.data?.message || err?.message || 'Failed to remove item');
            // Revert optimistic update on error
            setCartItems(previousItems);
          });
      }
    } else {
      // Update quantity immediately in UI
      const updatedItems = cartItems.map(cartItem =>
        (cartItem.productId === productId || cartItem.id === productId) ? { ...cartItem, quantity: newQuantity } : cartItem
      );
      setCartItems(updatedItems);

      // Sync with backend (non-blocking)
      if (currentCartId && item.productId) {
        cartService.updateItem(currentCartId, item.productId, {
          qty: newQuantity
        })
          .then(() => saveCartToStorage(updatedItems, currentCartId))
          .catch((err: any) => {
            const msg = err?.response?.data?.message || err?.message || '';
            setError(msg || 'Failed to update cart');
            if (msg?.toLowerCase().includes('item not found in cart')) {
              loadCartFromStorage();
            } else {
              setCartItems(previousItems);
            }
          });
      }
    }
  };

  // Handle direct quantity input for cart items
  const handleQuantityInputStart = (itemId: string, currentQuantity: number) => {
    setEditingQuantityId(itemId);
    setTempQuantityValue(currentQuantity.toString());
  };

  const handleQuantityInputChange = (value: string) => {
    // Only allow numeric input
    const numericValue = value.replace(/[^0-9]/g, '');
    setTempQuantityValue(numericValue);
  };

  const handleQuantityInputEnd = async (productId: string) => {
    const item = cartItems.find(i => i.productId === productId || i.id === productId);
    if (!item) {
      setEditingQuantityId(null);
      setTempQuantityValue('');
      return;
    }

    // If input is empty or invalid, use current quantity
    const inputValue = tempQuantityValue.trim() === '' ? item.quantity : parseInt(tempQuantityValue, 10);
    const newQuantity = isNaN(inputValue) || inputValue < 0 ? item.quantity : Math.min(inputValue, 9999); // Max 9999

    setEditingQuantityId(null);
    setTempQuantityValue('');

    if (newQuantity === 0) {
      // Remove item if quantity is 0
      await removeFromCart(productId);
    } else if (newQuantity !== item.quantity) {
      // Update quantity if changed
      const previousItems = [...cartItems];
      const updatedItems = cartItems.map(cartItem =>
        (cartItem.productId === productId || cartItem.id === productId) ? { ...cartItem, quantity: newQuantity } : cartItem
      );
      setCartItems(updatedItems);

      // Sync with backend (non-blocking)
      if (currentCartId && item.productId) {
        cartService.updateItem(currentCartId, item.productId, {
          qty: newQuantity
        })
          .then(() => saveCartToStorage(updatedItems, currentCartId))
          .catch((err: any) => {
            const msg = err?.response?.data?.message || err?.message || '';
            setError(msg || 'Failed to update cart');
            if (msg?.toLowerCase().includes('item not found in cart')) {
              loadCartFromStorage();
            } else {
              setCartItems(previousItems);
            }
          });
      }
    }
  };

  // Handle direct quantity input for shopping mode (taken quantity)
  const handleTakenQuantityInputStart = (itemId: string, currentQuantity: number) => {
    setEditingTakenQuantityId(itemId);
    setTempTakenQuantityValue(currentQuantity.toString());
  };

  const handleTakenQuantityInputChange = (value: string) => {
    // Only allow numeric input
    const numericValue = value.replace(/[^0-9]/g, '');
    setTempTakenQuantityValue(numericValue);
  };

  const handleTakenQuantityInputEnd = async (itemId: string) => {
    const item = shoppingItems.find(i => i.id === itemId);
    if (!item) {
      setEditingTakenQuantityId(null);
      setTempTakenQuantityValue('');
      return;
    }

    // If input is empty or invalid, use current taken quantity
    const currentTaken = item.takenQuantity || 0;
    const inputValue = tempTakenQuantityValue.trim() === '' ? currentTaken : parseInt(tempTakenQuantityValue, 10);
    const newTaken = isNaN(inputValue) || inputValue < 0
      ? currentTaken
      : Math.min(inputValue, 9999); // No limit to collected quantity; cap at 9999 for sanity

    setEditingTakenQuantityId(null);
    setTempTakenQuantityValue('');

    if (newTaken !== currentTaken) {
      // Update via API if cart exists (non-blocking)
      if (currentCartId && item.productId) {
        cartService.updateItem(currentCartId, item.productId, {
          qty: newTaken,
          status: newTaken > 0 ? CartItemStatus.TAKEN : CartItemStatus.PENDING
        }).catch((err: any) => {
          const msg = err?.response?.data?.message || err?.message || '';
          setError(msg || 'Failed to update quantity');
          if (msg?.toLowerCase().includes('item not found in cart')) {
            loadCartFromStorage();
          }
        });
      }

      // Update UI immediately
      setShoppingItems(prevItems =>
        prevItems.map(shoppingItem =>
          shoppingItem.id === itemId ? { ...shoppingItem, takenQuantity: newTaken } : shoppingItem
        )
      );
    }
  };

  const removeFromCart = async (productId: string) => {
    setError(null);

    const item = cartItems.find(i => i.productId === productId || i.id === productId);

    // Save previous state for potential revert
    const previousItems = [...cartItems];

    // Optimistic UI update - remove immediately
    const filteredItems = cartItems.filter(cartItem => cartItem.productId !== productId && cartItem.id !== productId);
    setCartItems(filteredItems);

    // Sync with backend (non-blocking)
    if (currentCartId && item?.productId) {
      cartService.removeItem(currentCartId, item.productId)
        .then(() => saveCartToStorage(filteredItems, currentCartId))
        .catch((err: any) => {
          console.error('Error removing from cart:', err);
          if (isIgnorableCartError(err)) {
            // Item is already missing on the server – keep local state and storage
            saveCartToStorage(filteredItems, currentCartId).catch((storageErr: any) => {
              console.error('Error saving cart after ignorable removeFromCart error:', storageErr);
            });
            return;
          }
          setError(err?.response?.data?.message || err?.message || 'Failed to remove item');
          // Revert optimistic update on error
          setCartItems(previousItems);
        });
    } else {
      // Save to storage immediately if no backend cart
      saveCartToStorage(filteredItems, currentCartId).catch((err: any) => {
        console.error('Error saving to storage:', err);
      });
    }
  };

  const startShopping = async () => {
    if (!user?._id || !store?._id) {
      feedback.error('Please log in and ensure you have a store set up.');
      return;
    }

    try {
      setError(null);

      // Create timeout promise (15 seconds instead of 30)
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout. Please check your connection and try again.')), 15000);
      });

      // Ensure cart exists - get or create for this storeId/ownerId
      let cartId = currentCartId;
      let cart = null;

      if (!cartId) {
        // Try to get existing cart first with timeout
        try {
          cart = await Promise.race([
            cartService.getByStoreAndOwner(store._id, user._id),
            timeoutPromise
          ]) as any;
        } catch (err: any) {
          console.error('[Cart] Error getting cart by store and owner:', err);
          // Continue to create new cart if get fails
        }

        if (!cart || !cart._id) {
          // Create new cart if it doesn't exist
          const items: ICartItem[] = cartItems.map(item => ({
            productId: item.productId || '',
            qty: item.quantity,
            status: CartItemStatus.PENDING
          }));

          try {
            cart = await Promise.race([
              cartService.add({
                storeId: store._id,
                ownerId: user._id,
                name: 'Shopping Cart',
                items: items,
                metadata: {}
              }),
              timeoutPromise
            ]) as any;
          } catch (err: any) {
            const errorMessage = err?.message || err?.response?.data?.message || 'Failed to create cart';
            feedback.error(errorMessage);
            return;
          }
        }
        cartId = cart?._id || '';
        if (cartId) {
          updateCurrentCartId(cartId);
        }
      } else {
        // Sync with backend to get latest cart items with timeout
        try {
          cart = await Promise.race([
            cartService.get(cartId),
            timeoutPromise
          ]) as any;
        } catch (err: any) {
          console.error('[Cart] Error fetching cart for sync:', err);
          // Fallback to getting by store and owner with timeout
          try {
            cart = await Promise.race([
              cartService.getByStoreAndOwner(store._id, user._id),
              timeoutPromise
            ]) as any;
            if (cart && cart._id) {
              cartId = cart._id;
              updateCurrentCartId(cartId);
            }
          } catch (fallbackErr: any) {
            console.error('[Cart] Error in fallback cart fetch:', fallbackErr);
            // Use local cart items if backend fails
            cart = {
              items: cartItems.map(item => ({
                productId: item.productId,
                qty: item.quantity,
                status: CartItemStatus.PENDING
              }))
            };
          }
        }
      }

      // Sync local cart items with backend cart
      if (cart && cart.items && Array.isArray(cart.items) && cart.items.length > 0) {
        const mappedItems = cart.items.map((item: any) => {
          // Handle populated productId (object) or string ID
          const productDetails = typeof item.productId === 'object' && item.productId !== null
            ? item.productId
            : {};
          const productId = typeof item.productId === 'string'
            ? item.productId
            : (item.productId?._id || item.productId);

          return {
            id: item._id || item.id || productId,
            productId: productId,
            quantity: item.qty || item.quantity || 0,
            name: productDetails.name || 'Unknown Product',
            price: productDetails.price || 0,
            category: productDetails.category || '',
            sku: productDetails.skuOrUPC || productDetails.sku || '',
            brand: productDetails.brand || '',
          };
        });
        setCartItems(mappedItems);
        // Save synced items to storage (non-blocking)
        saveCartToStorage(mappedItems, cartId).catch(err => {
          console.error('[Cart] Error saving to storage:', err);
        });
      }

      // Convert cart items to shopping items - load from backend cart
      if (cart) {
        const shoppingItemsFromCart = await loadShoppingItemsFromCart(cart);
        setShoppingItems(shoppingItemsFromCart);
        console.log('[ShoppingMode] Loaded shopping items from backend cart:', shoppingItemsFromCart.length);
      }
      // Set flag to prevent save effect from running in shopping mode
      isInShoppingModeRef.current = true;
      setShowCartView(false);
      setCurrentScreen('shopping');
    } catch (err: any) {
      console.error('Error starting shopping:', err);
      const errorMessage = err?.message || err?.response?.data?.message || 'Failed to start shopping';
      setError(errorMessage);
      feedback.error(errorMessage);
    }
  };

  const updateItemStatus = useCallback((id: string, status: string) => {
    // Don't set loading state - it blocks UI interactions
    setError(null);

    // Use functional update to get latest state - immediate UI update
    setShoppingItems(prevItems => {
      const item = prevItems.find(i => i.id === id);
      if (!item) {
        console.warn('[ShoppingMode] Item not found:', id);
        return prevItems;
      }

      const updatedItems = prevItems.map(shoppingItem => {
        if (shoppingItem.id === id) {
          // When marking as available, set takenQuantity to the needed quantity
          const takenQuantity = status === 'available' ? shoppingItem.quantity : shoppingItem.takenQuantity;
          return { ...shoppingItem, status, takenQuantity };
        }
        return shoppingItem;
      });

      // Update via API (non-blocking) - fire and forget
      if (currentCartId && item.productId) {
        const cartStatus = mapUIToCartStatus(status);
        const takenQuantity = status === 'available' ? item.quantity : item.takenQuantity;

        // Prepare update payload - only include qty if status is available and quantity > 0
        const updatePayload: any = { status: cartStatus };
        if (status === 'available' && takenQuantity > 0) {
          updatePayload.qty = takenQuantity;
        }

        cartService.updateItem(currentCartId, item.productId, updatePayload).catch((err: any) => {
          const msg = err?.response?.data?.message || err?.message || '';
          setError(msg || 'Failed to update item status');
          if (msg?.toLowerCase().includes('item not found in cart')) {
            loadCartFromStorage();
          }
        });
      }

      return updatedItems;
    });
  }, [currentCartId, loadCartFromStorage]);

  const updateTakenQuantity = useCallback((id: string, delta: number) => {
    // Don't set loading state - it blocks UI interactions
    setError(null);

    // Use functional update to get latest state - immediate UI update
    setShoppingItems(prevItems => {
      const item = prevItems.find(i => i.id === id);
      if (!item) {
        console.warn('[ShoppingMode] Item not found for quantity update:', id);
        return prevItems;
      }

      // No limit to collected quantity in shopping mode; allow increasing beyond "Need", cap at 9999
      const newTaken = Math.max(0, Math.min(9999, (item.takenQuantity || 0) + delta));

      const updatedItems = prevItems.map(shoppingItem => {
        if (shoppingItem.id === id) {
          return { ...shoppingItem, takenQuantity: newTaken };
        }
        return shoppingItem;
      });

      // Update via API if cart exists (non-blocking) - fire and forget
      if (currentCartId && item.productId) {
        cartService.updateItem(currentCartId, item.productId, {
          qty: newTaken,
          status: newTaken > 0 ? CartItemStatus.TAKEN : CartItemStatus.PENDING
        }).catch((err: any) => {
          const msg = err?.response?.data?.message || err?.message || '';
          setError(msg || 'Failed to update quantity');
          if (msg?.toLowerCase().includes('item not found in cart')) {
            loadCartFromStorage();
          }
        });
      }

      return updatedItems;
    });
  }, [currentCartId, loadCartFromStorage]);

  const proceedToCheckout = () => {
    // Check if there are any items marked as 'available' with quantity 0
    const availableItemsWithZeroQuantity = shoppingItems.filter(
      item => item.status === 'available' && (!item.takenQuantity || item.takenQuantity === 0)
    );

    if (availableItemsWithZeroQuantity.length > 0) {
      // Show warning toast notification
      feedback.warning('Please increase the quantity for available items before proceeding to checkout');
      // Don't proceed to checkout
      return;
    }

    // Proceed to checkout if validation passes
    setCurrentScreen('checkout');
  };

  const getTakenItems = () => shoppingItems.filter(item => item.status === 'available' && item.takenQuantity > 0);
  const getNotAvailableItems = () => shoppingItems.filter(item => item.status === 'notAvailable');
  const getForgottenItems = () => shoppingItems.filter(item => item.status === 'unmarked' || (item.status === 'available' && item.takenQuantity === 0));

  const getTotalCartItems = () => {
    const total = cartItems.reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0);
    return Number.isFinite(total) ? total : 0;
  };

  const saveHistory = async () => {
    try {
      setIsLoading(true);
      setError(null);

      if (!user?._id || !store?._id) {
        Alert.alert('Error', 'User or store information is missing');
        setIsLoading(false);
        return;
      }

      // Get items that were taken
      const takenItems = getTakenItems();

      if (takenItems.length === 0) {
        Alert.alert('Info', 'No items were collected to save');
        setIsLoading(false);
        return;
      }

      // Prepare purchase items from shopping items
      const purchaseItems: IPurchaseItem[] = takenItems.map(item => ({
        productId: item.productId,
        snapshot: {
          name: item.name,
          price: item.price,
          sku: item.sku || '',
          upc: (item as any).upc || '',
          images: item.images && Array.isArray(item.images) ? item.images : undefined,
        },
        qty: item.takenQuantity,
        unitPrice: item.price,
        totalPrice: item.price * item.takenQuantity,
      }));

      // Create purchase record
      const purchase = await purchaseService.add({
        ownerId: user._id,
        storeId: store._id,
        items: purchaseItems,
        payment: PaymentType.COD,
        status: PurchaseStatus.FULFILLED,
        notes: `Self-cart purchase - ${new Date().toLocaleString()}`,
        taxRate: 0,
      });

      // Update cart: Remove only taken items, keep forgotten and not available items (all in parallel)
      if (currentCartId) {
        try {
          // Ensure productId is always a string for API calls (backend expects MongoDB ObjectId string)
          const toProductIdString = (p: unknown): string | null => {
            if (p == null) return null;
            if (typeof p === 'string') return p;
            const o = p as { _id?: unknown };
            if (o._id != null) return String(o._id);
            return String(p);
          };

          const forgottenItems = getForgottenItems();
          const notAvailableItems = getNotAvailableItems();

          const cartUpdatePromises: Promise<unknown>[] = [];

          for (const takenItem of takenItems) {
            const productIdStr = toProductIdString(takenItem.productId);
            if (!productIdStr) continue;
            cartUpdatePromises.push(
              cartService.removeItem(currentCartId, productIdStr).catch((removeErr: any) => {
                console.error('[Cart] Error removing taken item:', removeErr);
              })
            );
          }
          for (const forgottenItem of forgottenItems) {
            const productIdStr = toProductIdString(forgottenItem.productId);
            if (!productIdStr) continue;
            // Backend requires qty > 0; use at least 1 so item stays in cart
            const qty = Math.max(1, forgottenItem.quantity || forgottenItem.takenQuantity || 0);
            cartUpdatePromises.push(
              cartService.updateItem(currentCartId, productIdStr, {
                status: CartItemStatus.FORGOTTEN,
                qty
              }).catch((updateErr: any) => {
                console.error('[Cart] Error updating forgotten item:', updateErr);
              })
            );
          }
          for (const notAvailableItem of notAvailableItems) {
            const productIdStr = toProductIdString(notAvailableItem.productId);
            if (!productIdStr) continue;
            // Backend requires qty > 0; use at least 1 so item stays in cart for retry
            const qty = Math.max(1, notAvailableItem.quantity || 0);
            cartUpdatePromises.push(
              cartService.updateItem(currentCartId, productIdStr, {
                status: CartItemStatus.PENDING,
                qty
              }).catch((updateErr: any) => {
                console.error('[Cart] Error updating not available item:', updateErr);
              })
            );
          }

          if (cartUpdatePromises.length > 0) {
            await Promise.all(cartUpdatePromises);
          }

          await cartService.update(currentCartId, {
            metadata: {
              lastSyncedAt: new Date(),
              purchaseId: purchase._id,
            }
          });

          const remainingItems = [...forgottenItems, ...notAvailableItems].map(item => ({
            id: item.id,
            productId: item.productId,
            quantity: item.quantity || 0,
            name: item.name,
            price: item.price,
            category: item.category,
            sku: item.sku || '',
            brand: item.brand || '',
          }));

          setCartItems(remainingItems);
          await saveCartToStorage(remainingItems, currentCartId);
        } catch (updateErr) {
          console.error('[Cart] Error updating cart after purchase:', updateErr);
        }
      }

      // Add taken items to store inventory in one bulk request
      let inventoryUpdateFailed = false;
      try {
        const inventory = await inventoryService.getByStore(store._id);
        const getProductIdFromInv = (p: { productId: unknown }) =>
          typeof p.productId === 'object' && p.productId && typeof (p.productId as { _id?: string })._id === 'string'
            ? (p.productId as { _id: string })._id
            : (p.productId as string);

        const bulkItems: {
          productId: string;
          quantity: number;
          thresholdLow: number;
          mergeQuantity: boolean;
        }[] = [];
        for (const item of takenItems) {
          if (!item.productId || item.takenQuantity == null || item.takenQuantity <= 0) continue;
          const productId = String(item.productId);
          const qty = item.takenQuantity;
          const existingProduct = inventory?.products?.find(
            p => getProductIdFromInv(p) === productId
          );
          bulkItems.push({
            productId,
            quantity: qty,
            thresholdLow: 5,
            mergeQuantity: !!(inventory?._id && existingProduct),
          });
        }
        if (bulkItems.length > 0) {
          await inventoryService.bulkAdd({ storeId: store._id, items: bulkItems });
        }
      } catch (invErr: any) {
        console.error('[Cart] Error adding taken items to inventory:', invErr);
        inventoryUpdateFailed = true;
      }

      Alert.alert(
        'Success',
        inventoryUpdateFailed
          ? 'Purchase saved! Some items could not be added to inventory—you can update inventory manually.'
          : 'Purchase saved successfully!',
        [
          {
            text: 'OK',
            onPress: async () => {
              // Return to create screen but keep cart with forgotten/not available items
              isInShoppingModeRef.current = false;
              setCurrentScreen('create');
              setShoppingItems([]);
              // Don't clear cartItems or currentCartId - they contain forgotten/not available items
              // Reset the last saved cart hash to allow reloading
              lastSavedCartRef.current = '';
              // Reload cart to sync with backend
              await loadCartFromStorage();
            }
          }
        ]);
    } catch (err: any) {
      console.error('Error saving purchase:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to save purchase');
      Alert.alert('Error', err?.response?.data?.message || err?.message || 'Failed to save purchase');
    } finally {
      setIsLoading(false);
    }
  };

  const reorder = async () => {
    // Show confirmation dialog
    Alert.alert(
      'Confirm Reorder',
      'Are you sure you want to reorder?',
      [
        {
          text: 'No',
          style: 'cancel',
        },
        {
          text: 'Yes',
          onPress: async () => {
            try {
              setIsLoading(true);
              // Clear current cart
              if (currentCartId) {
                await cartService.clearItems(currentCartId);
              }
              isInShoppingModeRef.current = false;
              setCurrentScreen('create');
              setCartItems([]);
              setShoppingItems([]);
              updateCurrentCartId(null);
              // Clear cart from storage
              await clearCartFromStorage();
            } catch (err: any) {
              console.error('Error reordering:', err);
              // Still reset UI even if API fails
              isInShoppingModeRef.current = false;
              setCurrentScreen('create');
              setCartItems([]);
              setShoppingItems([]);
              updateCurrentCartId(null);
              // Clear cart from storage even on error
              await clearCartFromStorage();
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const retryLater = async () => {
    // Show confirmation dialog
    Alert.alert(
      'Confirm Retry',
      'Are you sure you want to empty the cart and retry? This will clear all items from your cart.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Yes, Retry',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoading(true);
              setError(null);

              // Mark forgotten items for retry
              const forgottenItems = getForgottenItems();
              const notAvailableItems = getNotAvailableItems();

              if (currentCartId) {
                // Mark forgotten items as FORGOTTEN status (backend requires qty > 0)
                for (const item of forgottenItems) {
                  if (item.productId) {
                    await cartService.updateItem(currentCartId, item.productId, {
                      status: CartItemStatus.FORGOTTEN,
                      qty: Math.max(1, item.quantity || item.takenQuantity || 0)
                    });
                  }
                }

                // Keep not available items in cart with PENDING status (so they can be retried)
                for (const item of notAvailableItems) {
                  if (item.productId) {
                    await cartService.updateItem(currentCartId, item.productId, {
                      status: CartItemStatus.PENDING,
                      qty: Math.max(1, item.quantity || 0)
                    });
                  }
                }

                // Update local cart items to reflect remaining items
                const remainingItems = [...forgottenItems, ...notAvailableItems].map(item => ({
                  id: item.id,
                  productId: item.productId,
                  quantity: item.quantity || 0,
                  name: item.name,
                  price: item.price,
                  category: item.category,
                  sku: item.sku || '',
                  brand: item.brand || '',
                }));

                setCartItems(remainingItems);
                await saveCartToStorage(remainingItems, currentCartId);
              }

              Alert.alert('Success', 'Items marked for retry later!', [
                {
                  text: 'OK',
                  onPress: async () => {
                    // Return to create screen but keep cart with forgotten/not available items
                    isInShoppingModeRef.current = false;
                    setCurrentScreen('create');
                    setShoppingItems([]);
                    // Don't clear cartItems or currentCartId - they contain forgotten/not available items
                    lastSavedCartRef.current = '';
                    // Reload cart to sync with backend
                    await loadCartFromStorage();
                  }
                }
              ]);
            } catch (err: any) {
              console.error('Error marking items for retry:', err);
              setError(err?.response?.data?.message || err?.message || 'Failed to mark items');
              Alert.alert('Info', 'Items marked locally');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ],
    );
  };

  // Handle shopping mode flag - set when in shopping screen
  useEffect(() => {
    if (currentScreen === 'shopping') {
      isInShoppingModeRef.current = true;
    } else {
      isInShoppingModeRef.current = false;
    }
  }, [currentScreen]);

  // Memoize shopping mode calculations
  const shoppingModeStats = useMemo(() => {
    if (currentScreen !== 'shopping') {
      return { totalItems: 0, checkedItems: 0, progress: 0 };
    }
    const total = shoppingItems.reduce((sum, item) => sum + (item.takenQuantity || 0), 0);
    const checked = shoppingItems.filter(item => item.status !== 'unmarked').length;
    const prog = shoppingItems.length > 0 ? (checked / shoppingItems.length) * 100 : 0;
    return { totalItems: total, checkedItems: checked, progress: prog };
  }, [shoppingItems, currentScreen]);

  // Calculate cart view totals
  const cartViewTotalItems = getTotalCartItems();
  const cartViewTotalProducts = cartItems.length;

  // Get categories in order for display (All first, then alphabetically)
  const sortedCartCategories = useMemo(() => {
    const categories = Array.from(
      new Set(cartItems.map(item => item.category || 'Uncategorized').filter(Boolean))
    ).sort();
    return ['All', ...categories];
  }, [cartItems]);

  const selfCartCategoryOptions = useMemo(() => {
    const countKeys = Object.keys(categoryCountsFromServer).filter(Boolean);
    const merged = new Set<string>(countKeys);
    productCategories.forEach((name) => {
      if (!name) return;
      const resolved = resolveCategoryForProductQuery(name, countKeys, productCategories, categories);
      merged.add(resolved);
    });
    categories.forEach((c) => {
      if (!c) return;
      const resolved = resolveCategoryForProductQuery(c, countKeys, productCategories, categories);
      merged.add(resolved);
    });
    return ['All', ...Array.from(merged).sort((a, b) => a.localeCompare(b))];
  }, [categories, productCategories, categoryCountsFromServer]);

  useEffect(() => {
    if (selectedProductCategory === 'All') return;
    const hasCatalogSource =
      productCategories.length > 0 || Object.keys(categoryCountsFromServer).length > 0;
    if (!hasCatalogSource) return;
    if (!selfCartCategoryOptions.includes(selectedProductCategory)) {
      setSelectedProductCategory('All');
      setCategoryFilterProducts(null);
    }
  }, [selfCartCategoryOptions, selectedProductCategory, productCategories.length, categoryCountsFromServer]);

  // Refresh category list and load more catalog batches when filter opens (fills options + All view).
  useEffect(() => {
    if (!cartFilterVisible || !store?._id) return;
    fetchCatalogCategories();
    if (
      selectedProductCategory === 'All' &&
      searchResults === null &&
      !hasReachedEndRef.current &&
      !isFetchingProductsRef.current &&
      !isLoadingMoreRef.current
    ) {
      handleLoadMore();
    }
  }, [cartFilterVisible, store?._id, fetchCatalogCategories, handleLoadMore, selectedProductCategory, searchResults]);

  // Reset selected category if it no longer exists in cart items
  useEffect(() => {
    if (selectedCartCategory !== 'All' && !sortedCartCategories.includes(selectedCartCategory)) {
      setSelectedCartCategory('All');
    }
  }, [sortedCartCategories, selectedCartCategory]);

  // Group cart items by category and sort alphabetically within each category
  const groupedCartItems = useMemo(() => {
    if (cartItems.length === 0) return {};

    // Group items by category
    const grouped: { [key: string]: any[] } = {};
    cartItems.forEach(item => {
      const category = item.category || 'Uncategorized';
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(item);
    });

    // Sort items alphabetically within each category (by formatted product name)
    Object.keys(grouped).forEach(category => {
      grouped[category].sort((a, b) => {
        const nameA = formatProductName(a).toLowerCase();
        const nameB = formatProductName(b).toLowerCase();
        return nameA.localeCompare(nameB);
      });
    });

    return grouped;
  }, [cartItems]);

  // Filter cart items based on selected category
  const filteredCartItems = useMemo(() => {
    if (selectedCartCategory === 'All') {
      // Return all items sorted alphabetically across all categories
      return cartItems.slice().sort((a, b) => {
        const nameA = formatProductName(a).toLowerCase();
        const nameB = formatProductName(b).toLowerCase();
        return nameA.localeCompare(nameB);
      });
    }
    return groupedCartItems[selectedCartCategory] || [];
  }, [cartItems, selectedCartCategory, groupedCartItems]);

  const cartViewLineItems = useMemo(
    () =>
      filteredCartItems.map((item) => ({
        id: String(item.productId || item.id),
        title: formatProductName(item),
        category: (item.category || 'Uncategorized').replace(/_/g, ' '),
        quantity: item.quantity,
        price:
          typeof item.price === 'number'
            ? item.price
            : parseFloat(String(item.price ?? 0)) || undefined,
        imageUri: item.images?.[0] ?? null,
      })),
    [filteredCartItems],
  );

  const cartViewTotalAmount = useMemo(
    () =>
      cartViewLineItems.reduce(
        (sum, line) => sum + (line.price != null ? line.price * line.quantity : 0),
        0,
      ),
    [cartViewLineItems],
  );

  const selfCartRows: SelfCartProductRow[] = useMemo(
    () =>
      availableProducts.map((item) => {
        const id = String(item.productId || item.id);
        const inCart = cartItemIds.has(item.productId) || cartItemIds.has(item.id);
        const cartLine = cartItems.find(
          (c) => String(c.productId || c.id) === id,
        );
        const isOutOfStock = item.status === 'out_of_stock' || item.stock === 0;
        const isLowStock = Boolean(item.stock && item.stock > 0 && item.stock <= 10);
        return {
          id,
          title: formatProductName(item),
          category: item.category?.replace(/_/g, ' '),
          sizeOrVariant: item.sizeOrVariant,
          sku: item.sku,
          imageUri: item.images?.[0] ?? null,
          quantity: cartLine?.quantity ?? 0,
          inCart,
          stockLabel: isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock',
          outOfStock: isOutOfStock,
          lowStock: isLowStock,
        };
      }),
    [availableProducts, cartItemIds, cartItems],
  );

  const shoppingModeViewItems: ShoppingModeItem[] = useMemo(
    () =>
      shoppingItems.map((item) => ({
        id: String(item.id),
        title: formatProductName(item),
        category: (item.category || 'Uncategorized').replace(/_/g, ' '),
        needUnits: item.quantity,
        status:
          item.status === 'available'
            ? 'available'
            : item.status === 'notAvailable'
              ? 'notAvailable'
              : 'unset',
        takenQuantity: item.takenQuantity || 0,
        price:
          typeof item.price === 'number'
            ? item.price
            : parseFloat(String(item.price ?? 0)) || undefined,
        imageUri: item.images?.[0] ?? null,
      })),
    [shoppingItems],
  );

  const checkoutForgottenLines: CheckoutSummaryLine[] = useMemo(
    () =>
      getForgottenItems().map((item) => ({
        id: String(item.id),
        title: formatProductName(item),
        category: (item.category || 'Uncategorized').replace(/_/g, ' '),
        unitsLabel: item.sizeOrVariant,
        imageUri: item.images?.[0] ?? null,
      })),
    [shoppingItems],
  );

  const checkoutAvailableLines: CheckoutSummaryLine[] = useMemo(
    () =>
      shoppingItems
        .filter((item) => item.status === 'available' && (item.takenQuantity || 0) > 0)
        .map((item) => ({
          id: String(item.id),
          title: formatProductName(item),
          category: (item.category || 'Uncategorized').replace(/_/g, ' '),
          unitsLabel:
            item.quantity != null
              ? `${item.takenQuantity ?? 0} of ${item.quantity} collected`
              : item.sizeOrVariant,
          imageUri: item.images?.[0] ?? null,
        })),
    [shoppingItems],
  );

  const checkoutNotAvailableLines: CheckoutSummaryLine[] = useMemo(
    () =>
      shoppingItems
        .filter((item) => item.status === 'notAvailable')
        .map((item) => ({
          id: String(item.id),
          title: formatProductName(item),
          category: (item.category || 'Uncategorized').replace(/_/g, ' '),
          unitsLabel: item.sizeOrVariant,
          imageUri: item.images?.[0] ?? null,
        })),
    [shoppingItems],
  );

  const productCountLabel =
    totalProductsCount !== null
      ? `${totalProductsCount} products`
      : allProducts.length > 0
        ? `${allProducts.length}+ products`
        : 'Loading products...';

  return (
    <>
      {showCartView ? (
        cartItems.length > 0 ? (
          <ShoppingCartView
            onBack={() => setShowCartView(false)}
            onStartShopping={startShopping}
            totalProducts={cartViewTotalProducts}
            totalItems={cartViewTotalItems}
            totalAmount={cartViewTotalAmount > 0 ? cartViewTotalAmount : undefined}
            categories={sortedCartCategories}
            selectedCategory={selectedCartCategory}
            onSelectCategory={setSelectedCartCategory}
            items={cartViewLineItems}
            onUpdateQuantity={(id, delta) => updateCartQuantity(id, delta)}
            onRemoveItem={(id) => removeFromCart(id)}
            onPressNotifications={handlePressNotifications}
            notificationCount={unreadNotificationCount}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => fetchAllProducts(true)}
                colors={['#083b30']}
                tintColor="#083b30"
              />
            }
          />
        ) : (
          <View style={styles.cartContainer}>
            <StatusBar barStyle="light-content" backgroundColor="#083b30" />
            <View style={styles.emptyCartContainer}>
              <Text style={styles.emptyCartTitle}>Your cart is empty</Text>
              <TouchableOpacity style={styles.emptyCartBtn} onPress={() => setShowCartView(false)}>
                <Text style={styles.emptyCartBtnText}>Browse Catalog</Text>
              </TouchableOpacity>
            </View>
          </View>
        )
      ) : (
        <>
          {currentScreen === 'create' && (
            // While auth/session is resolving, avoid flashing the login empty state
            (!user && (authLoading || isLoggedIn !== false)) ? (
              <View style={styles.container}>
                <StatusBar barStyle="light-content" backgroundColor="#083b30" />
                <View style={[styles.emptyState, { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
                  <ActivityIndicator size="large" color="#083b30" />
                  <Text style={[styles.emptyStateSubtitle, { marginTop: 16, color: '#6B7280', fontSize: 14 }]}>
                    Loading your cart
                  </Text>
                </View>
              </View>
            ) : (!user || !store) ? (
              <View style={styles.container}>
                <StatusBar barStyle="light-content" backgroundColor="#166534" />
                <View style={styles.header}>
                  {/* Decorative Pattern Circles */}
                  <View style={styles.headerPattern}>
                    <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
                    <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
                    <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
                  </View>
                  <View style={styles.headerContent}>
                    <View style={styles.headerLeft}>
                      <Text style={styles.headerTitle}>Self Cart</Text>
                      <Text style={styles.headerSubtitle}>{!user ? 'Authentication required' : 'Store setup required'}</Text>
                    </View>
                  </View>
                </View>
                <ScrollView
                  style={{ flex: 1 }}
                  contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24, paddingVertical: isShortScreen ? 16 : 24 }}
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  {/* Decorative Background Circles */}
                  <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <View style={{
                      position: 'absolute',
                      width: 200,
                      height: 200,
                      borderRadius: 100,
                      backgroundColor: 'rgba(22, 101, 52, 0.05)',
                      top: -50,
                      right: -50,
                    }} />
                    <View style={{
                      position: 'absolute',
                      width: 150,
                      height: 150,
                      borderRadius: 75,
                      backgroundColor: 'rgba(22, 101, 52, 0.03)',
                      bottom: -30,
                      left: -30,
                    }} />
                  </View>

                  {/* Icon Container with Gradient */}
                  {(() => {
                    const iconContainerSize = isSmallScreen || isShortScreen ? 100 : 120;
                    const iconInnerSize = isSmallScreen || isShortScreen ? 84 : 100;
                    const iconSize = isSmallScreen || isShortScreen ? 40 : 48;
                    return (
                      <View style={{
                        width: iconContainerSize,
                        height: iconContainerSize,
                        borderRadius: iconContainerSize / 2,
                        marginBottom: isShortScreen ? 16 : 24,
                        justifyContent: 'center',
                        alignItems: 'center',
                        shadowColor: '#166534',
                        shadowOffset: { width: 0, height: 8 },
                        shadowOpacity: 0.25,
                        shadowRadius: 16,
                        elevation: 10,
                      }}>
                        <LinearGradient
                          colors={['#15803d', '#166534', '#14532d']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={{
                            width: '100%',
                            height: '100%',
                            borderRadius: iconContainerSize / 2,
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        >
                          <View style={{
                            width: iconInnerSize,
                            height: iconInnerSize,
                            borderRadius: iconInnerSize / 2,
                            backgroundColor: 'rgba(255, 255, 255, 0.15)',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderWidth: 2,
                            borderColor: 'rgba(255, 255, 255, 0.3)',
                          }}>
                            {!user ? (
                              <AlertCircle color="#FFFFFF" size={iconSize} strokeWidth={2.5} />
                            ) : (
                              <Store color="#FFFFFF" size={iconSize} strokeWidth={2.5} />
                            )}
                          </View>
                        </LinearGradient>
                      </View>
                    );
                  })()}

                  {/* Title */}
                  <Text style={storeNotFoundTitleStyle(isSmallScreen, isShortScreen)}>
                    {!user ? 'Please Log In' : 'Store Not Found'}
                  </Text>

                  {/* Subtitle */}
                  <Text style={storeNotFoundSubtitleStyle(isSmallScreen, isShortScreen)}>
                    {!user
                      ? 'You need to be logged in to use the cart feature and manage your products.'
                      : 'Set up your store to start using the cart feature, manage inventory, and grow your business.'}
                  </Text>

                  {/* Action Button */}
                  {user && !store && (
                    <TouchableOpacity
                      style={{
                        width: '100%',
                        maxWidth: 300,
                        marginTop: 4,
                      }}
                      onPress={() => (navigation as any).navigate('store-setup')}
                      activeOpacity={0.9}
                    >
                      <LinearGradient
                        colors={['#15803d', '#166534', '#14532d']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingVertical: isSmallScreen || isShortScreen ? 13 : 15,
                          paddingHorizontal: 24,
                          borderRadius: 16,
                          gap: 10,
                          shadowColor: '#166534',
                          shadowOffset: { width: 0, height: 6 },
                          shadowOpacity: 0.35,
                          shadowRadius: 12,
                          elevation: 8,
                        }}
                      >
                        <Store color="#FFFFFF" size={18} strokeWidth={2.5} />
                        <Text style={storeNotFoundCtaLabelStyle(isSmallScreen, isShortScreen)}>
                          Set Up Store
                        </Text>
                        <ArrowRight color="#FFFFFF" size={16} strokeWidth={2.5} />
                      </LinearGradient>
                    </TouchableOpacity>
                  )}
                </ScrollView>
              </View>
            ) : user && store && !store.verified ? (
              <View style={styles.container}>
                <StatusBar barStyle="light-content" backgroundColor="#166534" />
                <View style={[styles.header, pendingApprovalHeaderStyle]}>
                  <View style={styles.headerPattern}>
                    <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
                    <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
                    <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
                  </View>
                  <View style={styles.headerContent}>
                    <View style={styles.headerLeft}>
                      <Text style={styles.headerTitle}>Self Cart</Text>
                      <Text style={styles.headerSubtitle}>Pending approval</Text>
                    </View>
                    <View style={styles.headerRight} />
                  </View>
                </View>
                <ScrollView
                  style={{ flex: 1 }}
                  contentContainerStyle={pendingApprovalScrollContent}
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <View style={{ position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(22, 101, 52, 0.05)', top: -50, right: -50 }} />
                    <View style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(22, 101, 52, 0.03)', bottom: -30, left: -30 }} />
                  </View>

                  {(() => {
                    const iconContainerSize = isSmallScreen || isShortScreen ? 100 : 120;
                    const iconInnerSize = isSmallScreen || isShortScreen ? 84 : 100;
                    const iconSize = isSmallScreen || isShortScreen ? 40 : 48;
                    return (
                      <View style={{ width: iconContainerSize, height: iconContainerSize, borderRadius: iconContainerSize / 2, marginBottom: isShortScreen ? 16 : 24, justifyContent: 'center', alignItems: 'center', shadowColor: '#166534', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16, elevation: 10 }}>
                        <LinearGradient colors={['#15803d', '#166534', '#14532d']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: '100%', height: '100%', borderRadius: iconContainerSize / 2, justifyContent: 'center', alignItems: 'center' }}>
                          <View style={{ width: iconInnerSize, height: iconInnerSize, borderRadius: iconInnerSize / 2, backgroundColor: 'rgba(255, 255, 255, 0.15)', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'rgba(255, 255, 255, 0.3)' }}>
                            <Clock color="#FFFFFF" size={iconSize} strokeWidth={2.5} />
                          </View>
                        </LinearGradient>
                      </View>
                    );
                  })()}

                  <Text style={storeNotFoundTitleStyle(isSmallScreen, isShortScreen)}>
                    Pending Approval
                  </Text>

                  <Text style={storeNotFoundSubtitleStyle(isSmallScreen, isShortScreen)}>
                    Under review. We'll notify you when it's approved.
                  </Text>

                  <TouchableOpacity
                    style={{ width: '100%', maxWidth: 300, marginTop: 4 }}
                    onPress={() => (navigation as any).navigate('store-setup')}
                    activeOpacity={0.9}
                  >
                    <LinearGradient
                      colors={['#15803d', '#166534', '#14532d']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: isSmallScreen || isShortScreen ? 13 : 15, paddingHorizontal: 24, borderRadius: 16, gap: 10, shadowColor: '#166534', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 8 }}
                    >
                      <Clock color="#FFFFFF" size={18} strokeWidth={2.5} />
                      <Text style={storeNotFoundCtaLabelStyle(isSmallScreen, isShortScreen)}>
                        View Store Status
                      </Text>
                      <ArrowRight color="#FFFFFF" size={16} strokeWidth={2.5} />
                    </LinearGradient>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            ) : (
              <>
                <SelfCartView
                  onBack={() => {
                    if ((navigation as any).canGoBack?.()) {
                      (navigation as any).goBack();
                    }
                  }}
                  productCountLabel={productCountLabel}
                  searchValue={searchInputValue}
                  onSearchChange={handleSearchChange}
                  onClearSearch={handleClearSearch}
                  onBarcodePress={() => setShowUpcScanner(true)}
                  onFilterPress={() => {
                    fetchCatalogCategories();
                    setCartFilterVisible(true);
                  }}
                  filterActive={selectedProductCategory !== 'All'}
                  viewMode={viewMode === 'grid' ? 'grid' : 'list'}
                  onViewModeChange={(mode) => setViewMode(mode === 'grid' ? 'grid' : 'list')}
                  products={selfCartRows}
                  cartBadgeCount={getTotalCartItems()}
                  onOpenCart={() => setShowCartView(true)}
                  onAddToCart={(id) => {
                    const item = availableProducts.find((p) => String(p.productId || p.id) === id);
                    if (item) addToCart(item);
                  }}
                  onUpdateQuantity={(id, delta) => updateCartQuantity(id, delta)}
                  refreshing={isRefreshing}
                  onRefresh={handleCatalogRefresh}
                  onEndReached={searchResults === null ? handleLoadMore : undefined}
                  onScroll={handleListScroll}
                  listEmpty={
                    showCatalogSkeleton ? (
                      <View style={{ paddingHorizontal: 22, paddingTop: 8 }}>
                        <InventoryListSkeleton variant={viewMode === 'grid' ? 'grid' : 'list'} />
                      </View>
                    ) : isLoadingCategoryFilter ? (
                      <View style={{ padding: 32, alignItems: 'center' }}>
                        <ActivityIndicator size="small" color="#083b30" />
                      </View>
                    ) : availableProducts.length === 0 ? (
                      <View style={{ padding: 24, alignItems: 'center' }}>
                        <Text style={{ fontFamily: 'Parkinsans_500Medium', color: '#2a2929' }}>No products found</Text>
                      </View>
                    ) : null
                  }
                  listFooter={
                    searchResults === null && selectedProductCategory === 'All' && isLoadingMoreProducts ? (
                      <View style={{ padding: 20, alignItems: 'center' }}>
                        <ActivityIndicator size="small" color="#083b30" />
                      </View>
                    ) : null
                  }
                />
                <FilterProductsModal
                  visible={cartFilterVisible}
                  onRequestClose={() => setCartFilterVisible(false)}
                  categoryOptions={selfCartCategoryOptions}
                  statusOptions={['All']}
                  appliedCategory={selectedProductCategory}
                  appliedStatus="All"
                  showStatusSection={false}
                  onApply={({ category }) => {
                    handleApplyCatalogCategoryFilter(category);
                  }}
                />
                <UPCScannerModal
                  visible={showUpcScanner}
                  onClose={() => setShowUpcScanner(false)}
                  title="Scan Barcode"
                  subtitle="Scan UPC to find products in your cart"
                  processingHint="Finding product in your cart…"
                  onScanned={(upc) => {
                    setSearchInputValue(upc);
                    setSearchQuery(upc);
                  }}
                />
              </>
            )
          )}
          {currentScreen === 'shopping' && (
            <ShoppingModeView
              onBack={() => {
                isInShoppingModeRef.current = false;
                setCurrentScreen('create');
                setShowCartView(true);
              }}
              onProceedToCheckout={proceedToCheckout}
              checkedItems={shoppingModeStats.checkedItems}
              totalLineItems={shoppingItems.length}
              collectedItems={shoppingModeStats.totalItems}
              progressPercent={shoppingModeStats.progress}
              items={shoppingModeViewItems}
              onSetAvailable={(id) => updateItemStatus(id, 'available')}
              onSetNotAvailable={(id) => updateItemStatus(id, 'notAvailable')}
              onUpdateTakenQuantity={(id, delta) => updateTakenQuantity(id, delta)}
              onPressNotifications={handlePressNotifications}
              notificationCount={unreadNotificationCount}
            />
          )}
          {currentScreen === 'checkout' && (
            <CheckoutSummaryView
              onBack={() => setCurrentScreen('shopping')}
              availableCount={getTakenItems().length}
              notAvailableCount={getNotAvailableItems().length}
              forgottenCount={getForgottenItems().length}
              availableItems={checkoutAvailableLines}
              notAvailableItems={checkoutNotAvailableLines}
              forgottenItems={checkoutForgottenLines}
              onReorder={reorder}
              onSaveHistory={saveHistory}
              isSaving={isLoading}
              onPressNotifications={handlePressNotifications}
              notificationCount={unreadNotificationCount}
            />
          )}
        </>
      )}
    </>
  );
};

const CartShell = () => (
  <View style={styles.container}>
    <StatusBar barStyle="light-content" backgroundColor="#166534" />
    <View style={styles.header}>
      <View style={styles.headerPattern}>
        <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
        <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
        <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
      </View>
      <View style={styles.headerContent}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Self Cart</Text>
          <Text style={styles.headerSubtitle}>Loading…</Text>
        </View>
      </View>
    </View>
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }} />
  </View>
);

function CartScreenWithFastShell() {
  const [showFull, setShowFull] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShowFull(true));
    return () => cancelAnimationFrame(id);
  }, []);
  if (!showFull) return <CartShell />;
  return <SelfCartSystem />;
}

export default CartScreenWithFastShell;