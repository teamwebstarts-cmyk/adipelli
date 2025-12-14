import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  Bell,
  User,
  Package,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  Archive,
  TrendingDown,
  Tag,
  ArrowUpRight,
  X,
  MoreVertical,
  Plus,
} from 'lucide-react-native';
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

import { inventoryService, storeService, cartService, productService } from '../../services';
import { IInventory, InventoryStatus } from '@adipeli/shared-types/src/inventory';
import { IStore } from '@adipeli/shared-types/src/store';
import { ICart, CartItemStatus } from '@adipeli/shared-types/src/cart';
import { IProduct } from '@adipeli/shared-types/src/product';
import { useAuth } from '../../hooks/useAuth';
import { useFeedback, handleApiError } from '../../components/FeedbackSystem';
import { InlineLoader } from '../../components/LoadingIndicator';
import { styles } from './styles';

export default function SellerDashboard() {
  const feedback = useFeedback();
  const navigation = useNavigation<NavProp>();
  const { user, store: authStore, isLoading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Dashboard data
  const [inventoryItems, setInventoryItems] = useState<IInventory[]>([]);
  const [store, setStore] = useState<IStore | null>(null);
  const [carts, setCarts] = useState<ICart[]>([]);
  const [newProducts, setNewProducts] = useState<IProduct[]>([]);
  const [showAllProductsModal, setShowAllProductsModal] = useState(false);
  const [selectedProductDropdown, setSelectedProductDropdown] = useState<string | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);

  // Fetch dashboard data
  const fetchDashboardData = async (isRefresh = false) => {
    // Use authStore if available, otherwise use store from API
    const currentStore = authStore || store;
    
    if (!currentStore?._id) {
      setIsRefreshing(false);
      setInventoryItems([]);
      setCarts([]);
      return;
    }

    try {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      console.log('[Dashboard] Fetching data for storeId:', currentStore._id);

      // Fetch inventory data - get single inventory for store
      try {
        const inventory = await inventoryService.getByStore(currentStore._id);
        setInventoryItems(inventory ? [inventory] : []);
        console.log('[Dashboard] Loaded inventory with', inventory?.products?.length || 0, 'products');
      } catch (inventoryErr: any) {
        // If inventory doesn't exist yet, that's OK - just set empty array
        console.log('[Dashboard] No inventory found for store:', inventoryErr?.message);
        setInventoryItems([]);
      }

      // Use authStore if available, otherwise fetch from API
      if (authStore) {
        setStore(authStore);
      } else {
        // Fetch store data (optional - may fail if no stores exist)
        try {
          const stores = await storeService.find({ ownerId: user?._id });
          if (stores && stores.length > 0) {
            setStore(stores[0]); // Use first store
            console.log('[Dashboard] Loaded store:', stores[0].name);
          }
        } catch (storeErr) {
          console.log('[Dashboard] No stores found or error fetching stores');
        }
      }

      // Fetch shopping cart and update badge count
      if (user?._id) {
        try {
          // Get shopping cart for this user and store
          const shoppingCart = await cartService.getByStoreAndOwner(currentStore._id, user._id);
          if (shoppingCart) {
            // Calculate total items count
            const totalItems = shoppingCart.items?.reduce((sum, item) => sum + (item.qty || 0), 0) || 0;
            
            // Update navigation params to refresh badge count
            try {
              (navigation as any).setParams({ cartBadgeCount: totalItems });
            } catch (navErr) {
              console.log('[Dashboard] Navigation params update skipped:', navErr);
            }
            
            setCarts([shoppingCart]);
            console.log('[Dashboard] Loaded shopping cart with', totalItems, 'items');
          } else {
            setCarts([]);
            // Set badge to 0 if no cart exists
            try {
              (navigation as any).setParams({ cartBadgeCount: 0 });
            } catch (navErr) {
              console.log('[Dashboard] Navigation params update skipped:', navErr);
            }
          }
        } catch (cartErr) {
          console.log('[Dashboard] No carts found or error fetching carts:', cartErr);
          setCarts([]);
          // Set badge to 0 on error
          try {
            (navigation as any).setParams({ cartBadgeCount: 0 });
          } catch (navErr) {
            console.log('[Dashboard] Navigation params update skipped:', navErr);
          }
        }
      } else {
        setCarts([]);
        // Set badge to 0 if no user
        try {
          (navigation as any).setParams({ cartBadgeCount: 0 });
        } catch (navErr) {
          console.log('[Dashboard] Navigation params update skipped:', navErr);
        }
      }

      // Fetch new products (tag = "new")
      try {
        const fetchedNewProducts = await productService.find({ tag: 'new' });
        setNewProducts(fetchedNewProducts || []);
        console.log('[Dashboard] Loaded', fetchedNewProducts?.length || 0, 'new products');
      } catch (productErr) {
        console.log('[Dashboard] Error fetching new products:', productErr);
        setNewProducts([]);
      }

    } catch (err: any) {
      console.error('[Dashboard] Error fetching data:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load dashboard');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const hasLoadedDataRef = useRef(false);
  const lastStoreIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Fetch data when store is available (only on initial load or store change)
    const currentStoreId = authStore?._id || store?._id;
    if (currentStoreId && currentStoreId !== lastStoreIdRef.current) {
      lastStoreIdRef.current = currentStoreId;
      hasLoadedDataRef.current = false;
      // Delay to show UI first
      setTimeout(() => {
        fetchDashboardData();
        hasLoadedDataRef.current = true;
      }, 100);
    }
  }, [authStore?._id, user?._id]);

  const onRefresh = () => {
    fetchDashboardData(true);
  };

  // Calculate inventory stats from real data
  const calculateStats = useCallback(() => {
    // Get the single inventory document (should be one per store)
    const inventory = inventoryItems.length > 0 ? inventoryItems[0] : null;
    
    if (!inventory || !inventory.products || inventory.products.length === 0) {
      return {
        totalProducts: 0,
        outOfStock: 0,
        lowStock: 0,
        inStock: 0,
        categories: 0,
        totalCarts: carts.length || 0,
      };
    }

    // Count products by status from the products array
    const products = inventory.products;
    const totalProducts = products.length;
    
    let outOfStock = 0;
    let lowStock = 0;
    let inStock = 0;
    
    // Get unique categories from populated product data
    // Count both from category field and tags (since some categories like Electronics/Fashion/Sports are stored in tags)
    const categories = new Set<string>();
    
    products.forEach((invProduct: any) => {
      // Check status from inventory product (handle both enum and string values)
      const status = invProduct.status || InventoryStatus.IN_STOCK;
      const statusStr = typeof status === 'string' ? status : status.toString();
      
      // Count by status (case-insensitive comparison)
      if (statusStr === InventoryStatus.OUT_OF_STOCK || statusStr.toLowerCase() === 'out_of_stock') {
        outOfStock++;
      } else if (statusStr === InventoryStatus.LOW_STOCK || statusStr.toLowerCase() === 'low_stock') {
        lowStock++;
      } else if (statusStr === InventoryStatus.IN_STOCK || statusStr.toLowerCase() === 'in_stock') {
        inStock++;
      } else {
        // Default to in_stock if status is unknown
        inStock++;
      }
      
      // Get category from populated product data
      const product = invProduct.productId;
      if (product) {
        // Handle both populated object and ObjectId string
        if (typeof product === 'object' && product !== null) {
          // Product is populated - get category from category field
          const categoryValue = product.category ? String(product.category) : null;
          
          // If category is "Others", use tags to identify the actual category
          // (Electronics, Fashion, Sports are stored in tags when category is "Others")
          if (categoryValue === 'Others' && product.tags && Array.isArray(product.tags) && product.tags.length > 0) {
            // Use tags to identify the actual category name
            product.tags.forEach((tag: string) => {
              if (tag && typeof tag === 'string' && tag.trim()) {
                // Capitalize first letter to match category names (electronics -> Electronics)
                const capitalizedTag = tag.charAt(0).toUpperCase() + tag.slice(1).toLowerCase();
                categories.add(capitalizedTag);
              }
            });
          } else if (categoryValue && categoryValue !== 'Others') {
            // Use the actual category value if it's not "Others"
            categories.add(categoryValue);
          } else if (categoryValue === 'Others' && (!product.tags || product.tags.length === 0)) {
            // If category is "Others" but no tags, count it as "Others"
            categories.add('Others');
          }
        } else if (typeof product === 'string') {
          // Product is just an ID - we can't get category without fetching
          // This shouldn't happen if backend populates correctly, but handle it
          console.warn('[Dashboard] Product not populated:', product);
        }
      }
    });

    console.log('[Dashboard] Stats calculated:', {
      totalProducts,
      outOfStock,
      lowStock,
      inStock,
      categories: categories.size,
      totalCarts: carts.length,
    });

    return {
      totalProducts,
      outOfStock,
      lowStock,
      inStock,
      categories: categories.size || 0,
      totalCarts: carts.length || 0,
    };
  }, [inventoryItems, carts]);

  // Memoize stats to prevent unnecessary recalculations
  const stats = useMemo(() => calculateStats(), [inventoryItems, carts]);

  // Update navigation params with alert badge count (out of stock + low stock)
  // Use ref to track previous value and only update when it changes
  const prevAlertCountRef = useRef<number | null>(null);
  
  useFocusEffect(
    useCallback(() => {
      const alertCount = stats.outOfStock + stats.lowStock;
      
      // Only update if the count actually changed
      if (prevAlertCountRef.current !== alertCount) {
        prevAlertCountRef.current = alertCount;
        try {
          (navigation as any).setParams({ badgeCount: alertCount });
        } catch (error) {
          // Ignore errors if navigation is not ready
          console.log('[Dashboard] Navigation params update skipped:', error);
        }
      }
      
      // Cleanup function
      return () => {
        // Optional: Reset on blur if needed
      };
    }, [stats.outOfStock, stats.lowStock, navigation])
  );

  // Handle adding product to inventory
  const handleAddToInventory = async (product: IProduct) => {
    if (!user?._id || !authStore?._id) {
      Alert.alert('Error', 'Please log in and ensure you have a store set up.');
      return;
    }

    try {
      setIsAddingProduct(true);

      // Add product to inventory with default quantity of 1
      await inventoryService.add({
        storeId: authStore._id,
        productId: product._id,
        quantity: 1,
        thresholdLow: 5,
      });

      Alert.alert('Success', `${product.name} has been added to your inventory!`);
      
      // Refresh inventory data
      const inventory = await inventoryService.getByStore(authStore._id);
      setInventoryItems(inventory ? [inventory] : []);
    } catch (err: any) {
      console.error('[Dashboard] Error adding to inventory:', err);
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to add product to inventory';
      Alert.alert('Error', errorMessage);
    } finally {
      setIsAddingProduct(false);
    }
  };

  // Handle adding product to cart
  const handleAddToCart = async (product: IProduct) => {
    if (!user?._id || !authStore?._id) {
      Alert.alert('Error', 'Please log in and ensure you have a store set up.');
      return;
    }

    try {
      setIsAddingProduct(true);

      // Get or create shopping cart
      let cart = await cartService.getByStoreAndOwner(authStore._id, user._id);
      
      if (!cart || !cart._id) {
        cart = await cartService.add({
          storeId: authStore._id,
          ownerId: user._id,
          name: 'Shopping Cart',
          items: [],
          metadata: {},
        });
      }

      const cartId = cart._id || '';
      
      // Check if product already in cart
      const existingItem = cart.items?.find((item: any) => 
        (item.productId?._id || item.productId) === product._id
      );

      if (existingItem) {
        // Update quantity
        await cartService.updateItem(cartId, product._id, {
          qty: (existingItem.qty || 1) + 1,
        });
      } else {
        // Add new item
        await cartService.addItem(cartId, {
          productId: product._id,
          qty: 1,
          status: CartItemStatus.PENDING,
        });
      }

      // Refresh cart data to update badge count
      const updatedCart = await cartService.getByStoreAndOwner(authStore._id, user._id);
      if (updatedCart) {
        // Calculate total items count
        const totalItems = updatedCart.items?.reduce((sum, item) => sum + (item.qty || 0), 0) || 0;
        
        // Update navigation params to refresh badge count
        navigation.setParams({
          cartBadgeCount: totalItems,
        } as any);
      }

      Alert.alert('Success', `${product.name} has been added to your cart!`);
    } catch (err: any) {
      console.error('[Dashboard] Error adding to cart:', err);
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to add product to cart';
      Alert.alert('Error', errorMessage);
    } finally {
      setIsAddingProduct(false);
    }
  };
  
  // Dynamic inventory stats from real data - all 4 cards are now fully dynamic
  const inventoryStats = [
    { 
      label: 'Total Products', 
      value: stats.totalProducts.toString(), 
      trend: stats.totalProducts > 0 
        ? (stats.inStock > 0 ? `${stats.inStock} In Stock` : `${stats.totalProducts} Total`)
        : 'No Products',
      icon: Package, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
    { 
      label: 'Out of Stock', 
      value: stats.outOfStock.toString(), 
      trend: stats.outOfStock > 0 
        ? `${stats.outOfStock} Critical` 
        : 'All Stocked',
      icon: AlertTriangle, 
      color: stats.outOfStock > 0 ? '#EF4444' : '#10B981',
      lightBg: stats.outOfStock > 0 ? '#FEE2E2' : '#D1FAE5',
    },
    { 
      label: 'Low Stock', 
      value: stats.lowStock.toString(), 
      trend: stats.lowStock > 0 
        ? `${stats.lowStock} Need Restock` 
        : 'Healthy',
      icon: TrendingDown, 
      color: stats.lowStock > 0 ? '#F59E0B' : '#10B981',
      lightBg: stats.lowStock > 0 ? '#FEF3C7' : '#D1FAE5',
    },
    { 
      label: 'Categories', 
      value: stats.categories.toString(), 
      trend: stats.categories > 0 
        ? `${stats.categories} Active` 
        : 'No Categories',
      icon: Archive, 
      color: stats.categories > 0 ? '#7C3AED' : '#9CA3AF',
      lightBg: stats.categories > 0 ? '#F3E8FF' : '#F3F4F6',
    },
  ];

  const quickActions = [
    { 
      label: 'Manage Inventory', 
      description: 'Update stock levels',
      icon: Package, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
    { 
      label: 'Manage Cart', 
      description: 'View active carts',
      icon: ShoppingCart, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
    { 
      label: 'View Purchases', 
      description: 'Track order history',
      icon: TrendingUp, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
  ];

  // Show loading state while auth is being checked
  if (authLoading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Dashboard</Text>
            <Text style={styles.headerSubtitle}>Loading...</Text>
          </View>
        </View>
        <View style={[styles.emptyState, { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={[styles.emptyStateTitle, { marginTop: 16 }]}>Loading dashboard...</Text>
        </View>
      </View>
    );
  }

  // Show error state if user is not available (only after loading is complete)
  if (!user) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Dashboard</Text>
            <Text style={styles.headerSubtitle}>Authentication required</Text>
          </View>
        </View>
        <View style={[styles.emptyState, { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
          <AlertTriangle color="#EF4444" size={64} />
          <Text style={[styles.emptyStateTitle, { marginTop: 16 }]}>Please log in</Text>
          <Text style={styles.emptyStateSubtitle}>
            You need to be logged in to view the dashboard.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        {/* Purple Header with Rounded Bottom */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Dashboard</Text>
            <Text style={styles.headerSubtitle}>
              {store ? store.name : 'My Store'}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              style={styles.notificationBtn}
              onPress={() => navigation.navigate("AppTabs", { screen: "alerts" })}
            >
              <Bell size={22} color="#FFFFFF" strokeWidth={2} />
              {(stats.outOfStock > 0 || stats.lowStock > 0) && (
                <View style={styles.notificationDot} />
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileBtn} onPress={() => navigation.navigate("AppTabs", { screen: "profile" })}>
              <User size={20} color="#7C3AED" strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Error Banner */}
        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
            <TouchableOpacity onPress={() => fetchDashboardData()}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={['#7C3AED']} />
          }
          onScrollBeginDrag={() => setSelectedProductDropdown(null)}
        >
          {/* Show inline loader at top if loading */}
          {isLoading && (
            <InlineLoader message="Loading dashboard data..." />
          )}
          
          {/* Inventory Overview */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Inventory Overview</Text>
            
            <View style={styles.statsGrid}>
              {inventoryStats.map((stat, index) => {
                const IconComponent = stat.icon;
                return (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.statCard}
                    activeOpacity={0.7}
                  >
                    <View style={styles.statTop}>
                      <View style={[styles.iconWrapper, { backgroundColor: stat.lightBg }]}>
                        <IconComponent size={22} color={stat.color} strokeWidth={2} />
                      </View>
                    </View>
                    
                    <Text style={styles.statValue}>{stat.value}</Text>
                    <Text style={styles.statLabel}>{stat.label}</Text>
                    
                    <View style={styles.statFooter}>
                      <Text style={[styles.statTrend, { color: stat.color }]}>
                        {stat.trend}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* New Products Arrived */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <View style={styles.newBadge}>
                  <Tag size={14} color="#FFFFFF" strokeWidth={2.5} />
                  <Text style={styles.newBadgeText}>NEW</Text>
                </View>
                <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>New Products Arrived</Text>
              </View>
              {newProducts.length > 4 && (
                <TouchableOpacity
                  onPress={() => setShowAllProductsModal(true)}
                  style={styles.viewAllButton}
                >
                  <Text style={styles.viewAllButtonText}>View All</Text>
                  <ChevronRight size={16} color="#7C3AED" />
                </TouchableOpacity>
              )}
            </View>

            {newProducts.length === 0 ? (
              <View style={styles.emptyProductsCard}>
                <Package size={32} color="#9CA3AF" strokeWidth={1.5} />
                <Text style={styles.emptyProductsText}>No new products available</Text>
              </View>
            ) : (
              <View style={styles.productsGrid}>
                {newProducts.slice(0, 4).map((product, index) => (
                  <View 
                    key={product._id} 
                    style={[
                      styles.productCard,
                      selectedProductDropdown === product._id && { zIndex: 10000 }
                    ]}
                  >
                    <View style={styles.productCardHeader}>
                      <View style={styles.productIconWrapper}>
                        <Package size={20} color="#7C3AED" strokeWidth={2} />
                      </View>
                      <View style={styles.newProductTag}>
                        <Text style={styles.newProductTagText}>NEW</Text>
                      </View>
                    </View>
                    <View style={styles.productCardBody}>
                      <Text style={styles.productCardName} numberOfLines={2}>
                        {product.name || 'Unnamed Product'}
                      </Text>
                      <Text style={styles.productCardCategory} numberOfLines={1}>
                        {product.category || 'Uncategorized'}
                      </Text>
                      {product.brand && (
                        <Text style={styles.productCardBrand} numberOfLines={1}>
                          {product.brand}
                        </Text>
                      )}
                    </View>
                    <View style={styles.productCardFooter}>
                      <View style={styles.productActionContainer}>
                        <TouchableOpacity
                          style={styles.productActionButton}
                          onPress={() => setSelectedProductDropdown(
                            selectedProductDropdown === product._id ? null : product._id
                          )}
                          disabled={isAddingProduct}
                        >
                          <MoreVertical size={18} color="#7C3AED" />
                        </TouchableOpacity>
                        {selectedProductDropdown === product._id && (
                          <View style={styles.productDropdown}>
                            <TouchableOpacity
                              style={styles.dropdownItem}
                              onPress={() => {
                                setSelectedProductDropdown(null);
                                handleAddToInventory(product);
                              }}
                              disabled={isAddingProduct}
                            >
                              <Package size={16} color="#7C3AED" />
                              <Text style={styles.dropdownItemText}>Add to Inventory</Text>
                            </TouchableOpacity>
                            <View style={styles.dropdownDivider} />
                            <TouchableOpacity
                              style={styles.dropdownItem}
                              onPress={() => {
                                setSelectedProductDropdown(null);
                                handleAddToCart(product);
                              }}
                              disabled={isAddingProduct}
                            >
                              <ShoppingCart size={16} color="#7C3AED" />
                              <Text style={styles.dropdownItemText}>Add to Cart</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Promotional Banner */}
          <View style={styles.section}>
            <TouchableOpacity style={styles.promoBanner} activeOpacity={0.9}>
              <View style={styles.promoContent}>
                <View style={styles.promoBadge}>
                  <Tag size={14} color="#7C3AED" strokeWidth={2.5} />
                  <Text style={styles.promoBadgeText}>SPECIAL OFFER</Text>
                </View>
                
                <Text style={styles.promoTitle}>Bulk Order Discount</Text>
                <Text style={styles.promoDescription}>
                  Save up to 35% on bulk inventory orders. Free shipping on orders above $500.
                </Text>
                
                <View style={styles.promoFooter}>
                  <View style={styles.promoDiscount}>
                    <Text style={styles.promoDiscountText}>35% OFF</Text>
                  </View>
                  <View style={styles.promoButton}>
                    <Text style={styles.promoButtonText}>Learn More</Text>
                    <ArrowUpRight size={16} color="#FFFFFF" strokeWidth={2.5} />
                  </View>
                </View>
              </View>
              
              <View style={styles.promoDecoration}>
                <View style={styles.promoCircle1} />
                <View style={styles.promoCircle2} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Quick Actions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            
            <View style={styles.actionsContainer}>
              {quickActions.map((action, index) => {
                const IconComponent = action.icon;
                const handlePress = () => {
                  if (action.label === 'Manage Inventory') {
                    navigation.navigate("AppTabs", { screen: "inventory" });
                  } else if (action.label === 'Manage Cart') {
                    navigation.navigate("AppTabs", { screen: "cart" });
                  } else if (action.label === 'View Purchases') {
                    navigation.navigate("AppTabs", { screen: "purchase-history" });
                  }
                };
                return (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.actionCard}
                    activeOpacity={0.7}
                    onPress={handlePress}
                  >
                    <View style={[styles.actionIcon, { backgroundColor: action.lightBg }]}>
                      <IconComponent size={24} color={action.color} strokeWidth={2} />
                    </View>
                    <View style={styles.actionContent}>
                      <Text style={styles.actionLabel}>{action.label}</Text>
                      <Text style={styles.actionDescription}>{action.description}</Text>
                    </View>
                    <ChevronRight size={20} color="#D1D5DB" strokeWidth={2} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={{ height: 20 }} />
        </ScrollView>

        {/* View All Products Modal */}
        <Modal
          visible={showAllProductsModal}
          animationType="slide"
          transparent={false}
          onRequestClose={() => setShowAllProductsModal(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.newBadge}>
                  <Tag size={14} color="#FFFFFF" strokeWidth={2.5} />
                  <Text style={styles.newBadgeText}>NEW</Text>
                </View>
                <Text style={styles.modalTitle}>All New Products</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setShowAllProductsModal(false);
                  setSelectedProductDropdown(null);
                }}
                style={styles.modalCloseButton}
              >
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalContent}
              contentContainerStyle={styles.modalContentContainer}
              showsVerticalScrollIndicator={true}
              onScrollBeginDrag={() => setSelectedProductDropdown(null)}
            >
              {newProducts.length === 0 ? (
                <View style={styles.emptyProductsCard}>
                  <Package size={32} color="#9CA3AF" strokeWidth={1.5} />
                  <Text style={styles.emptyProductsText}>No new products available</Text>
                </View>
              ) : (
                <View style={styles.modalProductsGrid}>
                  {newProducts.map((product) => (
                    <View 
                      key={product._id} 
                      style={[
                        styles.modalProductCard,
                        selectedProductDropdown === product._id && { zIndex: 10000 }
                      ]}
                    >
                      <View style={styles.productCardHeader}>
                        <View style={styles.productIconWrapper}>
                          <Package size={20} color="#7C3AED" strokeWidth={2} />
                        </View>
                        <View style={styles.newProductTag}>
                          <Text style={styles.newProductTagText}>NEW</Text>
                        </View>
                      </View>
                      <View style={styles.productCardBody}>
                        <Text style={styles.productCardName} numberOfLines={2}>
                          {product.name || 'Unnamed Product'}
                        </Text>
                        <Text style={styles.productCardCategory} numberOfLines={1}>
                          {product.category || 'Uncategorized'}
                        </Text>
                        {product.brand && (
                          <Text style={styles.productCardBrand} numberOfLines={1}>
                            {product.brand}
                          </Text>
                        )}
                      </View>
                      <View style={styles.productCardFooter}>
                        <View style={styles.productActionContainer}>
                          <TouchableOpacity
                            style={styles.productActionButton}
                            onPress={() => setSelectedProductDropdown(
                              selectedProductDropdown === product._id ? null : product._id
                            )}
                            disabled={isAddingProduct}
                          >
                            <MoreVertical size={18} color="#7C3AED" />
                          </TouchableOpacity>
                          {selectedProductDropdown === product._id && (
                            <View style={styles.productDropdown}>
                              <TouchableOpacity
                                style={styles.dropdownItem}
                                onPress={() => handleAddToInventory(product)}
                                disabled={isAddingProduct}
                              >
                                <Package size={16} color="#7C3AED" />
                                <Text style={styles.dropdownItemText}>Add to Inventory</Text>
                              </TouchableOpacity>
                              <View style={styles.dropdownDivider} />
                              <TouchableOpacity
                                style={styles.dropdownItem}
                                onPress={() => handleAddToCart(product)}
                                disabled={isAddingProduct}
                              >
                                <ShoppingCart size={16} color="#7C3AED" />
                                <Text style={styles.dropdownItemText}>Add to Cart</Text>
                              </TouchableOpacity>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </Modal>
    </View>
  );
}