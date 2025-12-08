import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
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
} from 'lucide-react-native';
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

import { inventoryService, storeService, cartService } from '../../services';
import { IInventory, InventoryStatus } from '@adipeli/shared-types/src/inventory';
import { IStore } from '@adipeli/shared-types/src/store';
import { ICart } from '@adipeli/shared-types/src/cart';
import { useAuth } from '../../hooks/useAuth';
import { useFeedback, handleApiError } from '../../components/FeedbackSystem';
export default function SellerDashboard() {
  const feedback = useFeedback();
  const navigation = useNavigation<NavProp>();
  const { user, store: authStore, isLoading: authLoading, error: authError } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Dashboard data
  const [inventoryItems, setInventoryItems] = useState<IInventory[]>([]);
  const [store, setStore] = useState<IStore | null>(null);
  const [carts, setCarts] = useState<ICart[]>([]);

  // Fetch dashboard data
  const fetchDashboardData = async (isRefresh = false) => {
    // Use authStore if available, otherwise use store from API
    const currentStore = authStore || store;
    
    if (!currentStore?._id) {
      setIsLoading(false);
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

      // Fetch carts (optional)
      try {
        const fetchedCarts = await cartService.find({ storeId: currentStore._id });
        setCarts(fetchedCarts);
        console.log('[Dashboard] Loaded', fetchedCarts.length, 'carts');
      } catch (cartErr) {
        console.log('[Dashboard] No carts found or error fetching carts');
      }

    } catch (err: any) {
      console.error('[Dashboard] Error fetching data:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load dashboard');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    // Only fetch data when auth is loaded and store is available
    if (!authLoading && (authStore || user)) {
      fetchDashboardData();
    } else if (!authLoading && !user) {
      setIsLoading(false);
    }
  }, [authLoading, authStore?._id, user?._id]);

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

  // Show loading state while auth is loading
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
        <View style={[styles.loadingContainer, { flex: 1, justifyContent: 'center', alignItems: 'center' }]}>
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={styles.loadingText}>Loading authentication...</Text>
        </View>
      </View>
    );
  }

  // Show error state if user is not available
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
        >
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#7C3AED" />
              <Text style={styles.loadingText}>Loading dashboard...</Text>
            </View>
          ) : (
            <>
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

          {/* Critical Alerts */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Critical Alerts</Text>
              <TouchableOpacity>
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            {stats.outOfStock > 0 && (
              <View style={styles.alertCard}>
                <View style={styles.alertLeft}>
                  <View style={styles.alertIconWrapper}>
                    <AlertTriangle size={20} color="#EF4444" strokeWidth={2.5} />
                  </View>
                  <View style={styles.alertContent}>
                    <Text style={styles.alertTitle}>Out of Stock Items</Text>
                    <Text style={styles.alertDescription}>
                      {stats.outOfStock} product{stats.outOfStock > 1 ? 's' : ''} need immediate restock
                    </Text>
                  </View>
                </View>
                <ChevronRight size={20} color="#9CA3AF" strokeWidth={2} />
              </View>
            )}

            {stats.lowStock > 0 && (
              <View style={styles.alertCard}>
                <View style={styles.alertLeft}>
                  <View style={[styles.alertIconWrapper, { backgroundColor: '#FEF3C7' }]}>
                    <TrendingDown size={20} color="#F59E0B" strokeWidth={2.5} />
                  </View>
                  <View style={styles.alertContent}>
                    <Text style={styles.alertTitle}>Low Stock Warning</Text>
                    <Text style={styles.alertDescription}>
                      {stats.lowStock} item{stats.lowStock > 1 ? 's' : ''} below threshold level
                    </Text>
                  </View>
                </View>
                <ChevronRight size={20} color="#9CA3AF" strokeWidth={2} />
              </View>
            )}

            {stats.outOfStock === 0 && stats.lowStock === 0 && (
              <View style={styles.alertCard}>
                <View style={styles.alertLeft}>
                  <View style={[styles.alertIconWrapper, { backgroundColor: '#D1FAE5' }]}>
                    <Package size={20} color="#10B981" strokeWidth={2.5} />
                  </View>
                  <View style={styles.alertContent}>
                    <Text style={styles.alertTitle}>All Good!</Text>
                    <Text style={styles.alertDescription}>No critical inventory alerts at the moment</Text>
                  </View>
                </View>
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
                    <ArrowUpRight size={16} color="#7C3AED" strokeWidth={2.5} />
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
          </>
          )}
        </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    paddingTop: 50,
    paddingBottom: 20,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: '#7C3AED',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E9D5FF',
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notificationBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7C3AED',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 8,
  },
  statFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statTrend: {
    fontSize: 12,
    fontWeight: '600',
  },
  alertCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  alertLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  alertIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  alertDescription: {
    fontSize: 13,
    color: '#6B7280',
  },
  promoBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  promoContent: {
    padding: 20,
    zIndex: 1,
  },
  promoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
    marginBottom: 12,
  },
  promoBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
    letterSpacing: 0.5,
  },
  promoTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  promoDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  promoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  promoDiscount: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  promoDiscountText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#D97706',
  },
  promoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  promoButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#7C3AED',
  },
  promoDecoration: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 100,
    zIndex: 0,
  },
  promoCircle1: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F3E8FF',
    top: -30,
    right: -40,
    opacity: 0.6,
  },
  promoCircle2: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E9D5FF',
    bottom: -20,
    right: 20,
    opacity: 0.5,
  },
  actionsContainer: {
    gap: 12,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionContent: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  actionDescription: {
    fontSize: 13,
    color: '#6B7280',
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
    padding: 12,
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    flex: 1,
  },
  retryText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
});