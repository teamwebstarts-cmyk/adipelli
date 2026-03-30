import React, { useState, useRef, useCallback, useEffect, useMemo, memo } from 'react';
import { View, Text, TextInput, TouchableOpacity, Pressable, ScrollView, FlatList, StyleSheet, StatusBar, Platform, ActivityIndicator, Alert, Modal, RefreshControl, AppState, AppStateStatus, Dimensions, Image } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Plus, Minus, ShoppingCart, Check, X, AlertCircle, ArrowLeft, Search, Package, Clock, Grid3x3, List, ChevronRight, TrendingUp, Filter, Store, ArrowRight, Info, ScanBarcode } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {styles} from "./styles"
import { LinearGradient } from 'expo-linear-gradient';
import { cartService, inventoryService, purchaseService, productService, storeProductConfigService } from '../../services';
import { ICart, ICartItem, CartItemStatus } from '@adipeli/shared-types/src/cart';
import { InventoryStatus } from '@adipeli/shared-types/src/inventory'; // Import Inventory types
import { IPurchaseItem, PaymentType, PurchaseStatus } from '@adipeli/shared-types/src/purchase';
import { useAuth } from '../../hooks/useAuth';
import { useCartQuery } from '../../hooks/useCartQuery';
import { prefetchCache } from '../../utils/prefetchCache';
import { useFeedback } from '../../components/FeedbackSystem';
import { Skeleton } from '../../components/SkeletonLoader';
import { cartEvents } from '../../utils/cartEvents';
import { UPCScannerModal } from '../../components/UPCScannerModal';
import { useSession } from '../../contexts/SessionContext';
import { UserRole } from '@adipeli/shared-types/src/user';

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

