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
  Dimensions,
  StyleSheet,
  Image,
  Linking,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import {
  Bell,
  User,
  Package,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  AlertCircle,
  ChevronRight,
  Archive,
  TrendingDown,
  Tag,
  ArrowUpRight,
  X,
  MoreVertical,
  Plus,
  Star,
  Zap,
  Sparkles,
  ArrowLeft,
  Store,
  ArrowRight,
  Info,
  Clock,
} from 'lucide-react-native';
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../types/navigation";

type NavProp = NativeStackNavigationProp<any>;

import { inventoryService, storeService, cartService, productService, adCampaignService, notificationService } from '../../services';
import { IInventory, InventoryStatus } from '@adipeli/shared-types/src/inventory';
import { IStore } from '@adipeli/shared-types/src/store';
import { ICart, CartItemStatus } from '@adipeli/shared-types/src/cart';
import { IProduct } from '@adipeli/shared-types/src/product';
import { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import { useAuth } from '../../hooks/useAuth';
import { prefetchCache } from '../../utils/prefetchCache';
import { useDashboardQuery } from '../../hooks/useDashboardQuery';
import { useFeedback, handleApiError, FeedbackProvider } from '../../components/FeedbackSystem';
import { useSession } from '../../contexts/SessionContext';
import { Skeleton, SkeletonCard } from '../../components/SkeletonLoader';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import { cartEvents } from '../../utils/cartEvents';
import { styles } from './styles';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;
const isShortScreen = SCREEN_HEIGHT < 700;
const isLargeScreen = SCREEN_WIDTH > 414;
const CARD_WIDTH = (SCREEN_WIDTH - (isSmallScreen ? 40 : 48)) / 2;

const ProductCard = ({ 
  product, 
  onAddToInventory, 
  onAddToCart, 
  isAddingProduct 
}: { 
  product: IProduct; 
  onAddToInventory: (product: IProduct) => void;
  onAddToCart: (product: IProduct) => void;
  isAddingProduct: boolean;
}) => (
  <View style={[allNewProductsStyles.productCard, { width: CARD_WIDTH }]}>
    {product.tags && product.tags.includes('new') && (
      <View style={allNewProductsStyles.newBadge}>
        <Sparkles size={9} color="#FFFFFF" strokeWidth={2.5} />
        <Text style={allNewProductsStyles.newBadgeText}>NEW</Text>
      </View>
    )}
    
    {product.images && Array.isArray(product.images) && product.images.length > 0 && product.images[0] ? (
      <View style={allNewProductsStyles.productIconContainer}>
        <Image
          source={{ uri: product.images[0] }}
          style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 16 : 18 }}
          resizeMode="contain"
        />
      </View>
    ) : (
      <LinearGradient
        colors={['#f0fdf4', '#dcfce7', '#bbf7d0']}
        style={allNewProductsStyles.productIconContainer}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={allNewProductsStyles.productIconGlow} />
        <Feather name="box" size={isSmallScreen ? 28 : 32} color="#15803d" strokeWidth={2} />
      </LinearGradient>
    )}
    
    <View style={allNewProductsStyles.cardContent}>
      <Text style={allNewProductsStyles.productTitle} numberOfLines={2}>
        {product.name || 'Unnamed Product'}
      </Text>
      <View style={allNewProductsStyles.productMeta}>
        <View style={allNewProductsStyles.categoryBadge}>
          <Tag size={10} color="#15803d" strokeWidth={2.5} />
          <Text style={allNewProductsStyles.categoryText} numberOfLines={1}>
            {(product.category || 'Uncategorized').replace(/_/g, ' ')}
          </Text>
        </View>
        {product.brand && (
          <Text style={allNewProductsStyles.productBrand} numberOfLines={1}>
            {product.brand}
          </Text>
        )}
      </View>
    </View>
    
    <View style={allNewProductsStyles.buttonGroup}>
      <TouchableOpacity 
        style={allNewProductsStyles.inventoryButton} 
        activeOpacity={0.7}
        onPress={() => onAddToInventory(product)}
        disabled={isAddingProduct}
      >
        <Text style={allNewProductsStyles.buttonText}>Add to Inventory</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={allNewProductsStyles.cartButton} 
        activeOpacity={0.7}
        onPress={() => onAddToCart(product)}
        disabled={isAddingProduct}
      >
        <Text style={allNewProductsStyles.cartButtonText}>Add to Cart</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const AllNewProductsModalContent = ({
  products,
  onClose,
  onAddToInventory,
  onAddToCart,
  isAddingProduct,
}: {
  products: IProduct[];
  onClose: () => void;
  onAddToInventory: (product: IProduct, suppressFeedback?: boolean) => Promise<void>;
  onAddToCart: (product: IProduct, suppressFeedback?: boolean) => Promise<void>;
  isAddingProduct: boolean;
}) => {
  const modalFeedback = useFeedback();
  
  // Local handlers that use modal's feedback system
  const handleAddToInventoryLocal = useCallback(async (product: IProduct) => {
    try {
      // Call parent handler with suppressFeedback flag
      await onAddToInventory(product, true);
      // Show toast in modal instead
      modalFeedback.success(`${product.name} added to inventory!`);
    } catch (err: any) {
      modalFeedback.error('Failed to add product to inventory');
    }
  }, [onAddToInventory, modalFeedback]);
  
  const handleAddToCartLocal = useCallback(async (product: IProduct) => {
    try {
      // Call parent handler with suppressFeedback flag
      await onAddToCart(product, true);
      // Show toast in modal instead
      modalFeedback.success(`${product.name} added to cart!`);
    } catch (err: any) {
      modalFeedback.error('Failed to add product to cart');
    }
  }, [onAddToCart, modalFeedback]);
  
  return (
    <View style={allNewProductsStyles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      
      {/* Header with Pattern */}
      <View style={allNewProductsStyles.header}>
        {/* Decorative Pattern Circles */}
        <View style={allNewProductsStyles.headerPattern}>
          <View style={[allNewProductsStyles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[allNewProductsStyles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[allNewProductsStyles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        
        <View style={allNewProductsStyles.headerContent}>
          <View style={allNewProductsStyles.headerRow}>
            <TouchableOpacity 
              style={allNewProductsStyles.backButton} 
              activeOpacity={0.8}
              onPress={onClose}
            >
              <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
            
            <View style={allNewProductsStyles.headerTextContainer}>
              <Text style={allNewProductsStyles.headerTitle}>All New Products</Text>
              <Text style={allNewProductsStyles.headerSubtitle}>
                {products.length} fresh items added today
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Products Grid */}
      <ScrollView 
        style={allNewProductsStyles.scrollView}
        contentContainerStyle={allNewProductsStyles.productsContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled={true}
      >
        {products.length === 0 ? (
          <View style={allNewProductsStyles.emptyState}>
            <LinearGradient
              colors={['#dcfce7', '#bbf7d0']}
              style={allNewProductsStyles.emptyIconContainer}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Package size={40} color="#15803d" strokeWidth={1.5} />
            </LinearGradient>
            <Text style={allNewProductsStyles.emptyStateTitle}>No new products available</Text>
            <Text style={allNewProductsStyles.emptyStateText}>
              Check back later for fresh additions to our catalog
            </Text>
          </View>
        ) : (
          <View style={allNewProductsStyles.productsGrid}>
            {products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onAddToInventory={handleAddToInventoryLocal}
                onAddToCart={handleAddToCartLocal}
                isAddingProduct={isAddingProduct}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

// Wrapper component with its own FeedbackProvider for modal-specific toasts
const AllNewProductsModal = (props: {
  products: IProduct[];
  onClose: () => void;
  onAddToInventory: (product: IProduct, suppressFeedback?: boolean) => Promise<void>;
  onAddToCart: (product: IProduct, suppressFeedback?: boolean) => Promise<void>;
  isAddingProduct: boolean;
}) => {
  return (
    <FeedbackProvider>
      <AllNewProductsModalContent {...props} />
    </FeedbackProvider>
  );
};

const allNewProductsStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#166534',
    paddingTop: 40,
    paddingBottom: 20,
    paddingHorizontal: isSmallScreen ? 14 : 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  headerPattern: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    top: 0,
    left: 0,
  },
  headerCircle: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerContent: {
    position: 'relative',
    zIndex: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: isSmallScreen ? 10 : 14,
  },
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: isSmallScreen ? 22 : 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
    letterSpacing: -0.6,
  },
  headerSubtitle: {
    fontSize: isSmallScreen ? 12 : 13,
    color: 'rgba(255, 255, 255, 0.92)',
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  productsContainer: {
    flexGrow: 1,
    padding: isSmallScreen ? 12 : 16,
    paddingTop: 20,
    paddingBottom: 28,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: isSmallScreen ? 10 : 14,
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: isSmallScreen ? 12 : 15,
    shadowColor: '#15803d',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1.5,
    borderColor: '#F3F4F6',
    position: 'relative',
  },
  newBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#10B981',
    paddingHorizontal: isSmallScreen ? 8 : 10,
    paddingVertical: isSmallScreen ? 4 : 6,
    borderRadius: 10,
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  newBadgeText: {
    color: '#FFFFFF',
    fontSize: isSmallScreen ? 8 : 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  productIconContainer: {
    width: '100%',
    height: isSmallScreen ? 100 : 115,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  productIconGlow: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -30 }, { translateY: -30 }],
  },
  cardContent: {
    marginBottom: 14,
    minHeight: isSmallScreen ? 52 : 62,
  },
  productTitle: {
    fontSize: isSmallScreen ? 13 : 14,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
    lineHeight: isSmallScreen ? 18 : 20,
    letterSpacing: -0.2,
  },
  productMeta: {
    gap: 8,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#dcfce7',
    paddingHorizontal: isSmallScreen ? 8 : 10,
    paddingVertical: isSmallScreen ? 4 : 6,
    borderRadius: 8,
    gap: 5,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  categoryText: {
    fontSize: isSmallScreen ? 10 : 11,
    color: '#15803d',
    fontWeight: '700',
  },
  productBrand: {
    fontSize: isSmallScreen ? 11 : 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  buttonGroup: {
    gap: isSmallScreen ? 7 : 9,
  },
  inventoryButton: {
    backgroundColor: '#166534',
    paddingVertical: isSmallScreen ? 9 : 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: isSmallScreen ? 12 : 13,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  cartButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: isSmallScreen ? 9 : 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cartButtonText: {
    color: '#6B7280',
    fontSize: isSmallScreen ? 12 : 13,
    fontWeight: '700',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: isSmallScreen ? 80 : 100,
    paddingHorizontal: 24,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#15803d',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  emptyStateTitle: {
    fontSize: isSmallScreen ? 16 : 18,
    color: '#111827',
    marginTop: 8,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  emptyStateText: {
    fontSize: isSmallScreen ? 13 : 14,
    color: '#6B7280',
    marginTop: 8,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: isSmallScreen ? 18 : 20,
  },
});

export default function SellerDashboard() {
  const feedback = useFeedback();
  const navigation = useNavigation<NavProp>();
  const { user, store: authStore, isLoading: authLoading } = useAuth();
  const { isLoggedIn } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const dashboardQuery = useDashboardQuery(authStore?._id, user?._id);
  const hasCachedData = Boolean(dashboardQuery.data);

  // Sync React Query cache to state so revisits show instantly (iOS + Android)
  useEffect(() => {
    const d = dashboardQuery.data;
    if (!d) return;
    setInventoryItems(d.inventoryItems);
    setCarts(d.carts);
    setNewProducts(d.newProducts);
    setUnreadNotificationCount(d.unreadNotificationCount);
    if (d.carts?.length && navigation) {
      const total = d.carts[0].items?.reduce((s: number, i: any) => s + (i.qty || 0), 0) ?? 0;
      try { (navigation as any).setParams({ cartBadgeCount: total }); } catch (_) {}
    }
  }, [dashboardQuery.data, navigation]);

  // Dashboard data
  const [inventoryItems, setInventoryItems] = useState<IInventory[]>([]);
  const [store, setStore] = useState<IStore | null>(null);
  const [carts, setCarts] = useState<ICart[]>([]);
  const [newProducts, setNewProducts] = useState<IProduct[]>([]);
  const [showAllProductsModal, setShowAllProductsModal] = useState(false);
  const [selectedProductDropdown, setSelectedProductDropdown] = useState<string | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [activeAdCampaigns, setActiveAdCampaigns] = useState<IAdCampaign[]>([]);
  const [isLoadingAdCampaigns, setIsLoadingAdCampaigns] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  // Treat prefetch cache or local state as "has data" so focus from Inventory shows content instantly
  const hasAnyData = hasCachedData || inventoryItems.length > 0 || carts.length > 0;
  // Show skeleton only when we have no data at all and are still loading
  const isInitialDashboardLoading = !hasAnyData && (authLoading || dashboardQuery.isLoading || !dashboardQuery.isFetched);

  // Extract all region-relevant strings from store (city, state, country, zip) for ad campaign targeting.
  // Campaigns often target "India" or "Madhya Pradesh, India" while store has city "Bhopal" — we need multiple tokens to match.
  const extractRegionsFromStore = useCallback((store: IStore | null): string[] => {
    if (!store?.location) return [];
    const tokens: string[] = [];

    if (store.location.city?.trim()) {
      tokens.push(store.location.city.trim());
    }
    if (store.location.address) {
      const addressParts = store.location.address.split(',').map(s => s.trim()).filter(Boolean);
      addressParts.forEach((part) => {
        if (part && !tokens.some((t) => t.toLowerCase() === part.toLowerCase())) {
          tokens.push(part);
        }
      });
    }
    if (store.location.zip) {
      tokens.push(store.location.zip);
    }
    return tokens;
  }, []);

  // Fetch active ad campaigns based on store location and category
  const fetchActiveAdCampaigns = useCallback(async (currentStore: IStore | null) => {
    if (!currentStore) {
      setActiveAdCampaigns([]);
      return;
    }

    try {
      setIsLoadingAdCampaigns(true);
      
      const storeRegions = extractRegionsFromStore(currentStore);
      const category = currentStore.category;

      console.log('[Dashboard] Fetching active ad campaigns for store:', { storeRegions, category });
      
      // Fetch ALL active campaigns without filters - let frontend handle matching
      // This ensures "all regions" and "all categories" campaigns are included
      const campaigns = await adCampaignService.getActive({});
      
      console.log('[Dashboard] API returned', campaigns?.length || 0, 'active campaigns');
      
      // Frontend filtering: support both target.categories and target.storeCategories (admin uses storeCategories)
      const matchingCampaigns = (campaigns || []).filter((campaign) => {
        console.log('[Dashboard] Checking campaign:', campaign.name, 'target:', campaign.target);

        const campaignCategories = campaign.target?.categories || [];
        const campaignStoreCategories = campaign.target?.storeCategories || [];
        const campaignRegions = campaign.target?.regions || [];

        const allTargetCategories = [...campaignCategories, ...campaignStoreCategories];
        const categoriesHasAll = allTargetCategories.some((cat: string) =>
          typeof cat === 'string' && cat.toUpperCase() === 'ALL'
        );
        const regionsHasAll = campaignRegions.some((reg: string) =>
          typeof reg === 'string' && reg.toUpperCase() === 'ALL'
        );

        const targetsAllCategories = allTargetCategories.length === 0 || categoriesHasAll;
        const targetsAllRegions = campaignRegions.length === 0 || regionsHasAll;

        console.log('[Dashboard] Campaign targeting:', {
          targetsAllCategories,
          targetsAllRegions,
          storeCategory: category,
          storeRegions,
        });

        // Store categories to match: primary category and any in categories array
        const storeCategories = [
          ...(category ? [category] : []),
          ...(currentStore.categories || []),
        ].filter(Boolean);
        const storeCategoryLower = (s: string) => s.toLowerCase();

        // Category match: campaign targets all, OR store category matches any of target.categories or target.storeCategories
        if (!targetsAllCategories && storeCategories.length > 0) {
          const categoryMatches = allTargetCategories.some((cat: string) =>
            storeCategories.some((sc) =>
              storeCategoryLower(sc) === storeCategoryLower(cat) ||
              storeCategoryLower(sc).includes(storeCategoryLower(cat)) ||
              storeCategoryLower(cat).includes(storeCategoryLower(sc))
            )
          );
          if (!categoryMatches) {
            console.log('[Dashboard] Campaign filtered out - category mismatch:', campaign.name);
            return false;
          }
        }

        // Region match: campaign targets all, OR any campaign region matches any store region token (city, state, country, etc.)
        if (!targetsAllRegions && storeRegions.length > 0) {
          const regionMatches = campaignRegions.some((reg: string) => {
            if (typeof reg !== 'string') return false;
            const regLower = reg.toLowerCase();
            return storeRegions.some((storeReg) => {
              const storeLower = storeReg.toLowerCase();
              return regLower === storeLower || regLower.includes(storeLower) || storeLower.includes(regLower);
            });
          });
          if (!regionMatches) {
            console.log('[Dashboard] Campaign filtered out - region mismatch:', campaign.name);
            return false;
          }
        }

        console.log('[Dashboard] Campaign matched:', campaign.name);
        return true;
      });
      
      setActiveAdCampaigns(matchingCampaigns || []);
      console.log('[Dashboard] Loaded', matchingCampaigns?.length || 0, 'matching ad campaigns');
    } catch (err: any) {
      console.error('[Dashboard] Error fetching ad campaigns:', err);
      // Don't show error to user - just don't display any ads
      setActiveAdCampaigns([]);
    } finally {
      setIsLoadingAdCampaigns(false);
    }
  }, [extractRegionsFromStore]);

  // Fetch dashboard data. silentRefetch = true: no loading spinners (background refetch on focus).
  const fetchDashboardData = async (isRefresh = false, silentRefetch = false) => {
    // Use authStore if available, otherwise use store from API
    const currentStore = authStore || store;
    
    if (!currentStore?._id) {
      setIsRefreshing(false);
      setInventoryItems([]);
      setCarts([]);
      return;
    }

    try {
      if (!silentRefetch) {
        if (isRefresh) {
          setIsRefreshing(true);
        } else {
          setIsLoading(true);
        }
      }

      console.log('[Dashboard] Fetching data for storeId:', currentStore._id);

      // Fetch unread notification count
      if (user?._id) {
        try {
          const { count } = await notificationService.getUnreadCount(user._id, 'inapp');
          setUnreadNotificationCount(count || 0);
          console.log('[Dashboard] Unread notifications:', count);
        } catch (notifErr) {
          console.log('[Dashboard] Error fetching notification count:', notifErr);
          setUnreadNotificationCount(0);
        }
      }

      // Fetch inventory data - get single inventory for store
      try {
        const inventory = await inventoryService.getByStore(currentStore._id);
        setInventoryItems(inventory ? [inventory] : []);
        if (inventory && user?._id) {
          prefetchCache.setInventory(currentStore._id, inventory);
        }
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
            const mappedItems = (shoppingCart as any).mappedItems ?? shoppingCart.items ?? [];
            if (user?._id) {
              prefetchCache.setCart(currentStore._id, user._id, shoppingCart, mappedItems, shoppingCart._id);
            }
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

      // Ad campaigns are fetched in parallel from useEffect (see below) so banner appears faster

    } catch (err: any) {
      console.error('[Dashboard] Error fetching data:', err);
      const errorMessage = getUserFriendlyErrorMessage(err);
      feedback.error(errorMessage || 'Failed to load dashboard');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const hasLoadedDataRef = useRef(false);
  const lastStoreIdRef = useRef<string | null>(null);
  const hasShownStoreSetupToastRef = useRef(false);
  const fetchDashboardDataRef = useRef(fetchDashboardData);
  const dashboardQueryRef = useRef(dashboardQuery);
  fetchDashboardDataRef.current = fetchDashboardData;
  dashboardQueryRef.current = dashboardQuery;

  // Reset toast ref when user logs out so toast can show again after next login
  useEffect(() => {
    if (!user) hasShownStoreSetupToastRef.current = false;
  }, [user]);

  // Show "setup your store" toast only when store does not exist at all (not when pending approval)
  useFocusEffect(
    useCallback(() => {
      if (authLoading || !user) return;
      const storeNotCreated = !authStore;
      if (storeNotCreated && !hasShownStoreSetupToastRef.current) {
        hasShownStoreSetupToastRef.current = true;
        feedback.showToast({
          message: 'First setup your store. Go to Profile → Manage Store and setup your store to start.',
          type: 'info',
          duration: 7500,
        });
      }
    }, [authLoading, user, authStore, feedback])
  );

  useEffect(() => {
    const currentStoreId = authStore?._id || store?._id;
    const userId = user?._id;
    if (!currentStoreId || !userId || authLoading) return;
    if (currentStoreId !== lastStoreIdRef.current) {
      lastStoreIdRef.current = currentStoreId;
      hasLoadedDataRef.current = false;
    }

    // Show prefetched data immediately so first paint is instant (iOS + Android)
    const cachedInv = prefetchCache.getInventory(currentStoreId);
    if (cachedInv) setInventoryItems([cachedInv]);
    const cachedCart = prefetchCache.getCart(currentStoreId, userId);
    if (cachedCart?.mappedItems?.length) {
      const count = cachedCart.mappedItems.reduce((s: number, i: any) => s + (i.quantity || 0), 0);
      try { (navigation as any).setParams({ cartBadgeCount: count }); } catch (_) {}
    }

    requestAnimationFrame(() => {
      fetchDashboardData();
      hasLoadedDataRef.current = true;
    });
    // Fetch ad campaigns in parallel so banner appears faster (no need to wait for dashboard fetch)
    const storeForAds = authStore || store;
    if (storeForAds) {
      fetchActiveAdCampaigns(storeForAds);
    }
  }, [authStore?._id, user?._id, authLoading]);

  // On focus (e.g. back from Inventory after quick add): show cache instantly, then refetch in background (no spinner)
  // Use refs for fetchDashboardData and dashboardQuery so this callback stays stable and doesn't cause infinite re-runs.
  useFocusEffect(
    useCallback(() => {
      const currentStoreId = authStore?._id || store?._id;
      const userId = user?._id;
      if (!currentStoreId || !userId || authLoading) return;

      // Apply prefetch cache immediately so dashboard paints instantly
      const cachedInv = prefetchCache.getInventory(currentStoreId);
      if (cachedInv) setInventoryItems([cachedInv]);
      const cachedCart = prefetchCache.getCart(currentStoreId, userId);
      if (cachedCart?.mappedItems?.length) {
        const count = cachedCart.mappedItems.reduce((s: number, i: any) => s + (i.quantity || 0), 0);
        try { (navigation as any).setParams({ cartBadgeCount: count }); } catch (_) {}
      }

      // Single background refetch without loading spinner (via refs to avoid effect re-run loop)
      fetchDashboardDataRef.current?.(false, true);
      dashboardQueryRef.current?.refetch();
    }, [authStore?._id, store?._id, user?._id, authLoading])
  );

  const onRefresh = () => {
    dashboardQuery.refetch();
    fetchDashboardData(true);
    const storeForAds = authStore || store;
    if (storeForAds) fetchActiveAdCampaigns(storeForAds);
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
  const handleAddToInventory = async (product: IProduct, suppressFeedback = false) => {
    if (!user?._id || !authStore?._id) {
      if (!suppressFeedback) feedback.error('Please log in and ensure you have a store set up.');
      return;
    }

    // Save previous state for potential revert
    const previousInventoryItems = [...inventoryItems];

    try {
      setIsAddingProduct(true);

      // Optimistically update inventory state immediately
      const currentInventory = inventoryItems.length > 0 ? inventoryItems[0] : null;
      const quantity = 1;
      const thresholdLow = 5;
      const status = quantity > thresholdLow ? InventoryStatus.IN_STOCK : InventoryStatus.LOW_STOCK;

      if (currentInventory) {
        // Check if product already exists in inventory
        const existingProductIndex = (currentInventory.products || []).findIndex(
          (p: any) => String(p.productId?._id || p.productId) === String(product._id)
        );

        if (existingProductIndex !== -1) {
          // Update existing product quantity
          const updatedProducts = [...(currentInventory.products || [])];
          updatedProducts[existingProductIndex] = {
            ...updatedProducts[existingProductIndex],
            quantity: (updatedProducts[existingProductIndex].quantity || 0) + quantity,
            status: (updatedProducts[existingProductIndex].quantity || 0) + quantity > thresholdLow 
              ? InventoryStatus.IN_STOCK 
              : InventoryStatus.LOW_STOCK,
          };
          setInventoryItems([{
            ...currentInventory,
            products: updatedProducts,
            lastUpdatedAt: new Date(),
          }]);
        } else {
          // Add new product to inventory
          setInventoryItems([{
            ...currentInventory,
            products: [
              ...(currentInventory.products || []),
              {
                productId: product._id,
                quantity,
                thresholdLow,
                status,
              }
            ],
            lastUpdatedAt: new Date(),
          }]);
        }
      } else {
        // Create new inventory optimistically
        const newInventory: IInventory = {
          _id: `temp-${Date.now()}` as any,
          storeId: authStore._id as any,
          products: [{
            productId: product._id as any,
            quantity,
            thresholdLow,
            status,
          }],
          lastUpdatedAt: new Date(),
        };
        setInventoryItems([newInventory]);
      }

      // Show success message immediately (unless suppressed)
      if (!suppressFeedback) feedback.success(`${product.name} has been added to your inventory!`);

      // Call API in background (non-blocking)
      inventoryService.add({
        storeId: authStore._id,
        productId: product._id,
        quantity: 1,
        thresholdLow: 5,
      }).then(async () => {
        // Sync with server after success (silent refresh)
        const inventory = await inventoryService.getByStore(authStore._id);
        if (inventory) {
          setInventoryItems([inventory]);
        }
      }).catch((err: any) => {
        console.error('[Dashboard] Error adding to inventory:', err);
        // Revert optimistic update on error
        setInventoryItems(previousInventoryItems);
        const errorMessage = getUserFriendlyErrorMessage(err);
        if (!suppressFeedback) feedback.error(errorMessage || 'Failed to add product to inventory');
      });
    } catch (err: any) {
      console.error('[Dashboard] Error in handleAddToInventory:', err);
      // Revert optimistic update on error
      setInventoryItems(previousInventoryItems);
      const errorMessage = getUserFriendlyErrorMessage(err);
      if (!suppressFeedback) feedback.error(errorMessage || 'Failed to add product to inventory');
    } finally {
      setIsAddingProduct(false);
    }
  };

  // Handle adding product to cart
  const handleAddToCart = async (product: IProduct, suppressFeedback = false) => {
    if (!user?._id || !authStore?._id) {
      if (!suppressFeedback) feedback.error('Please log in and ensure you have a store set up.');
      return;
    }

    // Save previous cart state for potential revert
    const previousCarts = [...carts];
    let previousCartBadgeCount = 0;
    try {
      const currentCart = carts.length > 0 ? carts[0] : null;
      previousCartBadgeCount = currentCart?.items?.reduce((sum, item) => sum + (item.qty || 0), 0) || 0;
    } catch (e) {
      // Ignore
    }

    try {
      setIsAddingProduct(true);

      // Optimistically update cart badge count immediately
      const currentCart = carts.length > 0 ? carts[0] : null;
      let newCartBadgeCount = previousCartBadgeCount;
      
      if (currentCart && currentCart.items) {
        const existingItem = currentCart.items.find((item: any) => 
          (item.productId?._id || item.productId) === product._id
        );
        if (existingItem) {
          newCartBadgeCount = previousCartBadgeCount + 1;
        } else {
          newCartBadgeCount = previousCartBadgeCount + 1;
        }
      } else {
        newCartBadgeCount = 1;
      }

      // Update navigation params immediately (optimistic update)
      try {
        navigation.setParams({
          cartBadgeCount: newCartBadgeCount,
        } as any);
      } catch (navErr) {
        console.log('[Dashboard] Navigation params update skipped:', navErr);
      }

      // Show success message immediately (unless suppressed)
      if (!suppressFeedback) feedback.success(`${product.name} has been added to your cart!`);

      // Call API in background (non-blocking)
      // Get or create shopping cart
      cartService.getByStoreAndOwner(authStore._id, user._id).then(async (cart) => {
        let cartToUse = cart;
        
        if (!cartToUse || !cartToUse._id) {
          cartToUse = await cartService.add({
            storeId: authStore._id,
            ownerId: user._id,
            name: 'Shopping Cart',
            items: [],
            metadata: {},
          });
        }

        const cartId = cartToUse._id || '';
        
        // Check if product already in cart
        const existingItem = cartToUse.items?.find((item: any) => 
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

        // Sync with server after success (silent refresh)
        const updatedCart = await cartService.getByStoreAndOwner(authStore._id, user._id);
        if (updatedCart) {
          // Calculate total items count
          const totalItems = updatedCart.items?.reduce((sum, item) => sum + (item.qty || 0), 0) || 0;
          
          // Update navigation params with actual count
          try {
            navigation.setParams({
              cartBadgeCount: totalItems,
            } as any);
          } catch (navErr) {
            console.log('[Dashboard] Navigation params update skipped:', navErr);
          }
          
          setCarts([updatedCart]);
          
          // Emit cart update event for real-time sync with Cart screen
          cartEvents.emit();
        }
      }).catch((err: any) => {
        console.error('[Dashboard] Error adding to cart:', err);
        // Revert optimistic update on error
        try {
          navigation.setParams({
            cartBadgeCount: previousCartBadgeCount,
          } as any);
        } catch (navErr) {
          console.log('[Dashboard] Navigation params revert skipped:', navErr);
        }
        setCarts(previousCarts);
        const errorMessage = getUserFriendlyErrorMessage(err);
        if (!suppressFeedback) feedback.error(errorMessage || 'Failed to add product to cart');
      });
    } catch (err: any) {
      console.error('[Dashboard] Error in handleAddToCart:', err);
      // Revert optimistic update on error
      try {
        navigation.setParams({
          cartBadgeCount: previousCartBadgeCount,
        } as any);
      } catch (navErr) {
        console.log('[Dashboard] Navigation params revert skipped:', navErr);
      }
      setCarts(previousCarts);
      const errorMessage = getUserFriendlyErrorMessage(err);
      if (!suppressFeedback) feedback.error(errorMessage || 'Failed to add product to cart');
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
      icon: 'package', 
      color: '#15803d',
      lightBg: '#dcfce7',
      badgeColor: '#DCFCE7',
      badgeTextColor: '#16A34A',
    },
    { 
      label: 'Out of Stock', 
      value: stats.outOfStock.toString(), 
      trend: stats.outOfStock > 0 
        ? `${stats.outOfStock} Critical` 
        : 'All Stocked',
      icon: 'alert-triangle', 
      color: stats.outOfStock > 0 ? '#EF4444' : '#10B981',
      lightBg: stats.outOfStock > 0 ? '#FEE2E2' : '#D1FAE5',
      badgeColor: '#DCFCE7',
      badgeTextColor: '#16A34A',
    },
    { 
      label: 'Low Stock', 
      value: stats.lowStock.toString(), 
      trend: stats.lowStock > 0 
        ? `${stats.lowStock} Need Restock` 
        : 'Healthy',
      icon: 'trending-down', 
      color: stats.lowStock > 0 ? '#F59E0B' : '#10B981',
      lightBg: stats.lowStock > 0 ? '#FEF3C7' : '#D1FAE5',
      badgeColor: '#DCFCE7',
      badgeTextColor: '#16A34A',
    },
    { 
      label: 'Categories', 
      value: stats.categories.toString(), 
      trend: stats.categories > 0 
        ? `${stats.categories} Active` 
        : 'No Categories',
      icon: 'tag', 
      color: stats.categories > 0 ? '#EC4899' : '#9CA3AF',
      lightBg: stats.categories > 0 ? '#FCE7F3' : '#F3F4F6',
      badgeColor: stats.categories > 0 ? '#FCE7F3' : '#DCFCE7',
      badgeTextColor: stats.categories > 0 ? '#DB2777' : '#16A34A',
    },
  ];


  // While auth/session is still loading, show a single clean loader (no skeleton + loader combo)
  if (!user && (authLoading || isLoggedIn === null)) {
    return (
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
              <Text style={styles.headerTitle}>Dashboard</Text>
              <Text style={styles.headerSubtitle}>Loading...</Text>
            </View>
            <View style={styles.headerRight} />
          </View>
        </View>
        <View style={[styles.emptyState, { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
          <ActivityIndicator size="large" color="#166534" />
          <Text style={[styles.emptyStateSubtitle, { marginTop: 16, color: '#6B7280', fontSize: 14 }]}>
            Loading your dashboard
          </Text>
        </View>
      </View>
    );
  }

  // Show error state only when we're sure user is not logged in (session explicitly logged out)
  if (!user && isLoggedIn === false) {
    return (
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
              <Text style={styles.headerTitle}>Dashboard</Text>
              <Text style={styles.headerSubtitle}>Authentication required</Text>
            </View>
            <View style={styles.headerRight} />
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
                    <AlertCircle color="#FFFFFF" size={iconSize} strokeWidth={2.5} />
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
            Please Log In
          </Text>

          {/* Subtitle */}
          <Text style={[styles.emptyStateSubtitle, {
            fontSize: isSmallScreen || isShortScreen ? 14 : 15,
            color: '#6B7280',
            lineHeight: isSmallScreen || isShortScreen ? 20 : 22,
            maxWidth: 300,
            textAlign: 'center',
          }]}>
            You need to be logged in to view the dashboard.
          </Text>
        </ScrollView>
      </View>
    );
  }

  // Show store not found state when user is logged in but has no store
  if (user && !store) {
    return (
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
              <Text style={styles.headerTitle}>Dashboard</Text>
              <Text style={styles.headerSubtitle}>Store setup required</Text>
            </View>
            <View style={styles.headerRight} />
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
                    <Store color="#FFFFFF" size={iconSize} strokeWidth={2.5} />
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
            Store Not Found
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
            Set up your store to start using the dashboard, manage inventory, and grow your business.
          </Text>

          {/* Action Button */}
          <TouchableOpacity
            style={{ width: '100%', maxWidth: 300, marginTop: 4 }}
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

          {/* Additional Info Card */}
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
                  Setting up your store takes just a few minutes. You'll be able to use the dashboard and manage inventory right away.
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Show pending approval state when store exists but is not verified
  if (user && store && !store.verified) {
    return (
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
              <Text style={styles.headerTitle}>Dashboard</Text>
              <Text style={styles.headerSubtitle}>Pending approval</Text>
            </View>
            <View style={styles.headerRight} />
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
            Your store is pending admin approval. Once verified, you'll have full access to the dashboard.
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
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      
      {/* Green Header with Rounded Bottom */}
      <View style={styles.header}>
        {/* Decorative Pattern Circles */}
        <View style={styles.headerPattern}>
          <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        
        <View style={styles.headerContent}>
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
              <Bell size={18} color="#FFFFFF" strokeWidth={2} />
              {unreadNotificationCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>
                    {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileBtn} onPress={() => navigation.navigate("AppTabs", { screen: "profile" })}>
              <User size={18} color="#166534" strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView 
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl 
              refreshing={isRefreshing} 
              onRefresh={onRefresh} 
              colors={['#15803d']}
              tintColor="#15803d"
              progressBackgroundColor="#FFFFFF"
            />
          }
          onScrollBeginDrag={() => setSelectedProductDropdown(null)}
        >
          {/* Inventory Overview - Enhanced Stats Grid */}
        <View style={styles.ultraCompactStatsSection}>
          <View style={styles.ultraCompactGrid}>
            {isInitialDashboardLoading ? (
              [1, 2, 3, 4].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.ultraCompactStatCard,
                    i % 2 === 0 && styles.ultraCompactStatCardLeft,
                    i % 2 === 1 && styles.ultraCompactStatCardRight,
                    i <= 2 && styles.ultraCompactStatCardTop,
                    i > 2 && styles.ultraCompactStatCardBottom,
                  ]}
                >
                  <View style={styles.ultraCompactStatContent}>
                    <View style={[styles.ultraCompactIconWrapper, { backgroundColor: '#f0fdf4' }]}>
                      <Skeleton width={40} height={40} borderRadius={12} />
                    </View>
                    <View style={styles.ultraCompactStatInfo}>
                      <Skeleton width={44} height={isSmallScreen ? 20 : 22} borderRadius={4} />
                      <Skeleton width={56} height={12} borderRadius={4} style={{ marginTop: 4 }} />
                    </View>
                  </View>
                </View>
              ))
            ) : (
              inventoryStats.map((stat, index) => {
                const handleCardPress = () => {
                  const statusFilter = index === 1 ? 'Out of Stock' : index === 2 ? 'Low Stock' : undefined;
                  (navigation as any).navigate('AppTabs', {
                    screen: 'inventory',
                    params: statusFilter ? { statusFilter } : undefined,
                  });
                };

                return (
                  <TouchableOpacity
                    key={index}
                    activeOpacity={0.7}
                    onPress={handleCardPress}
                    style={[
                      styles.ultraCompactStatCard,
                      index % 2 === 0 && styles.ultraCompactStatCardLeft,
                      index % 2 === 1 && styles.ultraCompactStatCardRight,
                      index < 2 && styles.ultraCompactStatCardTop,
                      index >= 2 && styles.ultraCompactStatCardBottom,
                    ]}
                  >
                    <View style={styles.ultraCompactStatContent}>
                      <View style={[styles.ultraCompactIconWrapper, { 
                        backgroundColor: stat.lightBg,
                      }]}>
                        <Feather name={stat.icon as any} size={isSmallScreen ? 18 : 20} color={stat.color} strokeWidth={2.5} />
                      </View>
                      <View style={styles.ultraCompactStatInfo}>
                        <Text style={styles.ultraCompactStatNumber}>{stat.value}</Text>
                        <Text style={styles.ultraCompactStatLabel} numberOfLines={1}>{stat.label}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </View>

        {/* New Products Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <LinearGradient
                colors={['#15803d', '#166534']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.sectionTitleGradient}
              >
                <View style={styles.newBadge}>
                  <Feather name="star" size={12} color="#FFFFFF" />
                  <Text style={styles.newBadgeText}>NEW</Text>
                </View>
              </LinearGradient>
              <Text style={styles.sectionTitle}>New Products</Text>
            </View>
            {newProducts.length > 4 && (
              <TouchableOpacity 
                style={styles.viewAllButton}
                onPress={() => setShowAllProductsModal(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.viewAllText}>View All</Text>
                <Feather name="arrow-right" size={14} color="#15803d" />
              </TouchableOpacity>
            )}
          </View>

          {isInitialDashboardLoading ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productsContainer} snapToInterval={isSmallScreen ? 196 : SCREEN_WIDTH < 390 ? 220 : 240} decelerationRate="fast" snapToAlignment="start">
              {[1, 2, 3, 4].map((i) => (
                <View key={i} style={styles.productCard}>
                  <View style={[styles.productImageContainer, { backgroundColor: '#f0fdf4' }]} />
                  <View style={styles.productInfo}>
                    <Skeleton width="90%" height={isSmallScreen ? 14 : 15} borderRadius={4} style={{ marginBottom: 8 }} />
                    <Skeleton width="75%" height={isSmallScreen ? 14 : 15} borderRadius={4} style={{ marginBottom: 6 }} />
                    <View style={styles.productMeta}>
                      <View style={[styles.categoryBadge, { backgroundColor: '#dcfce7', borderColor: '#bbf7d0' }]}>
                        <Skeleton width={40} height={isSmallScreen ? 10 : 11} borderRadius={7} />
                      </View>
                      <Skeleton width={48} height={isSmallScreen ? 11 : 12} borderRadius={4} />
                    </View>
                  </View>
                  <View style={styles.productActions}>
                    <View style={[styles.primaryActionButton, { backgroundColor: '#dcfce7' }]}>
                      <Skeleton width={72} height={isSmallScreen ? 12 : 13} borderRadius={6} />
                    </View>
                    <View style={[styles.secondaryActionButton, { backgroundColor: '#dcfce7' }]}>
                      <Skeleton width={isSmallScreen ? 14 : 16} height={isSmallScreen ? 14 : 16} borderRadius={4} />
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          ) : newProducts.length === 0 ? (
            <View style={styles.emptyProductsCard}>
              <Package size={28} color="#9CA3AF" strokeWidth={1.5} />
              <Text style={styles.emptyProductsText}>No new products available</Text>
            </View>
          ) : (
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.productsContainer}
              snapToInterval={isSmallScreen ? 196 : SCREEN_WIDTH < 390 ? 220 : 240}
              decelerationRate="fast"
              snapToAlignment="start"
            >
              {newProducts.slice(0, 4).map((product, index) => (
                <View key={product._id} style={styles.productCard}>
                  {product.tags && product.tags.includes('new') && (
                    <View style={styles.productNewBadge}>
                      <Feather name="star" size={9} color="#FFFFFF" />
                      <Text style={styles.productNewText}>NEW</Text>
                    </View>
                  )}
                  
                  {product.images && Array.isArray(product.images) && product.images.length > 0 && product.images[0] ? (
                    <View style={styles.productImageContainer}>
                      <Image
                        source={{ uri: product.images[0] }}
                        style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 16 : 18 }}
                        resizeMode="contain"
                      />
                    </View>
                  ) : (
                    <LinearGradient
                      colors={['#f0fdf4', '#dcfce7', '#bbf7d0']}
                      style={styles.productImageContainer}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <View style={styles.productIconGlow} />
                      <Feather name="box" size={isSmallScreen ? 28 : 32} color="#15803d" strokeWidth={2} />
                    </LinearGradient>
                  )}
                  
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={2}>
                      {product.name || 'Unnamed Product'}
                    </Text>
                    <View style={styles.productMeta}>
                      <View style={styles.categoryBadge}>
                        <Feather name="tag" size={10} color="#15803d" />
                        <Text style={styles.productCategory} numberOfLines={1}>
                          {(product.category || 'Uncategorized').replace(/_/g, ' ')}
                        </Text>
                      </View>
                      {product.brand && (
                        <Text style={styles.productStock} numberOfLines={1}>
                          {product.brand}
                        </Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.productActions}>
                    <TouchableOpacity 
                      style={styles.primaryActionButton}
                      onPress={() => handleAddToInventory(product)}
                      disabled={isAddingProduct}
                    >
                      <Text style={styles.primaryActionText}>Add to Inventory</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.secondaryActionButton}
                      onPress={() => handleAddToCart(product)}
                      disabled={isAddingProduct}
                      activeOpacity={0.7}
                    >
                      <Feather name="shopping-cart" size={isSmallScreen ? 14 : 16} color="#15803d" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Ad Campaign Banner - skeleton while loading, real banner when loaded */}
        {isLoadingAdCampaigns ? (
          <View style={styles.section}>
            <View style={styles.offerWrapper}>
              <View style={[styles.offerCard, { backgroundColor: '#f0fdf4', padding: isSmallScreen ? 16 : 20 }]}>
                <View style={styles.offerContent}>
                  <View style={[styles.offerBadge, { backgroundColor: '#dcfce7' }]}>
                    <Skeleton width={72} height={isSmallScreen ? 10 : 11} borderRadius={6} />
                  </View>
                  <Skeleton width="70%" height={isSmallScreen ? 18 : 21} borderRadius={6} style={{ marginBottom: 8 }} />
                  <Skeleton width="90%" height={isSmallScreen ? 12 : 13} borderRadius={4} style={{ marginBottom: 12 }} />
                  <View style={styles.offerFooter}>
                    <Skeleton width={100} height={36} borderRadius={10} />
                  </View>
                </View>
              </View>
            </View>
          </View>
        ) : activeAdCampaigns.length > 0 ? (
          <View style={styles.section}>
            {activeAdCampaigns.slice(0, 1).map((campaign) => {
                // Get first creative (image) if available
                const creativeUrl = campaign.creatives && campaign.creatives.length > 0 
                  ? campaign.creatives[0] 
                  : null;
                
                const handleBannerPress = async () => {
                  if (campaign.conversionUrl) {
                    try {
                      // Track click if needed
                      // await adCampaignService.updateMetrics(campaign._id, { clicks: 1, increment: true });
                      await Linking.openURL(campaign.conversionUrl);
                    } catch (err) {
                      console.error('[Dashboard] Error opening conversion URL:', err);
                    }
                  }
                };

                return (
                  <TouchableOpacity
                    key={campaign._id}
                    activeOpacity={0.9}
                    onPress={handleBannerPress}
                    disabled={!campaign.conversionUrl}
                  >
                    <View style={styles.offerWrapper}>
                      <LinearGradient
                        colors={['#15803d', '#166534', '#14532d']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.offerCard}
                      >
                        {/* Pattern Circles */}
                        <View style={[styles.patternCircle, { top: -30, right: -30, width: 120, height: 120 }]} />
                        <View style={[styles.patternCircle, { bottom: -20, left: -20, width: 80, height: 80 }]} />
                        <View style={[styles.patternCircle, { top: 40, right: 30, width: 60, height: 60 }]} />
                        
                        <View style={styles.offerContent}>
                          {creativeUrl ? (
                            // Display campaign creative (image)
                            <View style={styles.adBannerImageContainer}>
                              <Image
                                source={{ uri: creativeUrl }}
                                style={styles.adBannerImage}
                                resizeMode="contain"
                              />
                            </View>
                          ) : (
                            // Fallback to text-based banner for campaign without creative
                            <>
                              <View style={styles.offerBadge}>
                                <Feather name="zap" size={10} color="#FBBF24" />
                                <Text style={styles.offerBadgeText}>SPECIAL OFFER</Text>
                              </View>
                              <Text style={styles.offerTitle} numberOfLines={2}>
                                {campaign.name || 'Special Offer'}
                              </Text>
                              {campaign.budget && campaign.budget > 0 && (
                                <Text style={styles.offerDescription} numberOfLines={2}>
                                  Check out our latest deals and offers!
                                </Text>
                              )}
                              {campaign.conversionUrl && (
                                <View style={styles.offerFooter}>
                                  <TouchableOpacity 
                                    style={styles.learnMoreButton}
                                    onPress={handleBannerPress}
                                  >
                                    <Text style={styles.learnMoreText}>Learn More</Text>
                                    <Feather name="arrow-right" size={13} color="#15803d" />
                                  </TouchableOpacity>
                                </View>
                              )}
                            </>
                          )}
                        </View>
                      </LinearGradient>
                    </View>
                  </TouchableOpacity>
                );
            })}
          </View>
        ) : null}

        {/* Quick Actions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.quickSectionTitle}>Quick Actions</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate("AppTabs", { screen: "inventory" })}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={['#f0fdf4', '#dcfce7']}
              style={styles.actionIcon}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Feather name="package" size={isSmallScreen ? 17 : 20} color="#15803d" strokeWidth={2.5} />
            </LinearGradient>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Manage Inventory</Text>
              <Text style={styles.actionSubtitle}>Update stock levels</Text>
            </View>
            <View style={styles.actionChevron}>
              <Feather name="chevron-right" size={18} color="#15803d" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate("AppTabs", { screen: "cart" })}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={['#EFF6FF', '#DBEAFE']}
              style={styles.actionIcon}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Feather name="shopping-cart" size={isSmallScreen ? 17 : 20} color="#3B82F6" strokeWidth={2.5} />
            </LinearGradient>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Manage Cart</Text>
              <Text style={styles.actionSubtitle}>View active carts</Text>
            </View>
            <View style={styles.actionChevron}>
              <Feather name="chevron-right" size={18} color="#3B82F6" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate("AppTabs", { screen: "purchase-history" })}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={['#FDF2F8', '#FCE7F3']}
              style={styles.actionIcon}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Feather name="trending-up" size={isSmallScreen ? 17 : 20} color="#EC4899" strokeWidth={2.5} />
            </LinearGradient>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>View Purchases</Text>
              <Text style={styles.actionSubtitle}>Track order history</Text>
            </View>
            <View style={styles.actionChevron}>
              <Feather name="chevron-right" size={18} color="#EC4899" />
            </View>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* View All Products Modal */}
      <Modal
        visible={showAllProductsModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowAllProductsModal(false)}
      >
        <AllNewProductsModal
          products={newProducts}
          onClose={() => {
            setShowAllProductsModal(false);
            setSelectedProductDropdown(null);
          }}
          onAddToInventory={handleAddToInventory}
          onAddToCart={handleAddToCart}
          isAddingProduct={isAddingProduct}
        />
      </Modal>
    </View>
  );
}