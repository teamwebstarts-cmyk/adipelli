import React, { useState, useEffect, useCallback, useMemo, useRef, memo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Modal,
  Alert,
  Dimensions,
  StyleSheet,
  Image,
  Platform,
} from 'react-native';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import {
  User,
  Package,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  AlertCircle,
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
  Store,
  ArrowRight,
  Clock,
} from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../types/navigation";

type NavProp = NativeStackNavigationProp<any>;

import { inventoryService, storeService, cartService, productService, adCampaignService } from '../../services';
import { IInventory, InventoryStatus } from '@adipeli/shared-types/src/inventory';
import { IStore } from '@adipeli/shared-types/src/store';
import { ICart, CartItemStatus } from '@adipeli/shared-types/src/cart';
import { IProduct } from '@adipeli/shared-types/src/product';
import { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import { useAuth } from '../../hooks/useAuth';
import { prefetchCache } from '../../utils/prefetchCache';
import { useDashboardQuery } from '../../hooks/useDashboardQuery';
import { useInventoryMarginQuery, inventoryMarginQueryKeys } from '../../hooks/useInventoryMarginQuery';
import { useFeedback, handleApiError, FeedbackProvider } from '../../components/FeedbackSystem';
import { useSession } from '../../contexts/SessionContext';
import { Skeleton, SkeletonCard } from '../../components/SkeletonLoader';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import { cartEvents } from '../../utils/cartEvents';
import { SettingsFlowHeader } from '../../components/SettingsFlowHeader';
import { styles } from './styles';
import { DashboardFigmaMainScroll, MarginProfitFigmaScreen } from './DashboardFigmaUI';
import {
  storeNotFoundTitleStyle,
  storeNotFoundSubtitleStyle,
  storeNotFoundCtaLabelStyle,
} from '../../styles/storeNotFoundEmptyState';
import {
  pendingApprovalHeaderStyle,
  pendingApprovalScrollContent,
} from '../../styles/pendingApprovalEmptyState';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;
const isShortScreen = SCREEN_HEIGHT < 700;
const isLargeScreen = SCREEN_WIDTH > 414;
const CARD_WIDTH = (SCREEN_WIDTH - (isSmallScreen ? 40 : 48)) / 2;

// Memoized product image to prevent re-renders and image reloads
const ProductImage = memo(({ imageUri, containerStyle }: { imageUri: string | null; containerStyle: any }) => {
  if (!imageUri) return null;
  return (
    <View style={containerStyle}>
      <Image
        source={{ uri: imageUri }}
        style={{ width: '100%', height: '100%', borderRadius: isSmallScreen ? 16 : 18 }}
        resizeMode="contain"
      />
    </View>
  );
});

const ProductCard = memo(({
  product,
  onAddToInventory,
  onAddToCart,
  isAddingProduct,
  onViewDetails,
}: {
  product: IProduct;
  onAddToInventory: (product: IProduct) => void;
  onAddToCart: (product: IProduct) => void;
  isAddingProduct: boolean;
  onViewDetails?: (product: IProduct) => void;
}) => {
  const imageUri = product.images && Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : null;
  return (
    <View style={[allNewProductsStyles.productCard, { width: CARD_WIDTH }]}>
      {product.tags && product.tags.includes('new') && (
        <View style={allNewProductsStyles.newBadge}>
          <Sparkles size={9} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={allNewProductsStyles.newBadgeText}>NEW</Text>
        </View>
      )}

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => onViewDetails && onViewDetails(product)}
      >
        {imageUri ? (
          <ProductImage imageUri={imageUri} containerStyle={allNewProductsStyles.productIconContainer} />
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
      </TouchableOpacity>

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
});

const AllNewProductsModalContent = ({
  products,
  onClose,
  onAddToInventory,
  onAddToCart,
  isAddingProduct,
  onViewDetails,
}: {
  products: IProduct[];
  onClose: () => void;
  onAddToInventory: (product: IProduct, suppressFeedback?: boolean) => Promise<void>;
  onAddToCart: (product: IProduct, suppressFeedback?: boolean) => Promise<void>;
  isAddingProduct: boolean;
  onViewDetails?: (product: IProduct) => void;
}) => {
  const modalFeedback = useFeedback();
  const allProductsInsets = useSafeAreaInsets();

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
    <SafeAreaView style={allNewProductsStyles.container} edges={['bottom', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />
      <SettingsFlowHeader
        title="All New Products"
        subtitle={`${products.length} fresh items added today`}
        onPressBack={onClose}
        headerStyle={{
          paddingTop: allProductsInsets.top + (isSmallScreen ? 8 : 10),
        }}
      />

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
                onViewDetails={onViewDetails}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// Wrapper component with its own FeedbackProvider for modal-specific toasts
const AllNewProductsModal = (props: {
  products: IProduct[];
  onClose: () => void;
  onAddToInventory: (product: IProduct, suppressFeedback?: boolean) => Promise<void>;
  onAddToCart: (product: IProduct, suppressFeedback?: boolean) => Promise<void>;
  isAddingProduct: boolean;
  onViewDetails?: (product: IProduct) => void;
}) => {
  return (
    <View style={{ flex: 1 }}>
      <FeedbackProvider>
        <AllNewProductsModalContent {...props} />
      </FeedbackProvider>
    </View>
  );
};

const allNewProductsStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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

type BannerItem = { id: string; imageUrl: string; link?: string };

const getGreeting = () => {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good Morning';
  if (h >= 12 && h < 17) return 'Good Afternoon';
  if (h >= 17 && h < 21) return 'Good Evening';
  return 'Good Night';
};

const formatUsd = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export default function SellerDashboard() {
  const feedback = useFeedback();
  const navigation = useNavigation<NavProp>();
  const queryClient = useQueryClient();
  const { user, store: authStore, isLoading: authLoading } = useAuth();
  const { isLoggedIn } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const dashboardQuery = useDashboardQuery(authStore?._id, user?._id);
  const marginQuery = useInventoryMarginQuery(authStore?._id, user?._id);
  const hasCachedData = Boolean(dashboardQuery.data);

  const navigationRef = useRef(navigation);
  navigationRef.current = navigation;
  const lastCartBadgeRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  // Track last synced data to avoid redundant state updates (prevents image re-renders)
  const lastSyncedDataRef = useRef<string | null>(null);

  // Sync React Query cache to state so revisits show instantly (iOS + Android)
  // Only update when data actually changed to prevent unnecessary re-renders of product images
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const d = dashboardQuery.data;
    if (!d || !isMountedRef.current) return;
    // Shallow compare: avoid redundant updates when refetch returns same data
    const dataKey = `${d.inventoryItems?.length ?? 0}-${d.carts?.length ?? 0}-${(d.newProducts ?? []).map((p: any) => p?._id).join(',')}-${d.unreadNotificationCount ?? 0}`;
    if (lastSyncedDataRef.current === dataKey) return;
    lastSyncedDataRef.current = dataKey;

    setInventoryItems(d.inventoryItems);
    setCarts(d.carts);
    setNewProducts(d.newProducts);
    setUnreadNotificationCount(d.unreadNotificationCount);
    if (d.carts?.length) {
      const total = d.carts[0].items?.reduce((s: number, i: any) => s + (i.qty || 0), 0) ?? 0;
      if (lastCartBadgeRef.current !== total) {
        lastCartBadgeRef.current = total;
        const nav = navigationRef.current;
        setTimeout(() => {
          try { (nav as any)?.setParams?.({ cartBadgeCount: total }); } catch (_) { }
        }, 0);
      }
    }
  }, [dashboardQuery.data]);

  // Dashboard data
  const [inventoryItems, setInventoryItems] = useState<IInventory[]>([]);
  const [store, setStore] = useState<IStore | null>(null);
  const [carts, setCarts] = useState<ICart[]>([]);
  const [newProducts, setNewProducts] = useState<IProduct[]>([]);
  const [showAllProductsModal, setShowAllProductsModal] = useState(false);
  const [selectedProductDropdown, setSelectedProductDropdown] = useState<string | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [adBanners, setAdBanners] = useState<BannerItem[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [marginModalVisible, setMarginModalVisible] = useState(false);

  // Handle navigation resets
  const route = useRoute();
  const params = route.params as { reset?: number; openNewProductsModal?: boolean } | undefined;
  const resetParam = params?.reset;
  const openNewProductsModal = params?.openNewProductsModal;
  
  useFocusEffect(
    useCallback(() => {
      if (resetParam) {
        setShowAllProductsModal(false);
        setMarginModalVisible(false);
        
        // Clear the param after handling it
        try {
          (navigation as any).setParams({ reset: undefined });
        } catch (_) {}
      } else if (openNewProductsModal) {
        setShowAllProductsModal(true);
        // Clear the param after handling it
        try {
          (navigation as any).setParams({ openNewProductsModal: undefined });
        } catch (_) {}
      }

      return () => {
        // Ensure modals don't persist when navigating away via bottom tabs or back actions
        setShowAllProductsModal(false);
        setMarginModalVisible(false);
      };
    }, [resetParam, openNewProductsModal, navigation])
  );

  // Treat prefetch cache or local state as "has data" so focus from Inventory shows content instantly
  const hasAnyData = hasCachedData || inventoryItems.length > 0 || carts.length > 0;
  // Show skeleton only when we have no data at all and are still loading
  const isInitialDashboardLoading = !hasAnyData && (authLoading || dashboardQuery.isLoading || !dashboardQuery.isFetched);

  // --- Dynamic Ad Banners (audience: customers) ---
  useEffect(() => {
    let cancelled = false;
    const fetchBanners = async () => {
      try {
        const campaigns = await adCampaignService.getActive({
          audience: 'customers',
          adminOnly: true,
        });
        const list = Array.isArray(campaigns) ? campaigns : [];

        // Flatten `creatives[]` so multiple uploaded/generated photos become a carousel.
        const mapped: BannerItem[] = [];
        for (const c of list as IAdCampaign[]) {
          const cfg = c.bannerConfig as { backgroundImage?: string; bannerLink?: string; buttonLink?: string } | undefined;
          const link = cfg?.bannerLink || cfg?.buttonLink;

          const creatives = Array.isArray(c.creatives) ? (c.creatives as string[]).filter(Boolean) : [];
          const fallbackImage = cfg?.backgroundImage;
          const images = creatives.length > 0 ? creatives : (fallbackImage ? [fallbackImage] : []);

          images.forEach((imageUrl, idx) => {
            mapped.push({
              id: `${(c as any)._id}:${idx}`,
              imageUrl,
              link:
                typeof link === 'string' && (link.startsWith('http://') || link.startsWith('https://'))
                  ? link
                  : undefined,
            });
          });
        }

        if (!cancelled) setAdBanners(mapped);
      } catch (e) {
        if (!cancelled) setAdBanners([]);
      }
    };
    fetchBanners();
    return () => { cancelled = true; };
  }, [user?._id]);

  // Fetch dashboard data. silentRefetch = true: no loading spinners (background refetch on focus).
  const fetchDashboardData = async (isRefresh = false, silentRefetch = false) => {
    if (!isMountedRef.current) return;
    const currentStore = authStore || store;

    if (!currentStore?._id) {
      if (isMountedRef.current) {
        setIsRefreshing(false);
        setInventoryItems([]);
        setCarts([]);
      }
      return;
    }

    try {
      if (!silentRefetch && isMountedRef.current) {
        if (isRefresh) {
          setIsRefreshing(true);
        } else {
          setIsLoading(true);
        }
      }

      console.log('[Dashboard] Fetching data for storeId:', currentStore._id);

      // Fetch inventory data - get single inventory for store
      try {
        const inventory = await inventoryService.getByStore(currentStore._id);
        if (isMountedRef.current) setInventoryItems(inventory ? [inventory] : []);
        if (inventory && user?._id) {
          prefetchCache.setInventory(currentStore._id, inventory);
        }
        console.log('[Dashboard] Loaded inventory with', inventory?.products?.length || 0, 'products');
      } catch (inventoryErr: any) {
        if (isMountedRef.current) setInventoryItems([]);
      }
      if (!isMountedRef.current) return;

      // Use authStore if available, otherwise fetch from API
      if (authStore) {
        if (isMountedRef.current) setStore(authStore);
      } else {
        try {
          const stores = await storeService.find({ ownerId: user?._id });
          if (stores && stores.length > 0 && isMountedRef.current) {
            setStore(stores[0]);
          }
        } catch (storeErr) { }
      }
      if (!isMountedRef.current) return;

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
            // Update navigation params to refresh badge count (defer to avoid update depth)
            const nav = navigationRef.current;
            if (isMountedRef.current) {
              setTimeout(() => {
                try { (nav as any)?.setParams?.({ cartBadgeCount: totalItems }); } catch (_) { }
              }, 0);
              setCarts([shoppingCart]);
            }
            console.log('[Dashboard] Loaded shopping cart with', totalItems, 'items');
          } else {
            if (isMountedRef.current) setCarts([]);
          }
        } catch (cartErr) {
          if (isMountedRef.current) setCarts([]);
        }
      } else {
        if (isMountedRef.current) setCarts([]);
      }
      if (!isMountedRef.current) return;

      // Fetch new products (tag = "new")
      try {
        const fetchedNewProducts = await productService.find({ tag: 'new' });
        if (isMountedRef.current) {
          setNewProducts(fetchedNewProducts || []);
          console.log('[Dashboard] Loaded', fetchedNewProducts?.length || 0, 'new products');
        }
      } catch (productErr) {
        if (isMountedRef.current) setNewProducts([]);
      }

    } catch (err: any) {
      if (isMountedRef.current) {
        const errorMessage = getUserFriendlyErrorMessage(err);
        feedback.error(errorMessage || 'Failed to load dashboard');
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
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

    let cancelled = false;
    // Show prefetched data immediately so first paint is instant - only when we have no data
    // (prevents overwriting React Query cache / sync result with partial prefetch which causes stats flicker)
    const cachedInv = prefetchCache.getInventory(currentStoreId);
    if (cachedInv && !cancelled) {
      setInventoryItems((prev) => (prev.length === 0 ? [cachedInv] : prev));
    }
    const cachedCart = prefetchCache.getCart(currentStoreId, userId);
    if (cachedCart?.mappedItems?.length && !cancelled) {
      const count = cachedCart.mappedItems.reduce((s: number, i: any) => s + (i.quantity || 0), 0);
      setTimeout(() => {
        if (!cancelled) try { (navigationRef.current as any)?.setParams?.({ cartBadgeCount: count }); } catch (_) { }
      }, 0);
    }

    requestAnimationFrame(() => {
      if (cancelled) return;
      fetchDashboardData();
      hasLoadedDataRef.current = true;
    });
    return () => { cancelled = true; };
  }, [authStore?._id, user?._id, authLoading]);

  // On focus (e.g. back from Inventory after quick add): show cache instantly only when empty, then refetch in background (no spinner)
  // Use refs for fetchDashboardData and dashboardQuery so this callback stays stable and doesn't cause infinite re-runs.
  // IMPORTANT: Only apply prefetch when we have NO data - prefetch has limit 30, so overwriting full data causes stats flicker
  const inventoryItemsLengthRef = useRef(inventoryItems.length);
  inventoryItemsLengthRef.current = inventoryItems.length;
  useFocusEffect(
    useCallback(() => {
      const currentStoreId = authStore?._id || store?._id;
      const userId = user?._id;
      if (!currentStoreId || !userId || authLoading) return;

      // Apply prefetch cache only when we have no inventory data - prevents overwriting full data with partial (limit 30) which causes stats flicker
      const hasInventory = inventoryItemsLengthRef.current > 0;
      if (!hasInventory) {
        const cachedInv = prefetchCache.getInventory(currentStoreId);
        if (cachedInv) setInventoryItems([cachedInv]);
      }
      const cachedCart = prefetchCache.getCart(currentStoreId, userId);
      if (cachedCart?.mappedItems?.length) {
        const count = cachedCart.mappedItems.reduce((s: number, i: any) => s + (i.quantity || 0), 0);
        setTimeout(() => {
          try { (navigationRef.current as any)?.setParams?.({ cartBadgeCount: count }); } catch (_) { }
        }, 0);
      }

      // Single background refetch only (avoid duplicate fetch - fetchDashboardData was redundant)
      dashboardQueryRef.current?.refetch();
      marginQuery.refetch().catch(() => { });
    }, [authStore?._id, store?._id, user?._id, authLoading, marginQuery.refetch])
  );

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    Promise.all([
      dashboardQuery.refetch(),
      marginQuery.refetch().catch(() => undefined),
    ]).finally(() => {
      if (isMountedRef.current) setIsRefreshing(false);
    });
  }, [dashboardQuery, marginQuery.refetch]);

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
        totalCarts: carts.length || 0,
      };
    }

    const products = inventory.products;
    const totalProducts = products.length;

    let outOfStock = 0;
    let lowStock = 0;
    let inStock = 0;

    products.forEach((invProduct: any) => {
      const status = invProduct.status || InventoryStatus.IN_STOCK;
      const statusStr = typeof status === 'string' ? status : status.toString();

      if (statusStr === InventoryStatus.OUT_OF_STOCK || statusStr.toLowerCase() === 'out_of_stock') {
        outOfStock++;
      } else if (statusStr === InventoryStatus.LOW_STOCK || statusStr.toLowerCase() === 'low_stock') {
        lowStock++;
      } else if (statusStr === InventoryStatus.IN_STOCK || statusStr.toLowerCase() === 'in_stock') {
        inStock++;
      } else {
        inStock++;
      }
    });

    return {
      totalProducts,
      outOfStock,
      lowStock,
      inStock,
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

      // Only update if the count actually changed; defer to next tick to avoid update depth loop
      if (prevAlertCountRef.current !== alertCount) {
        prevAlertCountRef.current = alertCount;
        const nav = navigationRef.current;
        setTimeout(() => {
          try {
            (nav as any)?.setParams?.({ badgeCount: alertCount });
          } catch (error) {
            console.log('[Dashboard] Navigation params update skipped:', error);
          }
        }, 0);
      }

      return () => { };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stats.outOfStock, stats.lowStock])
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

      // Check if product already exists (needed for API call - use updateQuantity vs add)
      const existingProductIndex = currentInventory
        ? (currentInventory.products || []).findIndex(
          (p: any) => String(p.productId?._id || p.productId) === String(product._id)
        )
        : -1;

      if (currentInventory) {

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
      // When product already exists: use updateQuantity with 'add' so stock increments instead of being replaced
      const productExists = existingProductIndex !== -1;
      const inventoryId = currentInventory?._id;

      const apiCall = productExists && inventoryId
        ? inventoryService.updateQuantity(inventoryId, String(product._id), 1, 'add')
        : inventoryService.add({
          storeId: authStore._id,
          productId: product._id,
          quantity: 1,
          thresholdLow: 5,
        });

      apiCall.then(async () => {
        queryClient.invalidateQueries({ queryKey: inventoryMarginQueryKeys.summary(authStore._id) });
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

  const handleViewProductDetails = useCallback((product: IProduct, fromModal: boolean = false) => {
    try {
      setShowAllProductsModal(false);
      (navigation as any).navigate('AppTabs', {
        screen: 'inventory',
        params: { fromDashboardProduct: product, navToken: Date.now(), openNewProductsModalOnBack: fromModal },
      });
    } catch (error) {
      console.log('[Dashboard] Navigation to product detail skipped:', error);
    }
  }, [navigation]);

  const marginSummary = marginQuery.data;
  const totalInventoryValue =
    marginQuery.isError
      ? '—'
      : marginQuery.isLoading && !marginSummary
        ? '…'
        : formatUsd(marginSummary?.totalInventoryValue ?? 0);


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
              <Text style={styles.headerGreetingLabel}>Welcome back</Text>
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

  // Use authStore (from AuthContext) for this check — local `store` state starts null and causes a flash
  if (user && !authStore && !authLoading) {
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
          <Text style={storeNotFoundTitleStyle(isSmallScreen, isShortScreen)}>
            Store Not Found
          </Text>

          {/* Subtitle */}
          <Text style={storeNotFoundSubtitleStyle(isSmallScreen, isShortScreen)}>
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
              <Text style={storeNotFoundCtaLabelStyle(isSmallScreen, isShortScreen)}>
                Set Up Store
              </Text>
              <ArrowRight color="#FFFFFF" size={16} strokeWidth={2.5} />
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // Show pending approval state when store exists but is not verified
  // Use authStore (from AuthContext) as source of truth — it updates when approval poll completes; local `store` can be stale
  const storeForVerification = authStore || store;
  if (user && storeForVerification && !storeForVerification.verified) {
    return (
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
              <Text style={styles.headerTitle}>Dashboard</Text>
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
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: '#ffffff', paddingBottom: 0 }]}>
      <StatusBar barStyle="light-content" backgroundColor="#083b30" />

      <DashboardFigmaMainScroll
        greetingHi={`${getGreeting()}${user?.name ? `, ${user.name.split(' ')[0]}` : ''}! 👋`}
        greetingSub="Here's your store overview"
        userName={user?.name || user?.email || 'User'}
        unreadNotificationCount={unreadNotificationCount}
        onPressNotifications={() => navigation.navigate("AppTabs", { screen: "alerts" })}
        adBanners={adBanners}
        totalInventoryValue={isInitialDashboardLoading ? '…' : totalInventoryValue}
        outOfStock={stats.outOfStock}
        lowStock={stats.lowStock}
        onPressTotalInventory={() => {
          setMarginModalVisible(true);
          marginQuery.refetch().catch(() => undefined);
        }}
        onPressOutOfStock={() => {
          (navigation as any).navigate('AppTabs', {
            screen: 'inventory',
            params: { statusFilter: 'Out of Stock', forceList: true, navToken: Date.now() },
          });
        }}
        onPressLowStock={() => {
          (navigation as any).navigate('AppTabs', {
            screen: 'inventory',
            params: { statusFilter: 'Low Stock', forceList: true, navToken: Date.now() },
          });
        }}
        newProducts={newProducts}
        onPressViewAllNew={() => setShowAllProductsModal(true)}
        onPressProduct={(product) => handleViewProductDetails(product, false)}
        onAddToInventory={handleAddToInventory}
        onAddToCart={handleAddToCart}
        isAddingProduct={isAddingProduct}
        isInitialLoading={isInitialDashboardLoading}
        refreshing={isRefreshing}
        onRefresh={onRefresh}
      />

      {/* View All Products Modal */}
      <Modal
        visible={showAllProductsModal}
        animationType="slide"
        transparent={false}
        presentationStyle="fullScreen"
        statusBarTranslucent={Platform.OS === 'android'}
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
          onViewDetails={(product) => handleViewProductDetails(product, true)}
        />
      </Modal>

      <Modal
        visible={marginModalVisible}
        animationType="slide"
        transparent={false}
        presentationStyle="fullScreen"
        statusBarTranslucent={Platform.OS === 'android'}
        onRequestClose={() => setMarginModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
          <StatusBar barStyle="light-content" backgroundColor="#083b30" />
          <MarginProfitFigmaScreen
            onBack={() => setMarginModalVisible(false)}
            formatUsd={formatUsd}
            isLoading={Boolean(marginQuery.isLoading && !marginSummary)}
            isError={Boolean(marginQuery.isError)}
            onRetry={() => marginQuery.refetch()}
            potentialProfit={marginSummary ? formatUsd(marginSummary.potentialGrossProfit) : '—'}
            avgMarginPct={marginSummary ? `${Math.round(marginSummary.averageMarginPercent ?? 0)}%` : '—'}
            costTotal={marginSummary ? formatUsd(marginSummary.totalValueCostPrice) : '—'}
            sellingTotal={marginSummary ? formatUsd(marginSummary.totalValueSellingPrice) : '—'}
            totalSku={marginSummary ? String(marginSummary.totalSku) : '—'}
            totalUnits={marginSummary ? String(marginSummary.totalUnits) : '—'}
          />
        </View>
      </Modal>
    </View>
  );
}