// Memoized Product Card Components for Performance
const ProductCardGrid = memo(({ item, isInCart, onAddToCart }: { item: any; isInCart: boolean; onAddToCart: (item: any) => void }) => {
  const isOutOfStock = item.status === 'out_of_stock' || item.stock === 0;
  const isLowStock = item.stock && item.stock > 0 && item.stock <= 10;
  const priceNumber = typeof item.price === 'number' ? item.price : parseFloat(String(item.price ?? 0));
  const priceText = Number.isFinite(priceNumber) && priceNumber > 0 ? priceNumber.toFixed(2) : '';
  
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
        {priceText ? <Text style={styles.productPriceGrid}>${priceText}</Text> : null}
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
        if (!Number.isFinite(pn) || pn <= 0) return null;
        return <Text style={styles.productPriceList}>${pn.toFixed(2)}</Text>;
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
  const [categories, setCategories] = useState<string[]>([]); // Available categories
  const [searchInputValue, setSearchInputValue] = useState(''); // Immediate value for TextInput
  const [searchQuery, setSearchQuery] = useState(''); // Debounced value for filtering
  const searchDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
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
  const [showUpcScanner, setShowUpcScanner] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const INITIAL_FETCH_LIMIT = 200; // Initial load for catalog
  const ITEMS_INCREMENT = 150; // Load 150 more per batch on scroll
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
    Promise.all(
      idsToFetch.map((pid) =>
        storeProductConfigService
          .get(store._id, pid)
          .then((doc) => ({ pid, doc }))
          .catch(() => ({ pid, doc: null }))
      )
    )
      .then((results) => {
        if (cancelled) return;
        const priceById: Record<string, number> = {};
        results.forEach(({ pid, doc }) => {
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
    Promise.all(
      idsToFetch.map((pid) =>
        storeProductConfigService
          .get(store._id, pid)
          .then((doc) => ({ pid, doc }))
          .catch(() => ({ pid, doc: null }))
      )
    )
      .then((results) => {
        if (cancelled) return;
        const priceById: Record<string, number> = {};
        results.forEach(({ pid, doc }) => {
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

      // Map products to cart product format
      const mappedProducts = products.map((product: any, index: number) => {
        // Handle both Mongoose documents and plain objects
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
          productId: productId,
          name: product.name || 'Unknown Product',
          category: product.category || 'Uncategorized',
          price: product.price || 0,
          sku: product.skuOrUPC || product.sku || product.upc || '',
          upc: product.upc || '',
          skuOrUPC: product.skuOrUPC || product.sku || product.upc || '',
          brand: product.brand || '',
          sizeOrVariant: product.sizeOrVariant || '',
          images: product.images || [],
          quantity: 0, // Not from inventory, so no quantity
          status: 'in_stock', // Default status
          thresholdLow: 0,
        };
      });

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
          return [...prev, ...newProducts];
        });
      } else {
        // Replace all products only if refreshing or initial load
        if (isRefresh || !hasInitialLoadRef.current) {
          hasReachedEndRef.current = false;
          setHasReachedEnd(false);
          if (!hasInitialLoadRef.current) {
            hasInitialLoadRef.current = true;
          }
          
          setAllProducts(mappedProducts);
          // Update ref with initial fetched count from API
          loadedProductsCountRef.current = mappedProducts.length;
          
          // Extract unique categories only on initial load
          const uniqueCategories = Array.from(new Set(
            mappedProducts.map(p => p.category).filter(Boolean)
          )).sort();
          setCategories(uniqueCategories);
        }
        // If not refresh and already loaded, don't reset products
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
  }, [allProducts.length, canViewStoreProductConfigs]);

  // Memoize cart item IDs set for O(1) lookup instead of O(n) .some() calls
  const cartItemIds = useMemo(() => {
    return new Set(cartItems.map(item => item.productId || item.id));
  }, [cartItems]);

  // Use searchResults when user has searched (backend), else filter allProducts (client-side with brand)
  const availableProducts = useMemo(() => {
    // Show the full catalog when search input is empty or too short.
    // (Backend search runs only when `q.length >= 2`, so shorter queries should not hide products.)
    const searchText = searchQuery.trim();
    const useBackendResults = searchText.length >= 2 && searchResults !== null;
    const source = useBackendResults ? searchResults : allProducts;
    if (source.length === 0) return [];

    const q = searchText.length >= 2 ? searchText.toLowerCase() : '';
    const filtered = source.filter((item: any) => {
      // When searchResults from backend: already filtered by search, only apply category/status
      if (useBackendResults) {
        const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
        const matchesStatus = selectedStatus === 'All' ||
          (selectedStatus === 'In Stock' && item.status === 'in_stock') ||
          (selectedStatus === 'Low Stock' && item.status === 'low_stock') ||
          (selectedStatus === 'Out of Stock' && item.status === 'out_of_stock');
        return matchesCategory && matchesStatus;
      }
      // Client-side filter: search in name, brand, sku, upc, category (brand + name combined)
      const matchesSearch =
        q === '' ||
        (item.name && item.name.toLowerCase().includes(q)) ||
        (item.brand && item.brand.toLowerCase().includes(q)) ||
        ((item.brand || '') + ' ' + (item.name || '')).toLowerCase().includes(q) ||
        (item.sku && item.sku.toLowerCase().includes(q)) ||
        (item.upc && item.upc.toLowerCase().includes(q)) ||
        (item.skuOrUPC && item.skuOrUPC.toLowerCase().includes(q)) ||
        (item.category && item.category.toLowerCase().includes(q));
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesStatus = selectedStatus === 'All' ||
        (selectedStatus === 'In Stock' && item.status === 'in_stock') ||
        (selectedStatus === 'Low Stock' && item.status === 'low_stock') ||
        (selectedStatus === 'Out of Stock' && item.status === 'out_of_stock');
      return matchesSearch && matchesCategory && matchesStatus;
    });
    return filtered;
  }, [allProducts, searchResults, selectedCategory, selectedStatus, searchQuery]);
  
  // Fetch products on mount - use prefetch cache for instant display (like Inventory), then refresh in background
  React.useEffect(() => {
    if (!authLoading && user?._id && store?._id) {
      const cached = prefetchCache.getCartProducts(store._id, user._id);
      const hasCache = Boolean(cached?.products?.length);

      if (cached && cached.products && cached.products.length > 0) {
        // Show cached data instantly - no loading spinner (same as Inventory)
        setAllProducts(cached.products);
        setTotalProductsCount(cached.totalCount);
        setCategories(Array.from(new Set(cached.products.map((p: any) => p.category).filter(Boolean))).sort());
        loadedProductsCountRef.current = cached.products.length;
        setIsLoading(false);
      }

      const shouldLoad = !hasInitialLoadRef.current && !isFetchingProductsRef.current;
      if (shouldLoad) {
        isFetchingProductsRef.current = false;
        isFetchingCountRef.current = false;
        fetchProductsCount(); // Always run in background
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
      if (hasSearch) {
        const matchesSearch = 
          item.name.toLowerCase().includes(lowerSearchQuery) ||
          (item.sku && item.sku.toLowerCase().includes(lowerSearchQuery)) ||
          ((item as any).upc && (item as any).upc.toLowerCase().includes(lowerSearchQuery)) ||
          ((item as any).skuOrUPC && (item as any).skuOrUPC.toLowerCase().includes(lowerSearchQuery)) ||
          (item.category && item.category.toLowerCase().includes(lowerSearchQuery));
        if (!matchesSearch) return false;
      }
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (selectedStatus !== 'All') {
        const statusMatch = 
          (selectedStatus === 'In Stock' && item.status === 'in_stock') ||
          (selectedStatus === 'Low Stock' && item.status === 'low_stock') ||
          (selectedStatus === 'Out of Stock' && item.status === 'out_of_stock');
        if (!statusMatch) return false;
      }
      return true;
    }).length;
  }, [allProducts, searchQuery, selectedCategory, selectedStatus]);

  // FlatList onEndReached: load more products when user scrolls near bottom (skip when search is active)
  // Use only refs for guards - state (isLoadingMoreProducts) causes stale closure, blocking taps after load completes
  const handleLoadMore = useCallback(() => {
    if (searchResults !== null) return;
    const hasMoreProducts = !hasReachedEndRef.current;
    const blocked = isLoadingMoreRef.current || isFetchingProductsRef.current;
    const shouldLoadMore = !blocked && hasMoreProducts;
    if (shouldLoadMore) {
      isLoadingMoreRef.current = true;
      fetchAllProducts(false, true);
    }
  }, [searchResults, fetchAllProducts]);

  // Force load more when we've reached "end" but count says there are more (handles count/find inconsistency)
  const handleLoadRemaining = useCallback(() => {
    if (searchResults !== null) return;
    if (isLoadingMoreRef.current || isFetchingProductsRef.current) return;
    hasReachedEndRef.current = false;
    setHasReachedEnd(false);
    isLoadingMoreRef.current = true;
    fetchAllProducts(false, true);
  }, [searchResults, fetchAllProducts]);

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
          })          .catch((err: any) => {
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
            cart = { items: cartItems.map(item => ({
              productId: item.productId,
              qty: item.quantity,
              status: CartItemStatus.PENDING
            })) };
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

      // Add taken items to store inventory (all in parallel)
      let inventoryUpdateFailed = false;
      try {
        const inventory = await inventoryService.getByStore(store._id);
        const getProductIdFromInv = (p: { productId: unknown }) =>
          typeof p.productId === 'object' && p.productId && typeof (p.productId as { _id?: string })._id === 'string'
            ? (p.productId as { _id: string })._id
            : (p.productId as string);

        const inventoryPromises: Promise<unknown>[] = [];
        for (const item of takenItems) {
          if (!item.productId || item.takenQuantity == null || item.takenQuantity <= 0) continue;
          const productId = String(item.productId);
          const qty = item.takenQuantity;
          const existingProduct = inventory?.products?.find(
            p => getProductIdFromInv(p) === productId
          );
          if (inventory?._id && existingProduct) {
            inventoryPromises.push(inventoryService.updateQuantity(inventory._id, productId, qty, 'add'));
          } else {
            inventoryPromises.push(inventoryService.add({
              storeId: store._id,
              productId,
              quantity: qty,
              thresholdLow: 5,
            }));
          }
        }
        if (inventoryPromises.length > 0) {
          const results = await Promise.allSettled(inventoryPromises);
          if (results.some(r => r.status === 'rejected')) {
            inventoryUpdateFailed = true;
          }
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

  return (
    <>
      {showCartView ? (
        <View style={styles.cartContainer}>
          <StatusBar barStyle="light-content" backgroundColor="#166534" />
          
          {/* Header - Matching Dashboard/Inventory style */}
          <View style={styles.header}>
            {/* Decorative Pattern Circles */}
            <View style={styles.headerPattern}>
              <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
              <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
              <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
            </View>
            <View style={styles.headerContent}>
              <View style={[styles.headerLeft, { flexDirection: 'row', alignItems: 'center' }]}>
                <TouchableOpacity 
                  style={styles.headerBackButton}
                  onPress={() => setShowCartView(false)}
                  activeOpacity={0.7}
                >
                  <ArrowLeft color="#FFFFFF" size={isSmallScreen ? 18 : 20} strokeWidth={2.5} />
                </TouchableOpacity>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.headerTitle}>Shopping Cart</Text>
                  <Text style={styles.headerSubtitle}>
                    {cartViewTotalProducts} product{cartViewTotalProducts !== 1 ? 's' : ''} • {cartViewTotalItems} item{cartViewTotalItems !== 1 ? 's' : ''}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Error Banner */}
          {error && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>⚠️ {error}</Text>
              <TouchableOpacity onPress={() => setError(null)}>
                <Text style={styles.retryText}>Dismiss</Text>
              </TouchableOpacity>
            </View>
          )}

          {cartItems.length > 0 ? (
            <>
              {/* Cart Summary Cards - Enhanced */}
              <View style={styles.cartSummaryContainer}>
                <View style={styles.cartSummaryCard}>
                  <View style={[styles.cartSummaryIcon, { backgroundColor: '#dcfce7' }]}>
                    <Package color="#15803d" size={isSmallScreen ? 18 : 20} strokeWidth={2.5} />
                  </View>
                  <Text style={styles.cartSummaryNumber}>{cartViewTotalItems}</Text>
                  <Text style={styles.cartSummaryLabel}>Total Items</Text>
                </View>
                
                <View style={styles.cartSummaryCard}>
                  <View style={[styles.cartSummaryIcon, { backgroundColor: '#D1FAE5' }]}>
                    <Grid3x3 color="#10B981" size={isSmallScreen ? 18 : 20} strokeWidth={2.5} />
                  </View>
                  <Text style={styles.cartSummaryNumber}>{cartViewTotalProducts}</Text>
                  <Text style={styles.cartSummaryLabel}>Products</Text>
                </View>
              </View>

              {/* Category Filter Chips */}
              {sortedCartCategories.length > 1 && (
                <View style={styles.categoryChipsContainer}>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.categoryChipsScrollContent}
                  >
                    {sortedCartCategories.map((category) => (
                      <TouchableOpacity
                        key={category}
                        style={[
                          styles.cartCategoryChip,
                          selectedCartCategory === category && styles.cartCategoryChipActive
                        ]}
                        onPress={() => setSelectedCartCategory(category)}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.cartCategoryChipText,
                            selectedCartCategory === category && styles.cartCategoryChipTextActive
                          ]}
                        >
                          {category}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Cart Items List */}
              <ScrollView 
                style={styles.cartScrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.cartScrollContent}
                refreshControl={
                  <RefreshControl 
                    refreshing={isRefreshing} 
                    onRefresh={() => {
                      fetchAllProducts(true);
                    }} 
                    colors={['#166534']}
                    tintColor="#166534"
                  />
                }
              >
                {/* Cart Items - Professional Design - Grouped by Category */}
                {selectedCartCategory === 'All' ? (
                  // Show all items grouped by category
                  Object.keys(groupedCartItems).sort().map((category) => (
                    <View key={category}>
                      {/* Category Header */}
                      <View style={styles.cartCategoryHeader}>
                        <View style={styles.cartCategoryHeaderLeft}>
                          <View style={styles.cartCategoryHeaderIcon}>
                            <Grid3x3 color="#6B7280" size={isSmallScreen ? 16 : 18} strokeWidth={2} />
                          </View>
                          <Text style={styles.cartCategoryHeaderText}>
                            {category} <Text style={styles.cartCategoryHeaderCount}>
                              ({groupedCartItems[category].length})
                            </Text>
                          </Text>
                        </View>
                      </View>
                      {/* Items in this category */}
                      {groupedCartItems[category].map((item) => (
                        <View key={item.id} style={styles.cartItemNew}>
                          {/* Main Content Row */}
                          <View style={styles.cartItemContent}>
                            {/* Product Image */}
                            <View style={styles.cartItemIconContainer}>
                              {item.images && Array.isArray(item.images) && item.images.length > 0 && item.images[0] ? (
                                <Image
                                  source={{ uri: item.images[0] }}
                                  style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 10 : 12 }}
                                  resizeMode="contain"
                                />
                              ) : (
                                <Package color="#15803d" size={isSmallScreen ? 20 : 22} strokeWidth={2.5} />
                              )}
                            </View>
                            
                            {/* Product Info Section */}
                            <View style={styles.cartItemInfo}>
                              <Text style={styles.cartItemNameNew} numberOfLines={2}>{formatProductName(item)}</Text>
                              <View style={styles.cartItemMetaRow}>
                                {item.category && (
                                  <Text style={styles.cartItemCategory}>{item.category}</Text>
                                )}
                                {item.sizeOrVariant && (
                                  <Text style={styles.cartItemVariant}>{item.sizeOrVariant}</Text>
                                )}
                                {item.sku && (
                                  <Text style={styles.cartItemSku}>• {item.sku}</Text>
                                )}
                              </View>
                            </View>
                            
                            {/* Remove Button - Top Right */}
                            <TouchableOpacity 
                              onPress={() => removeFromCart(item.productId || item.id)}
                              style={styles.cartRemoveButton}
                              activeOpacity={0.7}
                            >
                              <X color="#EF4444" size={isSmallScreen ? 16 : 18} strokeWidth={2.5} />
                            </TouchableOpacity>
                          </View>

                          {/* Quantity Control Row */}
                          <View style={styles.cartItemFooter}>
                            <View style={styles.cartQuantityContainer}>
                              <TouchableOpacity 
                                onPress={() => updateCartQuantity(item.productId || item.id, -1)}
                                style={styles.cartQuantityButton}
                                activeOpacity={0.7}
                              >
                                <Minus color="#166534" size={isSmallScreen ? 14 : 16} strokeWidth={2.5} />
                              </TouchableOpacity>
                              {editingQuantityId === (item.productId || item.id) ? (
                                <TextInput
                                  style={styles.cartQuantityTextInput}
                                  value={tempQuantityValue}
                                  onChangeText={handleQuantityInputChange}
                                  onBlur={() => handleQuantityInputEnd(item.productId || item.id)}
                                  onSubmitEditing={() => handleQuantityInputEnd(item.productId || item.id)}
                                  keyboardType="numeric"
                                  selectTextOnFocus
                                  autoFocus
                                />
                              ) : (
                                <TouchableOpacity
                                  onPress={() => handleQuantityInputStart(item.productId || item.id, item.quantity)}
                                  activeOpacity={0.7}
                                  style={styles.cartQuantityTextContainer}
                                >
                                  <Text style={styles.cartQuantityText}>{item.quantity}</Text>
                                </TouchableOpacity>
                              )}
                              <TouchableOpacity 
                                onPress={() => updateCartQuantity(item.productId || item.id, 1)}
                                style={styles.cartQuantityButton}
                                activeOpacity={0.7}
                              >
                                <Plus color="#166534" size={isSmallScreen ? 14 : 16} strokeWidth={2.5} />
                              </TouchableOpacity>
                            </View>
                            {item.quantity > 0 && (
                              <View style={styles.cartQuantityLabel}>
                                <Text style={styles.cartQuantityLabelText}>
                                  {item.quantity === 1 ? 'item' : 'items'}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      ))}
                    </View>
                  ))
                ) : (
                  // Show filtered items (single category)
                  <>
                    {/* Category Header */}
                    <View style={styles.cartCategoryHeader}>
                      <View style={styles.cartCategoryHeaderLeft}>
                        <View style={styles.cartCategoryHeaderIcon}>
                          <Grid3x3 color="#6B7280" size={isSmallScreen ? 16 : 18} strokeWidth={2} />
                        </View>
                        <Text style={styles.cartCategoryHeaderText}>
                          {selectedCartCategory} <Text style={styles.cartCategoryHeaderCount}>
                            ({filteredCartItems.length})
                          </Text>
                        </Text>
                      </View>
                    </View>
                    {/* Items in selected category */}
                    {filteredCartItems.map((item) => (
                      <View key={item.id} style={styles.cartItemNew}>
                        {/* Main Content Row */}
                        <View style={styles.cartItemContent}>
                          {/* Product Image */}
                          <View style={styles.cartItemIconContainer}>
                            {item.images && Array.isArray(item.images) && item.images.length > 0 && item.images[0] ? (
                              <Image
                                source={{ uri: item.images[0] }}
                                style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 10 : 12 }}
                                resizeMode="contain"
                              />
                            ) : (
                              <Package color="#15803d" size={isSmallScreen ? 20 : 22} strokeWidth={2.5} />
                            )}
                          </View>
                          
                          {/* Product Info Section */}
                          <View style={styles.cartItemInfo}>
                            <Text style={styles.cartItemNameNew} numberOfLines={2}>{formatProductName(item)}</Text>
                            <View style={styles.cartItemMetaRow}>
                              {item.category && (
                                <Text style={styles.cartItemCategory}>{item.category}</Text>
                              )}
                              {item.sizeOrVariant && (
                                <Text style={styles.cartItemVariant}>{item.sizeOrVariant}</Text>
                              )}
                              {item.sku && (
                                <Text style={styles.cartItemSku}>• {item.sku}</Text>
                              )}
                            </View>
                          </View>
                          
                          {/* Remove Button - Top Right */}
                          <TouchableOpacity 
                            onPress={() => removeFromCart(item.productId || item.id)}
                            style={styles.cartRemoveButton}
                            activeOpacity={0.7}
                          >
                            <X color="#EF4444" size={isSmallScreen ? 16 : 18} strokeWidth={2.5} />
                          </TouchableOpacity>
                        </View>

                        {/* Quantity Control Row */}
                        <View style={styles.cartItemFooter}>
                          <View style={styles.cartQuantityContainer}>
                            <TouchableOpacity 
                              onPress={() => updateCartQuantity(item.productId || item.id, -1)}
                              style={styles.cartQuantityButton}
                              activeOpacity={0.7}
                            >
                              <Minus color="#166534" size={isSmallScreen ? 14 : 16} strokeWidth={2.5} />
                            </TouchableOpacity>
                            {editingQuantityId === (item.productId || item.id) ? (
                              <TextInput
                                style={styles.cartQuantityTextInput}
                                value={tempQuantityValue}
                                onChangeText={handleQuantityInputChange}
                                onBlur={() => handleQuantityInputEnd(item.productId || item.id)}
                                onSubmitEditing={() => handleQuantityInputEnd(item.productId || item.id)}
                                keyboardType="numeric"
                                selectTextOnFocus
                                autoFocus
                              />
                            ) : (
                              <TouchableOpacity
                                onPress={() => handleQuantityInputStart(item.productId || item.id, item.quantity)}
                                activeOpacity={0.7}
                                style={styles.cartQuantityTextContainer}
                              >
                                <Text style={styles.cartQuantityText}>{item.quantity}</Text>
                              </TouchableOpacity>
                            )}
                            <TouchableOpacity 
                              onPress={() => updateCartQuantity(item.productId || item.id, 1)}
                              style={styles.cartQuantityButton}
                              activeOpacity={0.7}
                            >
                              <Plus color="#166534" size={isSmallScreen ? 14 : 16} strokeWidth={2.5} />
                            </TouchableOpacity>
                          </View>
                          {item.quantity > 0 && (
                            <View style={styles.cartQuantityLabel}>
                              <Text style={styles.cartQuantityLabelText}>
                                {item.quantity === 1 ? 'item' : 'items'}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    ))}
                  </>
                )}
              </ScrollView>

              {/* Fixed Bottom Button - Enhanced */}
              <View style={styles.cartFooter}>
                <TouchableOpacity 
                  style={styles.startShoppingBtn}
                  onPress={startShopping}
                  activeOpacity={0.85}
                >
                  <View style={styles.startShoppingBtnContent}>
                    <Text style={styles.startShoppingBtnText}>Start Shopping</Text>
                    <Text style={styles.startShoppingBtnSubtext}>{cartViewTotalProducts} products ready</Text>
                  </View>
                  <ChevronRight color="#FFF" size={isSmallScreen ? 22 : 24} strokeWidth={2.5} />
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <View style={styles.emptyCartContainer}>
              <View style={styles.emptyCartIconContainer}>
                <View style={styles.emptyCartIconCircle}>
                  <ShoppingCart color="#166534" size={48} />
                </View>
                <View style={styles.emptyCartDots}>
                  <View style={[styles.emptyCartDot, { backgroundColor: '#166534' }]} />
                  <View style={[styles.emptyCartDot, { backgroundColor: '#4ade80' }]} />
                  <View style={[styles.emptyCartDot, { backgroundColor: '#86efac' }]} />
                </View>
              </View>
              <Text style={styles.emptyCartTitle}>Your cart is empty</Text>
              <Text style={styles.emptyCartSubtitle}>
                Start adding products from our catalog to see them here. Build your perfect shopping list!
              </Text>
              <View style={styles.emptyCartSteps}>
                <View style={styles.emptyCartStep}>
                  <View style={styles.emptyCartStepNumber}>
                    <Text style={styles.emptyCartStepNumberText}>1</Text>
                  </View>
                  <Text style={styles.emptyCartStepText}>Browse products</Text>
                </View>
                <View style={styles.emptyCartStep}>
                  <View style={styles.emptyCartStepNumber}>
                    <Text style={styles.emptyCartStepNumberText}>2</Text>
                  </View>
                  <Text style={styles.emptyCartStepText}>Add to cart</Text>
                </View>
                <View style={styles.emptyCartStep}>
                  <View style={styles.emptyCartStepNumber}>
                    <Text style={styles.emptyCartStepNumberText}>3</Text>
                  </View>
                  <Text style={styles.emptyCartStepText}>Start shopping</Text>
                </View>
              </View>
              <TouchableOpacity 
                style={styles.emptyCartBtn}
                onPress={() => setShowCartView(false)}
              >
                <Package color="#FFF" size={20} />
                <Text style={styles.emptyCartBtnText}>Browse Catalog</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : (
        <>
          {currentScreen === 'create' && (
            // While auth/session is resolving, avoid flashing the login empty state
            (!user && (authLoading || isLoggedIn !== false)) ? (
              <View style={styles.container}>
                <StatusBar barStyle="light-content" backgroundColor="#166534" />
                <View style={[styles.emptyState, { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
                  <ActivityIndicator size="large" color="#166534" />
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
                  <Text style={[styles.emptyStateTitle, {
                    marginTop: 0,
                    fontSize: isSmallScreen || isShortScreen ? 24 : 28,
                    fontWeight: '800',
                    color: '#1F2937',
                    marginBottom: 8,
                  }]}>
                    {!user ? 'Please Log In' : 'Store Not Found'}
                  </Text>

                  {/* Subtitle */}
                  <Text style={[styles.emptyStateSubtitle, {
                    fontSize: isSmallScreen || isShortScreen ? 14 : 15,
                    color: '#6B7280',
                    lineHeight: isSmallScreen || isShortScreen ? 20 : 22,
                    maxWidth: 300,
                    marginBottom: isShortScreen ? 20 : 28,
                    textAlign: 'center',
                  }]}>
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
                        <Text style={{
                          fontSize: isSmallScreen || isShortScreen ? 15 : 16,
                          fontWeight: '700',
                          color: '#FFFFFF',
                          letterSpacing: 0.3,
                        }}>
                          Set Up Store
                        </Text>
                        <ArrowRight color="#FFFFFF" size={16} strokeWidth={2.5} />
                      </LinearGradient>
                    </TouchableOpacity>
                  )}

                  {/* Additional Info Card */}
                  {user && !store && (
                    <View style={{
                      marginTop: isShortScreen ? 16 : 24,
                      width: '100%',
                      maxWidth: 300,
                      backgroundColor: '#FFFFFF',
                      borderRadius: 14,
                      padding: isShortScreen ? 14 : 16,
                      borderWidth: 1,
                      borderColor: '#E5E7EB',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.05,
                      shadowRadius: 8,
                      elevation: 2,
                    }}>
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                        <View style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          backgroundColor: '#dcfce7',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                          <Info color="#15803d" size={18} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{
                            fontSize: 13,
                            fontWeight: '600',
                            color: '#1F2937',
                            marginBottom: 4,
                          }}>
                            Quick Setup
                          </Text>
                          <Text style={{
                            fontSize: 12,
                            color: '#6B7280',
                            lineHeight: 17,
                          }}>
                            Setting up your store takes just a few minutes. You'll be able to use the cart feature and manage inventory right away.
                          </Text>
                        </View>
                      </View>
                    </View>
                  )}
                </ScrollView>
              </View>
            ) : user && store && !store.verified ? (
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
                      <Text style={styles.headerSubtitle}>Pending approval</Text>
                    </View>
                  </View>
                </View>
                <ScrollView
                  style={{ flex: 1 }}
                  contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24, paddingVertical: isShortScreen ? 16 : 24 }}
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

                  <Text style={[styles.emptyStateTitle, { marginTop: 0, fontSize: isSmallScreen || isShortScreen ? 24 : 28, fontWeight: '800', color: '#1F2937', marginBottom: 8 }]}>
                    Pending Approval
                  </Text>

                  <Text style={[styles.emptyStateSubtitle, { fontSize: isSmallScreen || isShortScreen ? 14 : 15, color: '#6B7280', lineHeight: isSmallScreen || isShortScreen ? 20 : 22, maxWidth: 300, marginBottom: isShortScreen ? 20 : 28, textAlign: 'center' }]}>
                    Your store is pending admin approval. Once verified, you'll have full access to the cart feature.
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
                      <Text style={{ fontSize: isSmallScreen || isShortScreen ? 15 : 16, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.3 }}>
                        View Store Status
                      </Text>
                      <ArrowRight color="#FFFFFF" size={16} strokeWidth={2.5} />
                    </LinearGradient>
                  </TouchableOpacity>

                  <View style={{ marginTop: isShortScreen ? 16 : 24, width: '100%', maxWidth: 300, backgroundColor: '#FFFFFF', borderRadius: 14, padding: isShortScreen ? 14 : 16, borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#dcfce7', justifyContent: 'center', alignItems: 'center' }}>
                        <Info color="#15803d" size={18} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#1F2937', marginBottom: 4 }}>What happens next?</Text>
                        <Text style={{ fontSize: 12, color: '#6B7280', lineHeight: 17 }}>
                          Our admin team reviews your store details. You'll be notified once your store is approved and ready to use.
                        </Text>
                      </View>
                    </View>
                  </View>
                </ScrollView>
              </View>
            ) : (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        
        {/* Header - Consistent with Dashboard/Inventory */}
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
              <Text style={styles.headerSubtitle}>
                {totalProductsCount !== null 
                  ? `${totalProductsCount} products`
                  : allProducts.length > 0 
                    ? `${allProducts.length}+ products`
                    : 'Loading products...'}
              </Text>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity 
                style={styles.headerButton}
                onPress={handleClearSearch}
              >
                <Package color="#FFF" size={isSmallScreen ? 18 : 20} strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Main content - no skeleton; show UI immediately */}
          <>
      {/* Search and Filter Bar - Consistent with Inventory */}
      <View style={styles.searchSection} collapsable={false}>
        <View style={styles.searchContainer} collapsable={false}>
          <Search color="#9CA3AF" size={isSmallScreen ? 18 : 20} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products, SKU or UPC..."
            placeholderTextColor="#9CA3AF"
            value={searchInputValue}
            onChangeText={handleSearchChange}
            blurOnSubmit={false}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
          <TouchableOpacity
            style={styles.searchScanButton}
            onPress={() => setShowUpcScanner(true)}
            activeOpacity={0.7}
          >
            <ScanBarcode color="#166534" size={isSmallScreen ? 20 : 22} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.actionRow} collapsable={false}>
          <TouchableOpacity 
            style={styles.filterButton}
            onPress={() => setFilterVisible(true)}
          >
            <Filter color="#166534" size={isSmallScreen ? 18 : 20} />
            <Text style={styles.filterButtonText}>Filters</Text>
            {(selectedCategory !== 'All' || selectedStatus !== 'All') && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>•</Text>
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.viewToggle}>
            <TouchableOpacity 
              style={[styles.viewButton, viewMode === 'grid' && styles.viewButtonActive]}
              onPress={() => setViewMode('grid')}
            >
              <Grid3x3 color={viewMode === 'grid' ? '#FFFFFF' : '#6B7280'} size={isSmallScreen ? 18 : 20} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.viewButton, viewMode === 'list' && styles.viewButtonActive]}
              onPress={() => setViewMode('list')}
            >
              <List color={viewMode === 'list' ? '#FFFFFF' : '#6B7280'} size={isSmallScreen ? 18 : 20} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <UPCScannerModal
        visible={showUpcScanner}
        onClose={() => setShowUpcScanner(false)}
        onScanned={(upc) => {
          setSearchInputValue(upc);
          setSearchQuery(upc);
          setShowUpcScanner(false);
        }}
      />

      {/* Virtualized product list - only renders visible items for production-grade performance */}
      {!hasInitialLoadRef.current ? (
        <View style={[styles.scrollContent, styles.section]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: isSmallScreen ? 10 : 12 }}>
            <Text style={styles.catalogTitle}>Available Products</Text>
          </View>
          <View style={styles.catalogList}>
            {[1, 2, 3, 4, 5].map((i) => (
              <View key={i} style={styles.productCardList}>
                <View style={[styles.productImagePlaceholderList, { backgroundColor: '#E5E7EB' }]} />
                <View style={styles.productInfoList}>
                  <Skeleton width="85%" height={isSmallScreen ? 14 : 15} borderRadius={4} style={{ marginBottom: 4 }} />
                  <Skeleton width="70%" height={isSmallScreen ? 14 : 15} borderRadius={4} />
                </View>
                <View style={[styles.addToCartBtnList, { backgroundColor: '#E5E7EB' }]}>
                  <Skeleton width={isSmallScreen ? 18 : 20} height={isSmallScreen ? 18 : 20} borderRadius={6} />
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : availableProducts.length === 0 && allProducts.length === 0 && !isLoading && !isFetchingProductsRef.current ? (
        <View style={[styles.scrollContent, styles.section]}>
          <View style={styles.emptyState}>
            <View style={styles.emptyStateIconContainer}>
              <Package color="#9CA3AF" size={isSmallScreen ? 48 : 56} />
            </View>
            <Text style={styles.emptyStateTitle}>No Products Available</Text>
            <Text style={styles.emptyStateSubtitle}>
              No products found in the catalog. Please check back later.
            </Text>
          </View>
        </View>
      ) : availableProducts.length === 0 && !isLoading && !isFetchingProductsRef.current ? (
        <View style={[styles.scrollContent, styles.section]}>
          <View style={styles.emptyState}>
            <View style={styles.emptyStateIconContainer}>
              <Search color="#9CA3AF" size={isSmallScreen ? 48 : 56} />
            </View>
            <Text style={styles.emptyStateTitle}>No Products Found</Text>
            <Text style={styles.emptyStateSubtitle}>
              Try adjusting your filters or search query to find products.
            </Text>
          </View>
        </View>
      ) : (
        <FlatList
          ref={productListRef}
          data={availableProducts}
          key={viewMode}
          numColumns={viewMode === 'grid' ? 2 : 1}
          keyExtractor={(item) => item.productId || item.id || `product-${item.name}`}
          initialNumToRender={16}
          maxToRenderPerBatch={20}
          windowSize={8}
          removeClippedSubviews={Platform.OS === 'android'}
          onScroll={handleListScroll}
          scrollEventThrottle={200}
          ListHeaderComponent={
            <View style={{ marginBottom: isSmallScreen ? 10 : 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={styles.catalogTitle}>
                  {searchResults !== null ? 'Search Results' : 'Available Products'}
                </Text>
                {isSearching && (
                  <ActivityIndicator size="small" color="#166534" style={{ marginLeft: 8 }} />
                )}
              </View>
            </View>
          }
          columnWrapperStyle={viewMode === 'grid' ? styles.catalogGridRow : undefined}
          contentContainerStyle={styles.scrollContentContainer}
          style={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setAllProducts([]);
                setTotalProductsCount(null);
                setHasReachedEnd(false);
                isFetchingProductsRef.current = false;
                isFetchingCountRef.current = false;
                loadedProductsCountRef.current = 0;
                hasReachedEndRef.current = false;
                hasInitialLoadRef.current = false;
                isLoadingMoreRef.current = false;
                fetchProductsCount();
                fetchAllProducts(true);
              }}
              colors={['#166534']}
              tintColor="#166534"
            />
          }
          ListFooterComponent={
            <View>
              {searchResults === null && isLoadingMoreProducts && (
                <View key="loading" style={{ padding: 20, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color="#166534" />
                  <Text style={{ marginTop: 8, color: '#6B7280', fontSize: 12 }}>Loading more products...</Text>
                </View>
              )}
              {searchResults === null && !hasReachedEnd && !isLoadingMoreProducts && availableProducts.length > 0 && (
                <Pressable
                  key="load-more"
                  style={({ pressed }) => ({ padding: 20, alignItems: 'center', marginVertical: 12, backgroundColor: pressed ? 'rgba(22,101,52,0.1)' : 'transparent', borderRadius: 8 })}
                  onPress={handleLoadMore}
                  hitSlop={{ top: 20, bottom: 20, left: 40, right: 40 }}
                >
                  <Text style={{ color: '#166534', fontSize: 15, fontWeight: '600' }}>Load more products</Text>
                </Pressable>
              )}
              {searchResults === null && hasReachedEnd && totalProductsCount !== null && allProducts.length < totalProductsCount && (
                <Pressable
                  key="load-remaining"
                  style={({ pressed }) => ({ padding: 20, alignItems: 'center', marginVertical: 12, backgroundColor: pressed ? 'rgba(22,101,52,0.1)' : 'transparent', borderRadius: 8 })}
                  onPress={handleLoadRemaining}
                  hitSlop={{ top: 20, bottom: 20, left: 40, right: 40 }}
                >
                  <Text style={{ color: '#166534', fontSize: 15, fontWeight: '600' }}>Load remaining ({totalProductsCount - allProducts.length} more)</Text>
                </Pressable>
              )}
              {searchResults === null && hasReachedEnd && (totalProductsCount === null || allProducts.length >= totalProductsCount) && availableProducts.length > 0 && (
                <View key="all-loaded" style={{ padding: 20, alignItems: 'center' }}>
                  <Text style={{ color: '#9CA3AF', fontSize: 12 }}>All products loaded</Text>
                </View>
              )}
            </View>
          }
          renderItem={({ item }) =>
            viewMode === 'grid' ? (
              <ProductCardGrid
                item={item}
                isInCart={cartItemIds.has(item.productId) || cartItemIds.has(item.id)}
                onAddToCart={addToCart}
              />
            ) : (
              <ProductCardList
                item={item}
                isInCart={cartItemIds.has(item.productId) || cartItemIds.has(item.id)}
                onAddToCart={addToCart}
              />
            )
          }
        />
      )}

      {/* Floating Cart Button - Enhanced styling */}
      {cartItems.length > 0 && (
        <TouchableOpacity 
          style={styles.floatingCartButton}
          onPress={() => setShowCartView(true)}
          activeOpacity={0.85}
        >
          <ShoppingCart color="#FFF" size={isSmallScreen ? 26 : 28} strokeWidth={2.5} />
          <View style={styles.floatingCartBadge}>
            <Text style={styles.floatingCartBadgeText}>{getTotalCartItems()}</Text>
          </View>
        </TouchableOpacity>
      )}
            </>
          </View>
          )
          )}
          {currentScreen === 'shopping' && (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        
        {/* Header */}
        <View style={styles.header}>
          {/* Decorative Pattern Circles */}
          <View style={styles.headerPattern}>
            <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
            <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
            <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
          </View>
          <View style={styles.headerContent}>
            <View style={[styles.headerLeft, { flexDirection: 'row', alignItems: 'center' }]}>
              <TouchableOpacity 
                style={styles.headerBackButton}
                onPress={() => {
                  // Reset shopping mode flag when leaving shopping mode
                  isInShoppingModeRef.current = false;
                  setCurrentScreen('create');
                }}
              >
                <ArrowLeft color="#FFFFFF" size={18} strokeWidth={2} />
              </TouchableOpacity>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.headerTitle}>Shopping Mode</Text>
                <Text style={styles.headerSubtitle}>
                  {shoppingModeStats.checkedItems}/{shoppingItems.length} checked • {shoppingModeStats.totalItems} collected
                </Text>
              </View>
            </View>
          </View>
          
          {/* Progress Bar - Inside Header */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${shoppingModeStats.progress}%` }]} />
            </View>
          </View>
        </View>

        <ScrollView 
          style={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContentContainerShoppingMode}
        >
          {shoppingItems.map(item => (
            <View key={item.id} style={styles.shoppingItem}>
              <View style={styles.shoppingItemHeader}>
                <View style={styles.shoppingItemLeft}>
                  <View style={styles.shoppingItemIcon}>
                    {item.images && Array.isArray(item.images) && item.images.length > 0 && item.images[0] ? (
                      <Image
                        source={{ uri: item.images[0] }}
                        style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 8 : 10 }}
                        resizeMode="contain"
                      />
                    ) : (
                      <Package color="#166534" size={isSmallScreen ? 18 : 20} />
                    )}
                  </View>
                  <View style={styles.shoppingItemInfo}>
                    <Text style={styles.shoppingItemName}>{formatProductName(item)}</Text>
                    <Text style={styles.shoppingItemMeta}>{item.category.replace(/_/g, ' ')}{item.sizeOrVariant ? ` • ${item.sizeOrVariant}` : ''}</Text>
                    <Text style={styles.shoppingItemQty}>Need: {item.quantity} units</Text>
                  </View>
                </View>
              </View>

              {/* Status Buttons */}
              <View style={styles.statusButtons}>
                <TouchableOpacity 
                  style={[
                    styles.statusBtn,
                    styles.statusBtnGreen,
                    item.status === 'available' && styles.statusBtnActiveGreen
                  ]}
                  onPress={() => updateItemStatus(item.id, 'available')}
                >
                  <Check color={item.status === 'available' ? '#FFF' : '#10B981'} size={isSmallScreen ? 16 : 18} />
                  <Text style={[
                    styles.statusBtnText,
                    item.status === 'available' && styles.statusBtnTextActive
                  ]}>Available</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[
                    styles.statusBtn,
                    styles.statusBtnRed,
                    item.status === 'notAvailable' && styles.statusBtnActiveRed
                  ]}
                  onPress={() => updateItemStatus(item.id, 'notAvailable')}
                >
                  <X color={item.status === 'notAvailable' ? '#FFF' : '#EF4444'} size={isSmallScreen ? 16 : 18} />
                  <Text style={[
                    styles.statusBtnText,
                    item.status === 'notAvailable' && styles.statusBtnTextActive
                  ]}>Not Available</Text>
                </TouchableOpacity>
              </View>

              {/* Quantity Picker for Available Items */}
              {item.status === 'available' && (
                <View style={styles.quantityPicker}>
                  <Text style={styles.quantityLabel}>Collected:</Text>
                  <View style={styles.quantitySelector}>
                    <TouchableOpacity 
                      style={styles.quantityBtn}
                      onPress={() => updateTakenQuantity(item.id, -1)}
                    >
                      <Minus color="#166534" size={isSmallScreen ? 14 : 16} />
                    </TouchableOpacity>
                    {editingTakenQuantityId === item.id ? (
                      <TextInput
                        style={styles.quantityValueInput}
                        value={tempTakenQuantityValue}
                        onChangeText={handleTakenQuantityInputChange}
                        onBlur={() => handleTakenQuantityInputEnd(item.id)}
                        onSubmitEditing={() => handleTakenQuantityInputEnd(item.id)}
                        keyboardType="numeric"
                        selectTextOnFocus
                        autoFocus
                      />
                    ) : (
                      <TouchableOpacity
                        onPress={() => handleTakenQuantityInputStart(item.id, item.takenQuantity || 0)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.quantityValue}>{item.takenQuantity || 0}</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity 
                      style={styles.quantityBtn}
                      onPress={() => updateTakenQuantity(item.id, 1)}
                    >
                      <Plus color="#166534" size={isSmallScreen ? 14 : 16} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          ))}

          <View style={{ height: isSmallScreen ? 140 : 160 }} />
        </ScrollView>

        {/* Bottom Summary Panel */}
        <View style={styles.bottomPanel}>
          <View style={styles.summaryStats}>
            <View style={styles.statItem}>
              <Package color="#166534" size={isSmallScreen ? 16 : 18} />
              <Text style={styles.statValue}>{shoppingModeStats.totalItems}</Text>
              <Text style={styles.statLabel}>Collected</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <TrendingUp color="#10B981" size={isSmallScreen ? 16 : 18} />
              <Text style={styles.statValue}>{Math.round(shoppingModeStats.progress)}%</Text>
              <Text style={styles.statLabel}>Progress</Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.checkoutBtn}
            onPress={proceedToCheckout}
          >
            <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
            <ChevronRight color="#FFF" size={isSmallScreen ? 20 : 22} />
          </TouchableOpacity>
        </View>
          </View>
          )}
          {currentScreen === 'checkout' && (
            <View style={styles.container}>
                <StatusBar barStyle="light-content" backgroundColor="#166534" />
                
                {/* Header */}
                <View style={styles.header}>
                  {/* Decorative Pattern Circles */}
                  <View style={styles.headerPattern}>
                    <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
                    <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
                    <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
                  </View>
                  <View style={styles.headerContent}>
                    <TouchableOpacity 
                      style={styles.backButton}
                      onPress={() => setCurrentScreen('shopping')}
                    >
                      <ArrowLeft color="#FFF" size={24} />
                    </TouchableOpacity>
                    <View style={styles.headerLeft}>
                      <Text style={styles.headerTitle}>Checkout Summary</Text>
                      <Text style={styles.headerSubtitle}>Check all your products</Text>
                    </View>
                  </View>
                </View>

        <ScrollView 
          style={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContentContainerCheckout}
        >
          {/* Summary Cards */}
          <View style={styles.summaryCardsContainer}>
            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#D1FAE5' }]}>
                <Check color="#10B981" size={isSmallScreen ? 18 : 20} />
              </View>
              <Text style={styles.summaryCardValue}>{getTakenItems().length}</Text>
              <Text style={styles.summaryCardLabel}>Items Taken</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#FEE2E2' }]}>
                <X color="#EF4444" size={isSmallScreen ? 18 : 20} />
              </View>
              <Text style={styles.summaryCardValue}>{getNotAvailableItems().length}</Text>
              <Text style={styles.summaryCardLabel}>Not Available</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#FEF3C7' }]}>
                <AlertCircle color="#F59E0B" size={isSmallScreen ? 18 : 20} />
              </View>
              <Text style={styles.summaryCardValue}>{getForgottenItems().length}</Text>
              <Text style={styles.summaryCardLabel}>Forgotten</Text>
            </View>
          </View>

          {/* Taken Items Section */}
          {getTakenItems().length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.checkoutSectionHeader}>
                <View style={[styles.checkoutSectionIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Check color="#10B981" size={20} />
                </View>
                <Text style={styles.checkoutSectionTitle}>Taken Items</Text>
              </View>
              {getTakenItems().map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={styles.checkoutItemImageContainer}>
                      {item.images && Array.isArray(item.images) && item.images.length > 0 && item.images[0] ? (
                        <Image
                          source={{ uri: item.images[0] }}
                          style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 10 : 12 }}
                          resizeMode="contain"
                        />
                      ) : (
                        <Text style={styles.checkoutItemEmoji}>📦</Text>
                      )}
                    </View>
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{formatProductName(item)}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category.replace(/_/g, ' ')}{item.sizeOrVariant ? ` • ${item.sizeOrVariant}` : ''}</Text>
                    </View>
                  </View>
                  <View style={[styles.checkoutItemBadge, { backgroundColor: '#D1FAE5' }]}>
                    <Text style={[styles.checkoutItemBadgeText, { color: '#10B981' }]}>{item.takenQuantity}/{item.quantity}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

              {/* Not Available Section */}
              {getNotAvailableItems().length > 0 && (
                <View style={styles.checkoutSection}>
                  <View style={styles.checkoutSectionHeader}>
                    <View style={[styles.checkoutSectionIcon, { backgroundColor: '#FEE2E2' }]}>
                      <X color="#EF4444" size={20} />
                    </View>
                    <Text style={styles.checkoutSectionTitle}>Not Available</Text>
                  </View>
                  {getNotAvailableItems().map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={styles.checkoutItemImageContainer}>
                      {item.images && Array.isArray(item.images) && item.images.length > 0 && item.images[0] ? (
                        <Image
                          source={{ uri: item.images[0] }}
                          style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 10 : 12 }}
                          resizeMode="contain"
                        />
                      ) : (
                        <Text style={styles.checkoutItemEmoji}>📦</Text>
                      )}
                    </View>
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{formatProductName(item)}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category.replace(/_/g, ' ')}{item.sizeOrVariant ? ` • ${item.sizeOrVariant}` : ''}</Text>
                    </View>
                  </View>
                  <View style={[styles.checkoutItemBadge, { backgroundColor: '#FEE2E2' }]}>
                    <Text style={[styles.checkoutItemBadgeText, { color: '#EF4444' }]}>Out of stock</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

              {/* Forgotten Section */}
              {getForgottenItems().length > 0 && (
                <View style={styles.checkoutSection}>
                  <View style={styles.checkoutSectionHeader}>
                    <View style={[styles.checkoutSectionIcon, { backgroundColor: '#FEF3C7' }]}>
                      <AlertCircle color="#F59E0B" size={20} />
                    </View>
                    <Text style={styles.checkoutSectionTitle}>Forgotten Items</Text>
                  </View>
                  {getForgottenItems().map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={styles.checkoutItemImageContainer}>
                      {item.images && Array.isArray(item.images) && item.images.length > 0 && item.images[0] ? (
                        <Image
                          source={{ uri: item.images[0] }}
                          style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 10 : 12 }}
                          resizeMode="contain"
                        />
                      ) : (
                        <Text style={styles.checkoutItemEmoji}>📦</Text>
                      )}
                    </View>
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{formatProductName(item)}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category.replace(/_/g, ' ')}{item.sizeOrVariant ? ` • ${item.sizeOrVariant}` : ''}</Text>
                    </View>
                  </View>
                  <View style={[styles.checkoutItemBadge, { backgroundColor: '#FEF3C7' }]}>
                    <Text style={[styles.checkoutItemBadgeText, { color: '#F59E0B' }]}>Not collected</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

              <View style={{ height: 100 }} />
            </ScrollView>

            {/* Action Buttons */}
            <View style={styles.actionButtonsContainer}>
          <TouchableOpacity 
            style={[styles.actionBtn, isLoading && styles.actionBtnLoading]}
            onPress={saveHistory}
            disabled={isLoading}
            activeOpacity={isLoading ? 1 : 0.7}
          >
            <View style={styles.actionBtnIcon}>
              {isLoading ? (
                <ActivityIndicator color="#166534" size="small" />
              ) : (
                <Package color="#166534" size={20} />
              )}
            </View>
            <Text style={[styles.actionBtnText, isLoading && styles.actionBtnTextLoading]}>
              {isLoading ? 'Saving...' : 'Save History'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={reorder}
          >
            <View style={styles.actionBtnIcon}>
              <ShoppingCart color="#166534" size={20} />
            </View>
            <Text style={styles.actionBtnText}>Reorder</Text>
          </TouchableOpacity>

          {/* <TouchableOpacity 
            style={styles.actionBtn}
            onPress={retryLater}
          >
            <View style={styles.actionBtnIcon}>
              <Clock color="#166534" size={20} />
            </View>
            <Text style={styles.actionBtnText}>Retry Later</Text>
          </TouchableOpacity> */}
        </View>
            </View>
          )}
        </>
      )}

      {/* Filter Modal - Same as Inventory */}
      <Modal visible={filterVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.filterModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Products</Text>
              <TouchableOpacity 
                onPress={() => setFilterVisible(false)}
                style={styles.closeButton}
              >
                <X color="#6B7280" size={24} />
              </TouchableOpacity>
            </View>

            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Category</Text>
              <View style={styles.chipContainer}>
                <TouchableOpacity
                  style={[styles.chip, selectedCategory === 'All' && styles.chipActive]}
                  onPress={() => {
                    setSelectedCategory('All');
                    isLoadingMoreRef.current = false;
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.chipText, selectedCategory === 'All' && styles.chipTextActive]}>
                    All
                  </Text>
                </TouchableOpacity>
                {categories.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, selectedCategory === cat && styles.chipActive]}
                    onPress={() => {
                      setSelectedCategory(cat);
                      isLoadingMoreRef.current = false;
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>
                      {cat.replace(/_/g, ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Status</Text>
              <View style={styles.chipContainer}>
                {['All', 'In Stock', 'Low Stock', 'Out of Stock'].map(status => (
                  <TouchableOpacity
                    key={status}
                    style={[styles.chip, selectedStatus === status && styles.chipActive]}
                    onPress={() => setSelectedStatus(status)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedStatus === status && styles.chipTextActive]}>
                      {status}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.resetButton}
                onPress={() => {
                  setSelectedCategory('All');
                  setSelectedStatus('All');
                  isLoadingMoreRef.current = false;
                }}
              >
                <Text style={styles.resetButtonText}>Reset</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.applyButton}
                onPress={() => {
                  setFilterVisible(false);
                  isLoadingMoreRef.current = false;
                }}
              >
                <Check color="#FFFFFF" size={20} />
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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