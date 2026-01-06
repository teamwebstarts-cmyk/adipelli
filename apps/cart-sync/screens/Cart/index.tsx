import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, StatusBar, Platform, ActivityIndicator, Alert, Modal, RefreshControl, AppState, AppStateStatus } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Plus, Minus, ShoppingCart, Check, X, AlertCircle, ArrowLeft, Search, Package, Clock, Grid3x3, List, ChevronRight, TrendingUp, Filter } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {styles} from "./styles"
import { cartService, inventoryService, purchaseService, productService } from '../../services';
import { ICart, ICartItem, CartItemStatus } from '@adipeli/shared-types/src/cart';
import { InventoryStatus } from '@adipeli/shared-types/src/inventory'; // Import Inventory types
import { IPurchaseItem, PaymentType, PurchaseStatus } from '@adipeli/shared-types/src/purchase';
import { useAuth } from '../../hooks/useAuth';
import { LoadingScreen } from '../../components/LoadingScreen';
import { useFeedback } from '../../components/FeedbackSystem';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';

const STATUSBAR_HEIGHT = Platform.OS === 'ios' ? 44 : StatusBar.currentHeight || 0;

const SelfCartSystem = () => {
  const navigation = useNavigation();
  const { user, store, isLoading: authLoading } = useAuth();
  const feedback = useFeedback();
  const [currentScreen, setCurrentScreen] = useState('create');
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [shoppingItems, setShoppingItems] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]); // All products fetched from API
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
        setItemsToShow(18);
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
  
  // Reset itemsToShow only when search is cleared (empty string)
  useEffect(() => {
    if (searchQuery === '') {
      setItemsToShow(18);
      isLoadingMoreRef.current = false;
    }
  }, [searchQuery]);
  
  // Clear search handler
  const handleClearSearch = useCallback(() => {
    setSearchInputValue('');
    setSearchQuery('');
    setItemsToShow(18);
    isLoadingMoreRef.current = false;
    if (searchDebounceTimerRef.current) {
      clearTimeout(searchDebounceTimerRef.current);
      searchDebounceTimerRef.current = null;
    }
  }, []);
  const [viewMode, setViewMode] = useState('list');
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [itemsToShow, setItemsToShow] = useState(18); // Initial items to show for infinite scroll
  const ITEMS_INCREMENT = 18; // Load 18 more items each time
  const [showCartView, setShowCartView] = useState(false);
  const [currentCartId, setCurrentCartId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSavingHistory, setIsSavingHistory] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollPositionRef = useRef(0);
  const isAddingToCartRef = useRef(false);
  const hasLoadedShoppingModeRef = useRef(false);
  const isLoadingCartRef = useRef(false);
  const lastSavedCartRef = useRef<string>('');
  const isInShoppingModeRef = useRef(false);
  const isLoadingMoreRef = useRef(false);
  const scrollOffsetBeforeLoadRef = useRef(0);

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

 
  // Fetch ALL products from product service (not just inventory)
  const fetchAllProducts = useCallback(async (isRefresh: boolean = false) => {
    try {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      
      console.log('[Cart] Fetching ALL products...');
      const products = await productService.find();
      
      if (!products || products.length === 0) {
        console.log('[Cart] No products found');
        setAllProducts([]);
        setCategories([]);
        if (isRefresh) {
          setIsRefreshing(false);
        }
        return;
      }

      // Map products to cart product format
      const mappedProducts = products.map((product: any, index: number) => {
        const productId = product._id || product.id || `product-${index}`;
        
        return {
          id: productId,
          productId: productId,
          name: product.name || 'Unknown Product',
          category: product.category || 'Uncategorized',
          price: product.price || 0,
          sku: product.skuOrUPC || product.sku || '',
          brand: product.brand || '',
          quantity: 0, // Not from inventory, so no quantity
          status: 'in_stock', // Default status
          thresholdLow: 0,
        };
      });

      // Extract unique categories
      const uniqueCategories = Array.from(new Set(
        mappedProducts.map(p => p.category).filter(Boolean)
      )).sort();

      console.log('[Cart] Found', mappedProducts.length, 'products');
      console.log('[Cart] Found', uniqueCategories.length, 'categories');
      
      setAllProducts(mappedProducts);
      setCategories(uniqueCategories);
      setItemsToShow(18); // Reset to initial items when fetching new products
      isLoadingMoreRef.current = false; // Reset loading more flag
    } catch (err: any) {
      console.error('[Cart] Error fetching products:', err);
      const errorMessage = getUserFriendlyErrorMessage(err);
      feedback.error(errorMessage || 'Failed to load products');
      setAllProducts([]);
      setCategories([]);
    } finally {
      setIsLoading(false);
      if (isRefresh) {
        setIsRefreshing(false);
      }
    }
  }, []);

  // Use useMemo to compute filtered products - only recalculates when searchQuery (debounced) changes
  const availableProducts = useMemo(() => {
    if (allProducts.length === 0) {
      return [];
    }

    // Filter products using debounced searchQuery
    let filtered = allProducts.filter(item => {
      const matchesSearch = searchQuery === '' || 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.sku && item.sku.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.category && item.category.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesStatus = selectedStatus === 'All' || 
        (selectedStatus === 'In Stock' && item.status === 'in_stock') ||
        (selectedStatus === 'Low Stock' && item.status === 'low_stock') ||
        (selectedStatus === 'Out of Stock' && item.status === 'out_of_stock');
      return matchesSearch && matchesCategory && matchesStatus;
    });

    // Apply infinite scroll - show items up to itemsToShow
    return filtered.slice(0, itemsToShow);
  }, [allProducts, selectedCategory, selectedStatus, searchQuery, itemsToShow]);
  
  // Handle content size change to restore scroll position for infinite scroll
  const handleContentSizeChange = useCallback((contentWidth: number, contentHeight: number) => {
    if (isLoadingMoreRef.current && scrollViewRef.current && scrollOffsetBeforeLoadRef.current > 0) {
      // Restore the exact scroll position that was saved before loading more
      // This maintains the user's visual position when new items are added at the bottom
      requestAnimationFrame(() => {
        if (scrollViewRef.current) {
          scrollViewRef.current.scrollTo({
            y: scrollOffsetBeforeLoadRef.current,
            animated: false
          });
          isLoadingMoreRef.current = false;
        }
      });
    }
  }, []);

  // Fetch products on mount
  React.useEffect(() => {
    // UI loads first, then fetch products asynchronously
    if (!authLoading && user?._id) {
      requestAnimationFrame(() => {
        fetchAllProducts();
      });
    }
  }, [fetchAllProducts, authLoading, user?._id]);

  // Storage key for cart persistence (per user/store combination)
  const getCartStorageKey = useCallback(() => {
    if (!user?._id || !store?._id) return null;
    return `cart_${user._id}_${store._id}`;
  }, [user?._id, store?._id]);

  // Save cart to local storage
  const saveCartToStorage = useCallback(async (itemsToSave?: any[], cartIdToSave?: string | null) => {
    const storageKey = getCartStorageKey();
    if (!storageKey) {
      return;
    }

    try {
      // Use provided items/cartId or fall back to current state
      const items = itemsToSave !== undefined ? itemsToSave : cartItems;
      const cartId = cartIdToSave !== undefined ? cartIdToSave : currentCartId;
      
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
          setCurrentCartId(null);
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
            };
          });
          setCartItems(mappedItems);
          if (cart._id) {
            setCurrentCartId(cart._id);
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
          setCurrentCartId(cartData.currentCartId);
        }
      } else {
        console.log('[Cart] No cart data found in storage for key:', storageKey);
        // Clear cart if no data found
        setCartItems([]);
        setCurrentCartId(null);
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
        status: uiStatus,
        takenQuantity: takenQuantity,
      };
    });
  }, []);

  // Load cart from storage when component mounts or when user/store becomes available
  useEffect(() => {
    // UI loads first, then load cart asynchronously
    if (user?._id && store?._id && !authLoading) {
      requestAnimationFrame(() => {
        loadCartFromStorage();
      });
    }
  }, [user?._id, store?._id, loadCartFromStorage, authLoading]);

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

  // Track scroll position for cart screen and handle infinite scroll
  const handleScroll = useCallback((event: any) => {
    if (!isAddingToCartRef.current) {
      scrollPositionRef.current = event.nativeEvent.contentOffset.y;
      
      // Infinite scroll: detect when near bottom
      const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
      const paddingToBottom = 200; // Trigger 200px before bottom
      const isNearBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom;
      
      if (isNearBottom && !isLoadingMoreRef.current) {
        // Calculate filtered products count
        const filteredProducts = allProducts.filter(item => {
          const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (item.sku && item.sku.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (item.category && item.category.toLowerCase().includes(searchQuery.toLowerCase()));
          const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
          const matchesStatus = selectedStatus === 'All' || 
            (selectedStatus === 'In Stock' && item.status === 'in_stock') ||
            (selectedStatus === 'Low Stock' && item.status === 'low_stock') ||
            (selectedStatus === 'Out of Stock' && item.status === 'out_of_stock');
          return matchesSearch && matchesCategory && matchesStatus;
        });
        
        // Load more if there are more items to show
        if (itemsToShow < filteredProducts.length) {
          // Save scroll position before loading more
          isLoadingMoreRef.current = true;
          scrollOffsetBeforeLoadRef.current = contentOffset.y;
          setItemsToShow(prev => Math.min(prev + ITEMS_INCREMENT, filteredProducts.length));
        }
      }
    }
  }, [allProducts, searchQuery, selectedCategory, selectedStatus, itemsToShow]);

  const addToCart = async (item: any) => {
    if (!user?._id || !store?._id) {
      Alert.alert('Error', 'Please log in and ensure you have a store set up.');
      return;
    }
    
    // Save current scroll position before adding to cart
    isAddingToCartRef.current = true;
    const savedScrollY = scrollPositionRef.current;
    
    try {
      setIsLoading(true);

      // Get or create cart for this storeId/ownerId combination
      let cartId = currentCartId;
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
        setCurrentCartId(cartId);
        console.log('[Cart] Using cart:', cartId);
        
        // Update local state with cart items if cart was found
        if (cart.items && cart.items.length > 0) {
          const mappedItems = cart.items.map((cartItem: any) => {
            // Handle populated productId (object) or string ID
            const productDetails = typeof cartItem.productId === 'object' && cartItem.productId !== null 
              ? cartItem.productId 
              : {};
            const productId = typeof cartItem.productId === 'string' 
              ? cartItem.productId 
              : (cartItem.productId?._id || cartItem.productId);
            
            return {
              id: productId,
              productId: productId,
              name: productDetails.name || 'Unknown Product',
              price: productDetails.price || 0,
              category: productDetails.category || '',
              brand: productDetails.brand || '',
              sku: productDetails.skuOrUPC || productDetails.sku || '',
              quantity: cartItem.qty || 1,
              status: cartItem.status || CartItemStatus.PENDING,
            };
          });
          setCartItems(mappedItems);
        }
      }

      // Check if item already exists in cart (by product ID)
      const existingItem = cartItems.find(i => i.productId === item.productId);
      
      // Use the productId directly from inventory product
      const productId = item.productId;
      if (!productId) {
        throw new Error('Product ID is required');
      }
      console.log(`[Cart] Using productId for item:`, productId);

      if (existingItem && existingItem.productId) {
        // Item exists in cart - update quantity via API using the existing productId
        const newQuantity = existingItem.quantity + 1;
        console.log('[Cart] Updating existing item:', existingItem.productId, 'new qty:', newQuantity);
        await cartService.updateItem(cartId, existingItem.productId, {
          qty: newQuantity
        });
        // Update local state
        const updatedItems = cartItems.map(i => 
          i.productId === item.productId ? { ...i, quantity: newQuantity } : i
        );
        setCartItems(updatedItems);
        // Save to storage immediately with updated items
        await saveCartToStorage(updatedItems, cartId);
        console.log('[Cart] Item quantity updated successfully');
      } else {
        // Add new item via API
        console.log('[Cart] Adding new item with productId:', productId);
        await cartService.addItem(cartId, {
          productId: productId,
          qty: 1,
          status: CartItemStatus.PENDING
        });
        // Update local state with the productId
        const newItems = [...cartItems, { 
          ...item, 
          quantity: 1, 
          productId: productId,
          id: productId // Use productId as id for consistency
        }];
        setCartItems(newItems);
        // Save to storage immediately with new items
        await saveCartToStorage(newItems, cartId);
        console.log('[Cart] Item added successfully, total items:', newItems.length);
      }
      
      // Restore scroll position after state update
      setTimeout(() => {
        if (scrollViewRef.current && savedScrollY > 0) {
          scrollViewRef.current.scrollTo({
            y: savedScrollY,
            animated: false
          });
        }
        isAddingToCartRef.current = false;
      }, 50);
    } catch (err: any) {
      console.error('[Cart] Error adding to cart:', err);
      console.error('[Cart] Error details:', err?.response?.data || err?.message);
      const errorMessage = getUserFriendlyErrorMessage(err);
      feedback.error(errorMessage || 'Failed to add item to cart');
      
      // Restore scroll position even on error
      setTimeout(() => {
        if (scrollViewRef.current && savedScrollY > 0) {
          scrollViewRef.current.scrollTo({
            y: savedScrollY,
            animated: false
          });
        }
        isAddingToCartRef.current = false;
      }, 50);
    } finally {
      setIsLoading(false);
    }
  };

  const updateCartQuantity = async (productId: string, delta: number) => {
    try {
      setIsLoading(true);

      const item = cartItems.find(i => i.productId === productId || i.id === productId);
      if (!item || !currentCartId || !item.productId) {
        // Update local state only if no cart ID
        setCartItems(cartItems.map(cartItem => {
          if (cartItem.productId === productId || cartItem.id === productId) {
            const newQuantity = Math.max(0, cartItem.quantity + delta);
            return newQuantity === 0 ? null : { ...cartItem, quantity: newQuantity };
          }
          return cartItem;
        }).filter(Boolean));
        return;
      }

      const newQuantity = Math.max(0, item.quantity + delta);
      
      if (newQuantity === 0) {
        // Remove item via API
        await cartService.removeItem(currentCartId, item.productId);
        const filteredItems = cartItems.filter(cartItem => cartItem.productId !== productId && cartItem.id !== productId);
        setCartItems(filteredItems);
        // Save to storage immediately
        await saveCartToStorage(filteredItems, currentCartId);
      } else {
        // Update quantity via API
        await cartService.updateItem(currentCartId, item.productId, {
          qty: newQuantity
        });
        const updatedItems = cartItems.map(cartItem => 
          (cartItem.productId === productId || cartItem.id === productId) ? { ...cartItem, quantity: newQuantity } : cartItem
        );
        setCartItems(updatedItems);
        // Save to storage immediately
        await saveCartToStorage(updatedItems, currentCartId);
      }
    } catch (err: any) {
      console.error('Error updating cart quantity:', err);
      const errorMessage = getUserFriendlyErrorMessage(err);
      feedback.error(errorMessage || 'Failed to update cart');
      // Update local state anyway
      setCartItems(cartItems.map(cartItem => {
        if (cartItem.productId === productId || cartItem.id === productId) {
          const newQuantity = Math.max(0, cartItem.quantity + delta);
          return newQuantity === 0 ? null : { ...cartItem, quantity: newQuantity };
        }
        return cartItem;
      }).filter(Boolean));
    } finally {
      setIsLoading(false);
    }
  };

  const removeFromCart = async (productId: string) => {
    try {
      setIsLoading(true);

      const item = cartItems.find(i => i.productId === productId || i.id === productId);
      if (currentCartId && item?.productId) {
        await cartService.removeItem(currentCartId, item.productId);
      }
      const filteredItems = cartItems.filter(cartItem => cartItem.productId !== productId && cartItem.id !== productId);
      setCartItems(filteredItems);
      // Save to storage immediately
      await saveCartToStorage(filteredItems, currentCartId);
    } catch (err: any) {
      console.error('Error removing from cart:', err);
      const errorMessage = getUserFriendlyErrorMessage(err);
      feedback.error(errorMessage || 'Failed to remove item');
      // Still remove from local state
      setCartItems(cartItems.filter(cartItem => cartItem.productId !== productId && cartItem.id !== productId));
    } finally {
      setIsLoading(false);
    }
  };

  const startShopping = async () => {
    try {
      setIsLoading(true);

      if (!user?._id || !store?._id) {
        Alert.alert('Error', 'Please log in and ensure you have a store set up.');
        setIsLoading(false);
        return;
      }

      // Ensure cart exists - get or create for this storeId/ownerId
      let cartId = currentCartId;
      let cart = null;
      
      if (!cartId) {
        // Try to get existing cart first
        cart = await cartService.getByStoreAndOwner(store._id, user._id);
        
        if (!cart || !cart._id) {
          // Create new cart if it doesn't exist
          const items: ICartItem[] = cartItems.map(item => ({
            productId: item.productId || '',
            qty: item.quantity,
            status: CartItemStatus.PENDING
          }));

          cart = await cartService.add({
            storeId: store._id,
            ownerId: user._id,
            name: 'Shopping Cart',
            items: items,
            metadata: {}
          });
        }
        cartId = cart._id || '';
        setCurrentCartId(cartId);
      } else {
        // Sync with backend to get latest cart items
        try {
          cart = await cartService.get(cartId);
        } catch (err) {
          console.error('[Cart] Error fetching cart for sync:', err);
          // Fallback to getting by store and owner
          cart = await cartService.getByStoreAndOwner(store._id, user._id);
          if (cart && cart._id) {
            cartId = cart._id;
            setCurrentCartId(cartId);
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
        // Save synced items to storage
        await saveCartToStorage(mappedItems, cartId);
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
      const errorMessage = getUserFriendlyErrorMessage(err);
      feedback.error(errorMessage || 'Failed to start shopping');
    } finally {
      setIsLoading(false);
    }
  };

  const updateItemStatus = useCallback((id: string, status: string) => {
    // Don't set loading state - it blocks UI interactions

    // Note: No validation here - users can mark items as 'available' even with quantity 0
    // Validation happens only when clicking "Proceed to Checkout"
    // Use functional update to get latest state - immediate UI update
    setShoppingItems(prevItems => {
      const item = prevItems.find(i => i.id === id);
      if (!item) {
        console.warn('[ShoppingMode] Item not found:', id);
        return prevItems;
      }
      
      const updatedItems = prevItems.map(shoppingItem =>
        shoppingItem.id === id ? { ...shoppingItem, status } : shoppingItem
      );
      
      // Update via API (non-blocking) - fire and forget
      if (currentCartId && item.productId) {
        const cartStatus = mapUIToCartStatus(status);
        cartService.updateItem(currentCartId, item.productId, {
          status: cartStatus
        }).catch((err: any) => {
          console.error('Error updating item status via API:', err);
          const errorMessage = getUserFriendlyErrorMessage(err);
          feedback.error(errorMessage || 'Failed to update item status');
        });
      }
      
      return updatedItems;
    });
  }, [currentCartId]);

  const updateTakenQuantity = useCallback((id: string, delta: number) => {
    // Don't set loading state - it blocks UI interactions

    // Use functional update to get latest state - immediate UI update
    setShoppingItems(prevItems => {
      const item = prevItems.find(i => i.id === id);
      if (!item) {
        console.warn('[ShoppingMode] Item not found for quantity update:', id);
        return prevItems;
      }

      const newTaken = Math.max(0, Math.min(item.quantity, (item.takenQuantity || 0) + delta));
      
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
          console.error('Error updating taken quantity via API:', err);
          const errorMessage = getUserFriendlyErrorMessage(err);
          feedback.error(errorMessage || 'Failed to update quantity');
        });
      }
      
      return updatedItems;
    });
  }, [currentCartId]);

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

  const getTotalCartItems = () => cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const saveHistory = async () => {
    // Prevent duplicate calls
    if (isSavingHistory) {
      return;
    }

    try {
      // Update UI immediately to show loading state
      setIsSavingHistory(true);

      // Use setTimeout to ensure UI updates first before async operations
      await new Promise(resolve => setTimeout(resolve, 0));

      if (!user?._id || !store?._id) {
        Alert.alert('Error', 'User or store information is missing');
        setIsSavingHistory(false);
        return;
      }

      // Get items that were taken
      const takenItems = getTakenItems();
      
      if (takenItems.length === 0) {
        Alert.alert('Info', 'No items were collected to save');
        setIsSavingHistory(false);
        return;
      }

      // Prepare purchase items from shopping items
      const purchaseItems: IPurchaseItem[] = takenItems.map(item => ({
        productId: item.productId,
        snapshot: {
          name: item.name,
          price: item.price,
          sku: item.sku || '',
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

      // Update cart: Remove only taken items, keep forgotten and not available items
      if (currentCartId) {
        try {
          // Get forgotten and not available items to keep in cart
          const forgottenItems = getForgottenItems();
          const notAvailableItems = getNotAvailableItems();
          
          // Remove only taken items from backend cart
          for (const takenItem of takenItems) {
            if (takenItem.productId) {
              try {
                await cartService.removeItem(currentCartId, takenItem.productId);
              } catch (removeErr) {
                console.error('[Cart] Error removing taken item:', removeErr);
              }
            }
          }
          
          // Ensure forgotten items have FORGOTTEN status in cart
          for (const forgottenItem of forgottenItems) {
            if (forgottenItem.productId) {
              try {
                await cartService.updateItem(currentCartId, forgottenItem.productId, {
                  status: CartItemStatus.FORGOTTEN,
                  qty: forgottenItem.quantity || forgottenItem.takenQuantity || 0
                });
              } catch (updateErr) {
                console.error('[Cart] Error updating forgotten item:', updateErr);
              }
            }
          }
          
          // Ensure not available items have appropriate status
          for (const notAvailableItem of notAvailableItems) {
            if (notAvailableItem.productId) {
              try {
                await cartService.updateItem(currentCartId, notAvailableItem.productId, {
                  status: CartItemStatus.PENDING, // Keep as PENDING so they can be retried
                  qty: notAvailableItem.quantity || 0
                });
              } catch (updateErr) {
                console.error('[Cart] Error updating not available item:', updateErr);
              }
            }
          }
          
          // Update cart metadata
          await cartService.update(currentCartId, {
            metadata: {
              lastSyncedAt: new Date(),
              purchaseId: purchase._id,
              // Don't mark as completed - keep cart active for forgotten/not available items
            }
          });
          
          // Update local cart items to reflect remaining items (forgotten + not available)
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
          // Continue even if update fails
        }
      }

      Alert.alert('Success', 'Purchase saved successfully!', [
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
      const errorMessage = getUserFriendlyErrorMessage(err);
      feedback.error(errorMessage || 'Failed to save purchase');
    } finally {
      setIsSavingHistory(false);
    }
  };

  const reorder = async () => {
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
      setCurrentCartId(null);
      // Clear cart from storage
      await clearCartFromStorage();
    } catch (err: any) {
      console.error('Error reordering:', err);
        // Still reset UI even if API fails
      isInShoppingModeRef.current = false;
      setCurrentScreen('create');
      setCartItems([]);
      setShoppingItems([]);
      setCurrentCartId(null);
      // Clear cart from storage even on error
      await clearCartFromStorage();
    } finally {
      setIsLoading(false);
    }
  };

  const retryLater = async () => {
    try {
      setIsLoading(true);

      // Mark forgotten items for retry
      const forgottenItems = getForgottenItems();
      const notAvailableItems = getNotAvailableItems();
      
      if (currentCartId) {
        // Mark forgotten items as FORGOTTEN status
        for (const item of forgottenItems) {
          if (item.productId) {
            await cartService.updateItem(currentCartId, item.productId, {
              status: CartItemStatus.FORGOTTEN,
              qty: item.quantity || item.takenQuantity || 0
            });
          }
        }
        
        // Keep not available items in cart with PENDING status (so they can be retried)
        for (const item of notAvailableItems) {
          if (item.productId) {
            await cartService.updateItem(currentCartId, item.productId, {
              status: CartItemStatus.PENDING,
              qty: item.quantity || 0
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
      const errorMessage = getUserFriendlyErrorMessage(err);
      feedback.error(errorMessage || 'Failed to mark items');
    } finally {
      setIsLoading(false);
    }
  };

  // Main render - using conditional rendering instead of function components
  if (showCartView) {
    const totalItems = getTotalCartItems();
    const totalProducts = cartItems.length;
    const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    return (
      <>
      <View style={styles.cartContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        
        {/* Header - Matching Dashboard/Inventory style */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <TouchableOpacity 
                style={styles.headerBackButton}
                onPress={() => setShowCartView(false)}
              >
                <ArrowLeft color="#FFFFFF" size={24} strokeWidth={2.5} />
              </TouchableOpacity>
              <View>
                <Text style={styles.headerTitle}>Shopping Cart</Text>
                <Text style={styles.headerSubtitle}>
                  {totalProducts} product{totalProducts !== 1 ? 's' : ''} • {totalItems} item{totalItems !== 1 ? 's' : ''}
                </Text>
              </View>
            </View>
          </View>
        </View>


        {cartItems.length > 0 ? (
          <>
            {/* Cart Summary Cards - Compact */}
            <View style={styles.cartSummaryContainer}>
              <View style={styles.cartSummaryCard}>
                <View style={[styles.cartSummaryIcon, { backgroundColor: '#EDE9FE' }]}>
                  <Package color="#8B5CF6" size={20} />
                </View>
                <Text style={styles.cartSummaryNumber}>{totalItems}</Text>
                <Text style={styles.cartSummaryLabel}>Total Items</Text>
              </View>
              
              <View style={styles.cartSummaryCard}>
                <View style={[styles.cartSummaryIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Grid3x3 color="#10B981" size={20} />
                </View>
                <Text style={styles.cartSummaryNumber}>{totalProducts}</Text>
                <Text style={styles.cartSummaryLabel}>Products</Text>
              </View>

              <View style={styles.cartSummaryCard}>
                <View style={[styles.cartSummaryIcon, { backgroundColor: '#FEE2E2' }]}>
                  <TrendingUp color="#EF4444" size={20} />
                </View>
                <Text style={styles.cartSummaryNumber}>${subtotal.toFixed(2)}</Text>
                <Text style={styles.cartSummaryLabel}>Subtotal</Text>
              </View>
            </View>

            {/* Cart Items List */}
            <ScrollView 
              style={styles.cartScrollView}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.cartScrollContent}
              refreshControl={
                <RefreshControl 
                  refreshing={isRefreshing} 
                  onRefresh={() => {
                setItemsToShow(18);
                fetchAllProducts(true);
              }} 
                  colors={['#7C3AED']}
                  tintColor="#7C3AED"
                />
              }
            >
              {/* Cart Items - Compact Design */}
              {cartItems.map((item) => (
                <View key={item.id} style={styles.cartItemNew}>
                  <View style={styles.cartItemHeader}>
                    <View style={styles.cartItemIconContainer}>
                      <Package color="#8B5CF6" size={24} />
                    </View>
                    <View style={styles.cartItemInfo}>
                      <Text style={styles.cartItemNameNew}>{item.name}</Text>
                      <Text style={styles.cartItemCategory}>{item.category}</Text>
                    </View>
                    <TouchableOpacity 
                      onPress={() => removeFromCart(item.productId || item.id)}
                      style={styles.cartRemoveButton}
                    >
                      <X color="#EF4444" size={20} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.cartItemFooter}>
                    <View style={styles.cartPriceContainer}>
                      <Text style={styles.cartPriceLabel}>${item.price}</Text>
                      <Text style={styles.cartPerUnit}>per unit</Text>
                    </View>

                    <View style={styles.cartQuantityContainer}>
                      <TouchableOpacity 
                        onPress={() => updateCartQuantity(item.productId || item.id, -1)}
                        style={styles.cartQuantityButton}
                      >
                        <Minus color="#8B5CF6" size={16} />
                      </TouchableOpacity>
                      <Text style={styles.cartQuantityText}>{item.quantity}</Text>
                      <TouchableOpacity 
                        onPress={() => updateCartQuantity(item.productId || item.id, 1)}
                        style={styles.cartQuantityButton}
                      >
                        <Plus color="#8B5CF6" size={16} />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.cartSubtotalContainer}>
                      <Text style={styles.cartSubtotalLabel}>Subtotal</Text>
                      <Text style={styles.cartSubtotalPrice}>${(item.price * item.quantity).toFixed(2)}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>

            {/* Fixed Bottom Button */}
            <View style={styles.cartFooter}>
              <TouchableOpacity 
                style={[styles.startShoppingBtn, isLoading && { opacity: 0.6 }]}
                onPress={startShopping}
                disabled={isLoading}
              >
                <View style={styles.startShoppingBtnContent}>
                  {isLoading ? (
                    <>
                      <ActivityIndicator size="small" color="#FFF" style={{ marginRight: 8 }} />
                      <Text style={styles.startShoppingBtnText}>Creating Cart...</Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.startShoppingBtnText}>Start Shopping</Text>
                      <Text style={styles.startShoppingBtnSubtext}>{totalProducts} products ready</Text>
                    </>
                  )}
                </View>
                {!isLoading && <ChevronRight color="#FFF" size={24} />}
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.emptyCartContainer}>
            <View style={styles.emptyCartIconContainer}>
              <View style={styles.emptyCartIconCircle}>
                <ShoppingCart color="#7C3AED" size={48} />
              </View>
              <View style={styles.emptyCartDots}>
                <View style={[styles.emptyCartDot, { backgroundColor: '#7C3AED' }]} />
                <View style={[styles.emptyCartDot, { backgroundColor: '#A78BFA' }]} />
                <View style={[styles.emptyCartDot, { backgroundColor: '#C4B5FD' }]} />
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
                    setItemsToShow(18);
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
                      setItemsToShow(18);
                      isLoadingMoreRef.current = false;
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>
                      {cat}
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
                  setItemsToShow(18);
                  isLoadingMoreRef.current = false;
                }}
              >
                <Text style={styles.resetButtonText}>Reset</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.applyButton}
                onPress={() => {
                  setItemsToShow(18);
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
  }

  // Create Cart Screen
  if (currentScreen === 'create') {
    // Show loading state while auth is loading
    if (authLoading) {
      return (
        <View style={styles.container}>
          <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <Text style={styles.headerTitle}>Self Cart</Text>
                <Text style={styles.headerSubtitle}>Loading cart...</Text>
              </View>
            </View>
          </View>
          <View style={[styles.emptyState, { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={[styles.emptyStateTitle, { marginTop: 16 }]}>
              Loading cart...
            </Text>
            <Text style={styles.emptyStateSubtitle}>
              Please wait while we load your cart information.
            </Text>
          </View>
        </View>
      );
    }

    // Show loading state while auth is being checked
    if (authLoading) {
      return <LoadingScreen message="Loading cart..." />;
    }

    // Show error state if user or store is not available (only after loading is complete)
    if (!user || !store) {
      return (
        <View style={styles.container}>
          <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <Text style={styles.headerTitle}>Self Cart</Text>
                <Text style={styles.headerSubtitle}>Authentication required</Text>
              </View>
            </View>
          </View>
          <View style={[styles.emptyState, { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
            <AlertCircle color="#EF4444" size={64} />
            <Text style={[styles.emptyStateTitle, { marginTop: 16 }]}>
              {!user ? 'Please log in' : 'Store not found'}
            </Text>
            <Text style={styles.emptyStateSubtitle}>
              {!user 
                ? 'You need to be logged in to use the cart feature.'
                : 'Please set up a store to start using the cart feature.'}
            </Text>
          </View>
        </View>
      );
    }

    // Show setup message if store is not verified
    if (!store.verified) {
      return (
        <View style={styles.container}>
          <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <Text style={styles.headerTitle}>Self Cart</Text>
                <Text style={styles.headerSubtitle}>Store setup required</Text>
              </View>
            </View>
          </View>
          <View style={[styles.emptyState, { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
            <AlertCircle color="#F59E0B" size={64} />
            <Text style={[styles.emptyStateTitle, { marginTop: 16 }]}>
              Store Needs to be Setup
            </Text>
            <Text style={styles.emptyStateSubtitle}>
              Your store setup is pending admin approval. Once your store is verified and approved by the admin, you'll be able to use the cart feature.
            </Text>
            <TouchableOpacity
              style={[styles.emptyStateButton, { marginTop: 24 }]}
              onPress={() => navigation.navigate('store-setup' as any)}
            >
              <Text style={styles.emptyStateButtonText}>Go to Store Setup</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerTitle}>Self Cart</Text>
              <Text style={styles.headerSubtitle}>
                {isLoading && allProducts.length === 0 
                  ? 'Loading products...' 
                  : `${allProducts.length} products available`}
              </Text>
            </View>
            <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={handleClearSearch}
          >
            <Package color="#FFF" size={24} />
          </TouchableOpacity>
          </View>
        </View>

      {/* Search and Filter Bar - Outside ScrollView to prevent re-renders */}
      <View style={styles.searchSection} collapsable={false}>
        <View style={styles.searchContainer} collapsable={false}>
          <Search color="#9CA3AF" size={20} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products or SKU..."
            placeholderTextColor="#9CA3AF"
            value={searchInputValue}
            onChangeText={handleSearchChange}
            blurOnSubmit={false}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
        </View>

        <View style={styles.actionRow} collapsable={false}>
          <TouchableOpacity 
            style={styles.filterButton}
            onPress={() => setFilterVisible(true)}
          >
            <Filter color="#7C3AED" size={20} />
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
              <Grid3x3 color={viewMode === 'grid' ? '#FFFFFF' : '#6B7280'} size={20} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.viewButton, viewMode === 'list' && styles.viewButtonActive]}
              onPress={() => setViewMode('list')}
            >
              <List color={viewMode === 'list' ? '#FFFFFF' : '#6B7280'} size={20} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView 
        ref={scrollViewRef}
        style={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContentContainer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        removeClippedSubviews={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onContentSizeChange={handleContentSizeChange}
        refreshControl={
          <RefreshControl 
            refreshing={isRefreshing} 
            onRefresh={() => {
              setItemsToShow(18);
              fetchAllProducts(true);
            }} 
            colors={['#7C3AED']}
            tintColor="#7C3AED"
          />
        }
      >
        {/* Catalog Section */}
        <View style={styles.section}>
          <Text style={styles.catalogTitle}>Available Products</Text>
          
          {/* Loading State */}
          {isLoading && allProducts.length === 0 ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#7C3AED" />
              <Text style={styles.loadingText}>Loading products...</Text>
            </View>
          ) : availableProducts.length === 0 && allProducts.length === 0 ? (
            <View style={styles.emptyState}>
              <Package color="#9CA3AF" size={48} />
              <Text style={styles.emptyStateTitle}>No Products Available</Text>
              <Text style={styles.emptyStateSubtitle}>
                No products found in the catalog
              </Text>
            </View>
          ) : availableProducts.length === 0 ? (
            <View style={styles.emptyState}>
              <Package color="#9CA3AF" size={48} />
              <Text style={styles.emptyStateTitle}>No Products Found</Text>
              <Text style={styles.emptyStateSubtitle}>
                Try adjusting your filters or search query
              </Text>
            </View>
          ) : (
            <>
              {/* Grid View */}
              {viewMode === 'grid' && (
                <View style={styles.catalogGrid}>
                  {availableProducts.map(item => (
                    <View key={item.productId || item.id} style={styles.productCardGrid}>
                      <View style={styles.productImagePlaceholder}>
                        <Text style={{ fontSize: 48 }}>📦</Text>
                      </View>
                      <View style={styles.productInfo}>
                        <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                        <Text style={styles.productCategory}>{item.category || 'Uncategorized'}</Text>
                        <View style={styles.productFooter}>
                          <Text style={styles.productPrice}>${item.price || 0}</Text>
                          <TouchableOpacity 
                            style={styles.addToCartBtn}
                            onPress={() => addToCart(item)}
                            disabled={isLoading}
                          >
                            <Plus color="#FFF" size={18} />
                          </TouchableOpacity>
                        </View>
                        {/* {item.quantity !== undefined && (
                          <Text style={styles.stockInfo}>
                            Stock: {item.quantity} {item.status === 'low_stock' && '⚠️'}
                          </Text>
                        )} */}
                      </View>
                    </View>
                  ))}
                </View>
              )}
              
              {/* List View */}
              {viewMode === 'list' && (
                <View style={styles.catalogList}>
                  {availableProducts.map(item => (
                    <View key={item.productId || item.id} style={styles.productCardList}>
                      <View style={styles.productImagePlaceholderList}>
                        <Text style={{ fontSize: 40 }}>📦</Text>
                      </View>
                      <View style={styles.productInfoList}>
                        <Text style={styles.productNameList}>{item.name}</Text>
                        <Text style={styles.productCategoryList}>
                          {item.category || 'Uncategorized'} {item.sku && `• ${item.sku}`}
                        </Text>
                        <Text style={styles.productPriceList}>${item.price || 0}</Text>
                        {/* {item.quantity !== undefined && (
                          <Text style={styles.stockInfoList}>
                            Stock: {item.quantity} {item.status === 'low_stock' && '⚠️ Low Stock'}
                          </Text>
                        )} */}
                      
                      </View>
                      
                      <TouchableOpacity 
                        style={[styles.addToCartBtnList, (isLoading || item.status === 'out_of_stock') && { opacity: 0.5 }]}
                        onPress={() => addToCart(item)}
                        disabled={isLoading}
                      >
                        <Plus color="#FFF" size={20} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </>
          )}

        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Cart Button */}
      <TouchableOpacity 
        style={styles.floatingCartButton}
        onPress={() => setShowCartView(true)}
        activeOpacity={0.9}
      >
        <ShoppingCart color="#FFF" size={28} strokeWidth={2.5} />
        {cartItems.length > 0 && (
          <View style={styles.floatingCartBadge}>
            <Text style={styles.floatingCartBadgeText}>{getTotalCartItems()}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>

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
                    setItemsToShow(18);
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
                      setItemsToShow(18);
                      isLoadingMoreRef.current = false;
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>
                      {cat}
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
                  setItemsToShow(18);
                  isLoadingMoreRef.current = false;
                }}
              >
                <Text style={styles.resetButtonText}>Reset</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.applyButton}
                onPress={() => {
                  setItemsToShow(18);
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
  }

  // Shopping Mode Screen
  if (currentScreen === 'shopping') {
    // Set shopping mode flag when component mounts
    useEffect(() => {
      isInShoppingModeRef.current = true;
      return () => {
        // Reset flag when component unmounts
        isInShoppingModeRef.current = false;
      };
    }, []);
    
    // Memoize calculations to prevent expensive recalculations on every render
    const { totalItems, checkedItems, progress } = useMemo(() => {
      const total = shoppingItems.reduce((sum, item) => sum + (item.takenQuantity || 0), 0);
      const checked = shoppingItems.filter(item => item.status !== 'unmarked').length;
      const prog = shoppingItems.length > 0 ? (checked / shoppingItems.length) * 100 : 0;
      return { totalItems: total, checkedItems: checked, progress: prog };
    }, [shoppingItems]);

    return (
      <>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => {
                // Reset shopping mode flag when leaving shopping mode
                isInShoppingModeRef.current = false;
                setCurrentScreen('create');
              }}
            >
              <ArrowLeft color="#FFF" size={24} />
            </TouchableOpacity>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>Shopping Mode</Text>
            </View>
          </View>
          
          {/* Progress Bar - Inside Header */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{checkedItems}/{shoppingItems.length} checked • {totalItems} collected</Text>
          </View>
        </View>

        <ScrollView 
          style={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContentContainer}
        >
          {shoppingItems.map(item => (
            <View key={item.id} style={styles.shoppingItem}>
              <View style={styles.shoppingItemHeader}>
                <View style={styles.shoppingItemLeft}>
                  <View style={styles.shoppingItemIcon}>
                    <Package color="#7C3AED" size={28} />
                  </View>
                  <View style={styles.shoppingItemInfo}>
                    <Text style={styles.shoppingItemName}>{item.name}</Text>
                    <Text style={styles.shoppingItemMeta}>{item.category}</Text>
                    <Text style={styles.shoppingItemQty}>Need: {item.quantity} units</Text>
                  </View>
                </View>
                
                {/* Status Badge */}
                <View style={styles.statusBadgeContainer}>
                  {item.status === 'available' && (
                    <View style={styles.statusBadgeGreen}>
                      <Check color="#10B981" size={16} />
                    </View>
                  )}
                  {item.status === 'notAvailable' && (
                    <View style={styles.statusBadgeRed}>
                      <X color="#EF4444" size={16} />
                    </View>
                  )}
                  {item.status === 'unmarked' && (
                    <View style={styles.statusBadgeGray}>
                      <AlertCircle color="#9CA3AF" size={16} />
                    </View>
                  )}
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
                  <Check color={item.status === 'available' ? '#FFF' : '#10B981'} size={18} />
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
                  <X color={item.status === 'notAvailable' ? '#FFF' : '#EF4444'} size={18} />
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
                      <Minus color="#7C3AED" size={16} />
                    </TouchableOpacity>
                    <Text style={styles.quantityValue}>{item.takenQuantity}</Text>
                    <TouchableOpacity 
                      style={styles.quantityBtn}
                      onPress={() => updateTakenQuantity(item.id, 1)}
                    >
                      <Plus color="#7C3AED" size={16} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          ))}

          <View style={{ height: 180 }} />
        </ScrollView>

        {/* Bottom Summary Panel */}
        <View style={styles.bottomPanel}>
          <View style={styles.summaryStats}>
            <View style={styles.statItem}>
              <Package color="#7C3AED" size={24} />
              <Text style={styles.statValue}>{totalItems}</Text>
              <Text style={styles.statLabel}>Collected</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <TrendingUp color="#10B981" size={24} />
              <Text style={styles.statValue}>{Math.round(progress)}%</Text>
              <Text style={styles.statLabel}>Progress</Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.checkoutBtn}
            onPress={proceedToCheckout}
          >
            <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
            <ChevronRight color="#FFF" size={24} />
          </TouchableOpacity>
        </View>
      </View>
      </>
    );
  }

  // Checkout Summary Screen
  if (currentScreen === 'checkout') {
    const takenItems = getTakenItems();
    const notAvailableItems = getNotAvailableItems();
    const forgottenItems = getForgottenItems();

    return (
      <>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => setCurrentScreen('shopping')}
            >
              <ArrowLeft color="#FFF" size={24} />
            </TouchableOpacity>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>Checkout Summary</Text>
            </View>
          </View>
        </View>

        <ScrollView 
          style={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContentContainer}
        >
          {/* Summary Cards */}
          <View style={styles.summaryCardsContainer}>
            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#D1FAE5' }]}>
                <Check color="#10B981" size={24} />
              </View>
              <Text style={styles.summaryCardValue}>{takenItems.length}</Text>
              <Text style={styles.summaryCardLabel}>Items Taken</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#FEE2E2' }]}>
                <X color="#EF4444" size={24} />
              </View>
              <Text style={styles.summaryCardValue}>{notAvailableItems.length}</Text>
              <Text style={styles.summaryCardLabel}>Not Available</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#FEF3C7' }]}>
                <AlertCircle color="#F59E0B" size={24} />
              </View>
              <Text style={styles.summaryCardValue}>{forgottenItems.length}</Text>
              <Text style={styles.summaryCardLabel}>Forgotten</Text>
            </View>
          </View>

          {/* Taken Items Section */}
          {takenItems.length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.checkoutSectionHeader}>
                <View style={[styles.checkoutSectionIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Check color="#10B981" size={20} />
                </View>
                <Text style={styles.checkoutSectionTitle}>Taken Items</Text>
              </View>
              {takenItems.map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={[styles.checkoutItemDot, { backgroundColor: '#10B981' }]} />
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{item.name}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category}</Text>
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
          {notAvailableItems.length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.checkoutSectionHeader}>
                <View style={[styles.checkoutSectionIcon, { backgroundColor: '#FEE2E2' }]}>
                  <X color="#EF4444" size={20} />
                </View>
                <Text style={styles.checkoutSectionTitle}>Not Available</Text>
              </View>
              {notAvailableItems.map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={[styles.checkoutItemDot, { backgroundColor: '#EF4444' }]} />
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{item.name}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category}</Text>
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
          {forgottenItems.length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.checkoutSectionHeader}>
                <View style={[styles.checkoutSectionIcon, { backgroundColor: '#FEF3C7' }]}>
                  <AlertCircle color="#F59E0B" size={20} />
                </View>
                <Text style={styles.checkoutSectionTitle}>Forgotten Items</Text>
              </View>
              {forgottenItems.map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={[styles.checkoutItemDot, { backgroundColor: '#F59E0B' }]} />
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{item.name}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category}</Text>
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
            style={[styles.actionBtn, isSavingHistory && styles.actionBtnDisabled]}
            onPress={saveHistory}
            disabled={isSavingHistory}
          >
            <View style={styles.actionBtnIcon}>
              {isSavingHistory ? (
                <ActivityIndicator color="#7C3AED" size={20} />
              ) : (
                <Package color="#7C3AED" size={20} />
              )}
            </View>
            <Text style={styles.actionBtnText}>
              {isSavingHistory ? 'Saving...' : 'Save History'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={reorder}
          >
            <View style={styles.actionBtnIcon}>
              <ShoppingCart color="#7C3AED" size={20} />
            </View>
            <Text style={styles.actionBtnText}>Reorder</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={retryLater}
          >
            <View style={styles.actionBtnIcon}>
              <Clock color="#7C3AED" size={20} />
            </View>
            <Text style={styles.actionBtnText}>Retry Later</Text>
          </TouchableOpacity>
        </View>
      </View>
      </>
    );
  }

  // Default fallback - should not reach here normally
  return (
    <>
      <View style={styles.container}>
        <LoadingScreen message="Loading..." />
      </View>
      </>
  );
};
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
                    setItemsToShow(18);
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
                      setItemsToShow(18); // Reset to initial items when category changes
                      isLoadingMoreRef.current = false;
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>
                      {cat}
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
                  setItemsToShow(18);
                  isLoadingMoreRef.current = false;
                }}
              >
                <Text style={styles.resetButtonText}>Reset</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.applyButton}
                onPress={() => {
                  setItemsToShow(18);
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



export default SelfCartSystem;