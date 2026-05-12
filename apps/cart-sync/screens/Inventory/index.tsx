import React, { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Switch,
  TouchableOpacity,
  Pressable,
  ScrollView,
  FlatList,
  Modal,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Platform,
  InteractionManager,
  Animated,
  PanResponder,
  KeyboardAvoidingView,
  LogBox,
  BackHandler,
  Image,
  useWindowDimensions,
} from 'react-native';

// Hide RN warning about FlatList inside ScrollView (dropdown/list overlays).
LogBox.ignoreLogs([
  'VirtualizedLists should never be nested inside plain ScrollViews with the same orientation',
]);
import {
  Search,
  SlidersHorizontal,
  Plus,
  Edit2,
  Trash2,
  Camera,
  X,
  Check,
  ChevronLeft,
  Package,
  ShoppingCart,
  TrendingUp,
  Filter,
  Download,
  PackagePlus,
  PackageMinus,
  Zap,
  Layers,
  AlertCircle,
  Info,
  Store,
  ArrowRight,
  Clock,
  Flag,
  Tag,
  FileText,
  CircleDollarSign,
  Percent,
} from 'lucide-react-native';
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
import { inventoryService, productService, uploadService, categoryService, cartService, storeProductConfigService } from '../../services';
import { IInventory, InventoryStatus } from '@adipeli/shared-types/src/inventory';
import { IProduct } from '@adipeli/shared-types/src/product';
import { UserRole } from '@adipeli/shared-types/src/user';
import { useAuth } from '../../hooks/useAuth';
import { useInventoryQuery } from '../../hooks/useInventoryQuery';
import { prefetchCache } from '../../utils/prefetchCache';
import { queryClient } from '../../lib/queryClient';
import { dashboardQueryKeys } from '../../hooks/useDashboardQuery';
import { pickPhotoForStore, validateFileSize } from '../../utils/imagePickerHelper';
import { useFeedback } from '../../components/FeedbackSystem';
import { Skeleton, SkeletonCard, ProductCardSkeleton } from '../../components/SkeletonLoader';
import { useNavigation, useRoute, NavigationProp, useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler';
import { TourGuide, TourStep } from '../../components/TourGuide';
import { userService } from '../../services';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { UPCScannerModal } from '../../components/UPCScannerModal';
import { useSession } from '../../contexts/SessionContext';
import { ProductStockHistoryChart } from './ProductStockHistoryChart';
import { ReportIssueModal } from '../../components/ReportIssueModal';
import { ModalDimmedBackdrop } from '../../components/ModalDimmedBackdrop';
import { cartEvents } from '../../utils/cartEvents';
import { CartItemStatus } from '@adipeli/shared-types/src/cart';
import QuickAddModal from './QuickAddModal';
import FilterProductsModal from './FilterProductsModal';
import PendingReviewModal from './PendingReviewModal';
import QuickStockUpdateModal from './QuickStockUpdateModal';
import HeaderBottomAccentStrip from './HeaderBottomAccentStrip';
import { bottomNavContentInset } from '../constants/bottomNav';
import {
  HEADER_BAND_SCALE,
  HEADER_BACK_MARGIN_LEFT_PT,
  FIGMA_SEARCH_FIELD_H_PT,
  FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT,
} from '../constants/screenHeader';

/** Figma Inventory frame 101:2484 — header band height scales with shared raster (see screenHeader). */
const FIGMA_INV_HEADER_H = 262 * HEADER_BAND_SCALE;
const FIGMA_INV_HEADER_BOTTOM_PAD = FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT;
const FIGMA_W = 428;
/** Figma tile grid — frame 101:2945 */
const FIGMA_TILE_W = 190;
const FIGMA_TILE_H_PT = 248.935;
const FIGMA_TILE_COL_GAP_PT = 10.09;
const FIGMA_TILE_ROW_GAP_PT = 9.745;
const FIGMA_TILE_PADDING_X_PT = (FIGMA_TILE_W - 167.381) / 2;

const INV = {
  headerGreen: '#083b30',
  accentYellow: '#ffc508',
  primaryText: '#070606',
  bodyText: '#2a2929',
  muted: '#9f9e9e',
  inStock: '#04c129',
  cardBorder: '#f3f3f3',
  thumbBorder: '#f8f8f8',
  actionBorder: '#e6e6e6',
  screenBg: '#ffffff',
};

const INV_ASSETS = {
  bodyGradientBg: require('../../assets/images/dashboard/body-gradient-bg.png'),
  headerBgShared: require('../../assets/images/dashboard/header-bg.png'),
  backChevron: require('../../assets/images/dashboard/back-chevron-figma.png'),
  iconSearch: require('../../assets/images/inventory/icon-search.png'),
  iconBarcode: require('../../assets/images/inventory/icon-barcode.png'),
  iconFilterTile: require('../../assets/images/inventory/icon-filter-tile.png'),
  iconHistory: require('../../assets/images/inventory/icon-history.png'),
  iconGrid: require('../../assets/images/inventory/icon-list-view-active.png'),
  iconList: require('../../assets/images/inventory/icon-grid-view.png'),
  iconAddBox: require('../../assets/images/inventory/icon-add-box.png'),
  iconMinus: require('../../assets/images/inventory/icon-minus-red.png'),
  iconPlus: require('../../assets/images/inventory/icon-plus-green.png'),
  lineV: require('../../assets/images/inventory/line-vertical.png'),
  dotInStock: require('../../assets/images/inventory/dot-in-stock.png'),
  dotLow: require('../../assets/images/inventory/dot-low-stock.png'),
  iconCartEnd: require('../../assets/images/inventory/icon-cart-end.png'),
  fabBg: require('../../assets/images/inventory/fab-bg.png'),
  iconHelpComposite: require('../../assets/images/inventory/icon-help-composite.png'),
  productThumb: require('../../assets/images/inventory/product-thumb.png'),
  tileQtyMinus: require('../../assets/images/inventory/tile-qty-minus.png'),
  tileQtyPlus: require('../../assets/images/inventory/tile-qty-plus.png'),
};

function invU(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

function invCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 6,
  };
}

function invTileCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

const categoryDropdownStyles = StyleSheet.create({
  dropdownPanel: {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  optionRow: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionText: {
    fontFamily: 'Parkinsans_500Medium',
    fontSize: 14,
    color: '#111827',
  },
  optionSubText: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 12,
    color: '#6B7280',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 12,
  },
});

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;
const isShortScreen = SCREEN_HEIGHT < 700;

// Helper function to format product name as "brand + name"
const formatProductName = (product: any): string => {
  const brand = product.brand || '';
  const name = product.name || 'Unknown Product';
  return brand ? `${brand} ${name}` : name;
};

const SWIPE_DELETE_WIDTH = 88;
const SWIPE_DELETE_THRESHOLD = 60;

// Swipeable list row: swipe left to reveal delete; release past threshold or tap delete to trigger onDelete
const SwipeableListCard = React.memo(({
  children,
  onDelete,
  disabled,
}: {
  children: React.ReactNode;
  onDelete: () => void;
  disabled?: boolean;
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const currentOffset = useRef(0);
  const gestureStartRef = useRef(0);
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const panResponder = useRef(
    PanResponder.create({
      // Return false so taps reach child buttons (Edit, Add to Cart); only capture swipe via onMoveShouldSetPanResponder
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (disabledRef.current) return false;
        const { dx, dy } = gestureState;
        return Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8;
      },
      onPanResponderGrant: () => {
        gestureStartRef.current = currentOffset.current;
      },
      onPanResponderMove: (_, gestureState) => {
        if (disabledRef.current) return;
        const { dx } = gestureState;
        const value = Math.max(-SWIPE_DELETE_WIDTH, Math.min(0, gestureStartRef.current + dx));
        translateX.setValue(value);
      },
      onPanResponderRelease: (_, gestureState) => {
        if (disabledRef.current) return;
        const { dx, vx } = gestureState;
        const endPosition = gestureStartRef.current + dx;
        const shouldOpen = endPosition < -SWIPE_DELETE_THRESHOLD || vx < -0.25;
        if (shouldOpen) {
          currentOffset.current = -SWIPE_DELETE_WIDTH;
          Animated.spring(translateX, {
            toValue: -SWIPE_DELETE_WIDTH,
            useNativeDriver: true,
            friction: 8,
            tension: 80,
          }).start();
        } else {
          currentOffset.current = 0;
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            friction: 8,
            tension: 80,
          }).start();
        }
      },
    })
  ).current;

  const handleDeletePress = useCallback(() => {
    onDelete();
  }, [onDelete]);

  return (
    <View style={styles.swipeableRow}>
      <View style={styles.swipeableDeleteBack} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.swipeableDeleteButton}
          onPress={handleDeletePress}
          activeOpacity={0.8}
          disabled={disabled}
        >
          <Trash2 color="#FFFFFF" size={22} strokeWidth={2.5} />
          <Text style={styles.swipeableDeleteText}>Delete</Text>
        </TouchableOpacity>
      </View>
      <Animated.View
        style={[styles.swipeableFront, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
});

// Product Stock Input Component with internal state to prevent keyboard closing
const ProductStockInput = React.memo(({
  product,
  productId,
  stockValue,
  isLoading,
  isSelected,
  onStockChange,
  onToggleSelect
}: {
  product: IProduct;
  productId: string;
  stockValue: string;
  isLoading: boolean;
  isSelected: boolean;
  onStockChange: (value: string) => void;
  onToggleSelect: () => void;
}) => {
  const [internalValue, setInternalValue] = useState(stockValue);
  const onStockChangeRef = useRef(onStockChange);
  const isControlledRef = useRef(false);

  // Update ref when onStockChange changes
  useEffect(() => {
    onStockChangeRef.current = onStockChange;
  }, [onStockChange]);

  // Only sync with prop value if it changes externally
  // This prevents re-renders when typing
  useEffect(() => {
    if (stockValue !== internalValue && !isControlledRef.current) {
      setInternalValue(stockValue);
    }
    isControlledRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stockValue]);

  const handleChange = useCallback((text: string) => {
    isControlledRef.current = true;
    const numericValue = text.replace(/[^0-9]/g, '');
    setInternalValue(numericValue);
    // Call parent handler immediately
    onStockChangeRef.current(numericValue);
  }, []);

  return (
    <TouchableOpacity
      style={[
        styles.productCard,
        isSelected && styles.productCardSelected
      ]}
      onPress={onToggleSelect}
      activeOpacity={0.7}
    >
      <View style={styles.productCardLeft}>
        <View style={[styles.productCardImage, isSelected && styles.productCardImageSelected]}>
          {product.images && Array.isArray(product.images) && product.images.length > 0 && product.images[0] ? (
            <Image
              source={{ uri: product.images[0] }}
              style={{ width: '100%', height: '100%', borderRadius: 12 }}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.productEmoji}>📦</Text>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.productCardTitle, isSelected && styles.productCardTitleSelected]} numberOfLines={2}>
            {formatProductName(product)}
          </Text>
          <Text style={[styles.productCardBrand, isSelected && styles.productCardBrandSelected]} numberOfLines={1}>
            {product.sizeOrVariant || product.brand || 'No brand'}
          </Text>
          {/* <Text style={[styles.productCardPrice, isSelected && styles.productCardPriceSelected]}>
            {product.currency || 'INR'} {product.price?.toFixed(2) || '0.00'}
          </Text> */}
        </View>
      </View>
      <View style={styles.productStockInput}>
        <TextInput
          style={[styles.stockInput, isSelected && styles.stockInputSelected]}
          placeholder="Qty"
          placeholderTextColor={isSelected ? "#FFFFFF" : "#9CA3AF"}
          keyboardType="number-pad"
          value={internalValue}
          onChangeText={handleChange}
          editable={!isLoading && isSelected}
          selectTextOnFocus={false}
          autoCorrect={false}
          autoCapitalize="none"
          caretHidden={false}
          showSoftInputOnFocus={true}
        />
      </View>
    </TouchableOpacity>
  );
});

ProductStockInput.displayName = 'ProductStockInput';

const VALID_STATUS_FILTERS = ['In Stock', 'Low Stock', 'Out of Stock'];

const InventoryManagement = () => {
  const navigation = useNavigation<NavigationProp<any>>();
  const route = useRoute();
  const { user, store, isLoading: authLoading, refreshAuthInfo } = useAuth();
  const { isLoggedIn } = useSession();
  const [currentScreen, setCurrentScreen] = useState('list');
  const [cameFromDashboard, setCameFromDashboard] = useState(false);
  const [cameFromModal, setCameFromModal] = useState(false);
  const [viewMode, setViewMode] = useState('list');
  const [searchInputValue, setSearchInputValue] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [showUpcScanner, setShowUpcScanner] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [pendingQueueVisible, setPendingQueueVisible] = useState(false);
  const [pendingQueueItems, setPendingQueueItems] = useState<IProduct[]>([]);
  const [loadingPendingQueue, setLoadingPendingQueue] = useState(false);
  const [quickAddVisible, setQuickAddVisible] = useState(false);
  const [quickStockSubmitting, setQuickStockSubmitting] = useState(false);
  const [autoPopulateVisible, setAutoPopulateVisible] = useState(false);
  const [categoryProductsVisible, setCategoryProductsVisible] = useState(false);
  const [reportIssueVisible, setReportIssueVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Apply status filter and optional product detail params from navigation.
  // - statusFilter: applied when navigating from Dashboard stats cards.
  // - fromDashboardProduct: when provided, opens the detail screen for that product.
  // When user leaves inventory (e.g. to another tab) and comes back, params are cleared on blur.
  // NOTE: Use primitive deps (statusFilter, productId) — route.params is a new object every render
  // which would cause infinite loop when Tab Navigator re-renders.
  const navigationRef = useRef(navigation);
  navigationRef.current = navigation;
  const params = route.params as {
    statusFilter?: string;
    fromDashboardProduct?: IProduct;
    forceList?: boolean;
    navToken?: number;
    openNewProductsModalOnBack?: boolean;
  } | undefined;
  const statusFilterParam = params?.statusFilter ?? '';
  const fromProductId = params?.fromDashboardProduct?._id ?? '';
  const forceListParam = params?.forceList === true;
  const navTokenParam = params?.navToken ?? 0;
  const openNewProductsModalOnBackParam = params?.openNewProductsModalOnBack;
  useFocusEffect(
    useCallback(() => {
      const statusFilter = params?.statusFilter;
      const forceList = params?.forceList === true;

      // Force Inventory root list when navigation intent comes from dashboard cards/actions.
      if (forceList) {
        setCurrentScreen('list');
        setSelectedProduct(null);
        setCameFromDashboard(false);
        setCameFromModal(false);
      }

      if (statusFilter && VALID_STATUS_FILTERS.includes(statusFilter)) {
        setSelectedStatus(statusFilter);
      } else {
        setSelectedStatus('All');
      }

      if (params?.fromDashboardProduct && !forceList) {
        const p = params.fromDashboardProduct;
        const detailProduct: any = {
          ...p,
          name: p.name,
          category: p.category,
          brand: p.brand,
          images: p.images,
          upc: p.upc,
          tag: p.tag || 'new',
          status: 'In Stock',
          stock: 0,
          inventoryId: undefined,
          productInventoryId: p._id ?? p.productId,
          productId: p.productId,
          image: '📦',
        };
        setSelectedProduct(detailProduct);
        setCurrentScreen('detail');
        setCameFromDashboard(true);
        setCameFromModal(!!params.openNewProductsModalOnBack);
      }

      return () => {
        try {
          (navigationRef.current as any).setParams({
            statusFilter: undefined,
            fromDashboardProduct: undefined,
            forceList: undefined,
            navToken: undefined,
            openNewProductsModalOnBack: undefined,
          });
        } catch (_) { }
      };
    }, [statusFilterParam, fromProductId, forceListParam, navTokenParam, openNewProductsModalOnBackParam])
  );
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [detailProductPrice, setDetailProductPrice] = useState('');
  const [detailCostPrice, setDetailCostPrice] = useState('');
  const [detailDealPrice, setDetailDealPrice] = useState('');
  const [detailDealDescription, setDetailDealDescription] = useState('');
  const [detailDealEnabled, setDetailDealEnabled] = useState(false);
  const [detailProductDescription, setDetailProductDescription] = useState('');
  const [detailStoreConfigLoading, setDetailStoreConfigLoading] = useState(false);
  const [detailStoreConfigSaving, setDetailStoreConfigSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMoreInventory, setIsLoadingMoreInventory] = useState(false);
  const feedback = useFeedback();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();

  const detailInventoryProductId = useMemo(() => {
    if (!selectedProduct) return '';
    const id = selectedProduct.productInventoryId ?? selectedProduct.productId ?? selectedProduct._id;
    return id ? String(id) : '';
  }, [selectedProduct]);

  const canViewPendingQueue =
    user?.role === UserRole.OWNER || user?.role === UserRole.STORE_MANAGER;

  const canViewStoreProductConfigs =
    user?.role === UserRole.ADMIN || user?.role === UserRole.OWNER || user?.role === UserRole.STORE_MANAGER;

  const pendingReviewModalRows = useMemo(
    () =>
      pendingQueueItems.map((item) => ({
        id: String(item._id ?? ''),
        title: item.name || 'Product',
        category: item.category,
        sku: item.upc != null ? String(item.upc) : undefined,
        imageUri: item.images?.[0],
      })),
    [pendingQueueItems],
  );

  const [storeProductPriceByProductId, setStoreProductPriceByProductId] = useState<Record<string, number>>({});
  const storeProductPriceFetchedRef = useRef<Set<string>>(new Set());

  // Use smooth loader to prevent flickering
  const inventoryQuery = useInventoryQuery(store?._id);
  const hasCachedInventory = Boolean(inventoryQuery.data);

  // Store inventory items from API
  const [inventoryItems, setInventoryItems] = useState<IInventory[]>([]);
  const [totalInventoryProducts, setTotalInventoryProducts] = useState<number | null>(null);
  // Server-side search result (when searchQuery is non-empty)
  const [inventorySearchResult, setInventorySearchResult] = useState<IInventory[]>([]);
  const [isSearchingInventory, setIsSearchingInventory] = useState(false);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchQueryRef = useRef('');

  // Store products from backend
  const [allProducts, setAllProducts] = useState<IProduct[]>([]);
  const [quickAddProducts, setQuickAddProducts] = useState<IProduct[]>([]);
  const [isLoadingQuickAddProducts, setIsLoadingQuickAddProducts] = useState(false);
  const [categoryCountsFromServer, setCategoryCountsFromServer] = useState<Record<string, number>>({});
  const quickAddSearchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const categoryProductsSearchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [productCategories, setProductCategories] = useState<string[]>([]);
  const [isLoadingProductCategories, setIsLoadingProductCategories] = useState(false);
  const [selectedCategoryForView, setSelectedCategoryForView] = useState<string>('');
  const [categoryProducts, setCategoryProducts] = useState<IProduct[]>([]);
  const [isLoadingCategoryProducts, setIsLoadingCategoryProducts] = useState(false);
  const [isLoadingMoreCategoryProducts, setIsLoadingMoreCategoryProducts] = useState(false);
  const isLoadingMoreCategoryProductsRef = useRef(false);
  const [isAddingProductsToInventory, setIsAddingProductsToInventory] = useState(false);
  const [isSelectingAllInCategory, setIsSelectingAllInCategory] = useState(false);
  const loadedCategoryProductsCountRef = useRef(0); // displayed count (after dedupe)
  const categoryProductsFetchedRef = useRef(0);     // total fetched from API (for skip param)
  const categoryProductsHasReachedEndRef = useRef(false);
  const [productStockInputs, setProductStockInputs] = useState<{ [key: string]: string }>({});
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [quickAddSearchQuery, setQuickAddSearchQuery] = useState('');
  const [categoryProductsSearchQuery, setCategoryProductsSearchQuery] = useState('');
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const handleHardwareBack = () => {
        if (currentScreen === 'detail') {
          if (cameFromDashboard) {
            setCurrentScreen('list');
            setSelectedProduct(null);
            setCameFromDashboard(false);
            const shouldOpenModal = cameFromModal;
            setCameFromModal(false);
            (navigation as any).navigate('home', { openNewProductsModal: shouldOpenModal });
            return true; // We handled it
          }
          setCurrentScreen('list');
          setSelectedProduct(null);
          return true;
        }
        if (currentScreen === 'form') {
          setCurrentScreen('list');
          return true;
        }
        return false;
      };

      const backHandler = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
      return () => backHandler.remove();
    }, [currentScreen, cameFromDashboard, cameFromModal, navigation])
  );

  // Tour guide state and refs
  const [showTourGuide, setShowTourGuide] = useState(false);
  const headerQuickAddRef = useRef<View | null>(null);
  const searchBarRef = useRef<View | null>(null);
  const filterButtonRef = useRef<View | null>(null);
  const viewToggleRef = useRef<View | null>(null);
  const productListRef = useRef<View | null>(null);
  const isFocused = useIsFocused();

  // Ensure quick tour never shows when Inventory screen is not active
  useEffect(() => {
    if (!isFocused && showTourGuide) {
      setShowTourGuide(false);
    }
  }, [isFocused, showTourGuide]);

  // Load per-store pricing / deal config on product detail (inventory items only)
  useEffect(() => {
    if (currentScreen !== 'detail' || !store?._id || !selectedProduct?.inventoryId || !detailInventoryProductId) {
      return;
    }
    let cancelled = false;
    setDetailStoreConfigLoading(true);
    storeProductConfigService
      .get(store._id, detailInventoryProductId)
      .then((doc) => {
        if (cancelled) return;
        if (doc != null && typeof doc === 'object' && 'storeId' in doc) {
          setDetailProductPrice(doc.productPrice != null ? String(doc.productPrice) : '');
          setDetailCostPrice(doc.costPrice != null ? String(doc.costPrice) : '');
          const enabled =
            doc.dealPrice != null || (doc.dealDescription ?? '').trim().length > 0;
          setDetailDealEnabled(enabled);
          setDetailDealPrice(enabled && doc.dealPrice != null ? String(doc.dealPrice) : '');
          setDetailDealDescription(enabled ? (doc.dealDescription ?? '') : '');
          setDetailProductDescription(doc.productDescription ?? '');
        } else {
          setDetailProductPrice('');
          setDetailCostPrice('');
          setDetailDealEnabled(false);
          setDetailDealPrice('');
          setDetailDealDescription('');
          setDetailProductDescription('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetailProductPrice('');
          setDetailCostPrice('');
          setDetailDealEnabled(false);
          setDetailDealPrice('');
          setDetailDealDescription('');
          setDetailProductDescription('');
        }
      })
      .finally(() => {
        if (!cancelled) setDetailStoreConfigLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentScreen, store?._id, selectedProduct?.inventoryId, detailInventoryProductId]);

  // Stable handler for search input - immediate UI update, debounced search (like Cart)
  const handleSearchChange = useCallback((text: string) => {
    setSearchInputValue(text);
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    searchDebounceRef.current = setTimeout(() => {
      setSearchQuery(text);
      searchDebounceRef.current = null;
    }, 400);
  }, []);

  // Clear search handler
  const handleClearSearch = useCallback(() => {
    setSearchInputValue('');
    setSearchQuery('');
    setInventorySearchResult([]);
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
  }, []);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = null;
      }
    };
  }, []);
  // Map inventory status to UI status
  const mapStatusToUI = (status: InventoryStatus): string => {
    switch (status) {
      case InventoryStatus.IN_STOCK:
        return 'In Stock';
      case InventoryStatus.LOW_STOCK:
        return 'Low Stock';
      case InventoryStatus.OUT_OF_STOCK:
        return 'Out of Stock';
      default:
        return 'Unknown';
    }
  };

  // Convert inventory items to UI product format
  // Convert inventory products array to UI products
  // Each inventory has a products array, each with productId, quantity, thresholdLow, status
  const inventoryToProducts = (inventories: IInventory[]): any[] => {
    return inventories.flatMap((inv) => {
      // Each inventory has a products array
      if (!inv.products || inv.products.length === 0) {
        return [];
      }

      const populatedProducts = (inv as any).products || [];

      // Map each product in the inventory to a UI product
      return populatedProducts.map((invProduct: any, index: number) => {
        // invProduct is the inventory product with productId, quantity, thresholdLow, status
        // The productId can be either a populated object (with product data) or a string ID
        // Extract productId as string - handle both populated objects and string IDs
        let productId: string;
        let product: any = {};

        if (typeof invProduct.productId === 'string') {
          // productId is a string, so we don't have product data
          // Set product to empty object to avoid accessing properties on a string
          productId = invProduct.productId;
          product = {};
        } else if (invProduct.productId && typeof invProduct.productId === 'object') {
          // productId is a populated object with product data
          product = invProduct.productId;
          productId = String(invProduct.productId._id || invProduct.productId);
        } else {
          // Fallback case
          productId = String(invProduct.productId || '');
          product = {};
        }

        // Check if product data is incomplete (when productId is a string, data hasn't loaded yet)
        const isDataIncomplete = typeof invProduct.productId === 'string' ||
          !product.name ||
          product.name === 'Unknown Product' ||
          (!product.brand && !product.name);

        const configPrice = storeProductPriceByProductId[productId];

        return {
          id: `${inv._id}-${index}`,
          inventoryId: inv._id || '',
          productInventoryId: productId, // Use the extracted string product ID
          name: product.name || 'Unknown Product',
          description: product.description || '',
          category: product.category || 'Uncategorized',
          brand: product.brand || '', // Use empty string instead of 'Unknown' to prevent "Unknown Unknown"
          upc: product.upc || '',
          sizeOrVariant: product.sizeOrVariant || '',
          // Show price only when the store has configured it.
          // When storeProductConfig has no productPrice, we keep it empty to avoid showing "$0".
          price: configPrice != null ? String(configPrice) : '',
          stock: invProduct.quantity?.toString() || '0',
          barcode: product.barcode || '',
          image: '📦',
          images: product.images || [],
          status: mapStatusToUI(invProduct.status),
          variants: product.variants || 'Standard',
          storeId: inv.storeId,
          productId: productId,
          thresholdLow: invProduct.thresholdLow || 0,
          isDataIncomplete, // Flag to indicate if product data is still loading
          tag: product.tag || 'old' // "new" = admin/user added (not editable), "old" = editable
        };
      });
    });
  };

  // Refs to prevent multiple simultaneous calls and infinite loops
  const fetchingProductsRef = useRef(false);
  const hasFetchedProductsRef = useRef(false);
  const hasFetchedInventoryRef = useRef(false);

  // Batch loading for main inventory list
  const INVENTORY_BATCH_SIZE = 30;
  const CATEGORY_PRODUCTS_BATCH = 40;
  const loadedInventoryCountRef = useRef(0);
  const inventoryHasReachedEndRef = useRef(false);
  const isFetchingInventoryMoreRef = useRef(false);

  // Fetch inventory in batches (limit/skip). loadMore: append; isRefresh: reset and fetch first batch.
  // silent: when true with isRefresh, no refresh spinner (e.g. auto-refresh on focus from Dashboard)
  const fetchInventory = useCallback(async (showLoading: boolean = false, isRefresh: boolean = false, loadMore: boolean = false, silent: boolean = false) => {
    if (!store?._id) {
      if (!loadMore) {
        setInventoryItems([]);
        hasFetchedInventoryRef.current = true;
        setIsInitialLoading(false);
      }
      if (isRefresh && !silent) setIsRefreshing(false);
      return;
    }

    if (loadMore && (isFetchingInventoryMoreRef.current || inventoryHasReachedEndRef.current)) return;
    if (!loadMore && !isRefresh && hasFetchedInventoryRef.current && inventoryItems.length > 0) return;

    try {
      if (!loadMore) {
        if (isRefresh && !silent) setIsRefreshing(true);
        else if (!hasFetchedInventoryRef.current) setIsInitialLoading(true);
      } else {
        isFetchingInventoryMoreRef.current = true;
        setIsLoadingMoreInventory(true);
      }

      const skip = loadMore ? loadedInventoryCountRef.current : 0;
      const limit = INVENTORY_BATCH_SIZE;
      const inventory = await inventoryService.getByStore(store._id, { limit, skip });
      const totalProducts = (inventory as any)?.totalProducts ?? (inventory?.products?.length ?? 0);

      if (inventory) {
        const newProducts = inventory.products || [];
        if (!loadMore) setTotalInventoryProducts(totalProducts);
        if (loadMore) {
          setInventoryItems(prev => {
            if (prev.length === 0) return [inventory];
            const inv = { ...prev[0], products: [...(prev[0].products || []), ...newProducts] };
            return [inv];
          });
          loadedInventoryCountRef.current += newProducts.length;
        } else {
          setInventoryItems([inventory]);
          loadedInventoryCountRef.current = newProducts.length;
          if (isRefresh || !hasFetchedInventoryRef.current) {
            prefetchCache.setInventory(store._id, inventory);
            queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all });
          }
        }
        if (newProducts.length < limit || loadedInventoryCountRef.current >= totalProducts) {
          inventoryHasReachedEndRef.current = true;
        }
      } else if (!loadMore) {
        setInventoryItems([]);
        setTotalInventoryProducts(0);
        loadedInventoryCountRef.current = 0;
        inventoryHasReachedEndRef.current = true;
      }

      hasFetchedInventoryRef.current = true;
      setIsInitialLoading(false);
    } catch (err: any) {
      console.error('[Inventory] Error fetching inventory:', err);
      if (!loadMore) {
        const errorMessage = getUserFriendlyErrorMessage(err);
        feedback.error(errorMessage || 'Failed to load inventory');
        setInventoryItems([]);
      }
      hasFetchedInventoryRef.current = true;
      setIsInitialLoading(false);
    } finally {
      if (isRefresh && !silent) setIsRefreshing(false);
      if (loadMore) {
        isFetchingInventoryMoreRef.current = false;
        setIsLoadingMoreInventory(false);
      }
    }
  }, [store?._id, feedback]);

  // Pull-to-refresh handler: reset and fetch first batch
  const onRefresh = useCallback(() => {
    loadedInventoryCountRef.current = 0;
    inventoryHasReachedEndRef.current = false;
    hasFetchedInventoryRef.current = false;
    fetchInventory(false, true, false);
  }, [fetchInventory]);

  // When Inventory gains focus (e.g. from Dashboard after adding product), silent refetch to show updates without pull-to-refresh
  useFocusEffect(
    useCallback(() => {
      if (store?._id && hasFetchedInventoryRef.current) {
        loadedInventoryCountRef.current = 0;
        inventoryHasReachedEndRef.current = false;
        fetchInventory(false, true, false, true);
      }
    }, [store?._id, fetchInventory])
  );

  // Load more inventory when scrolling near bottom (only when not searching)
  const handleLoadMoreInventory = useCallback(() => {
    if (searchQuery.trim()) return;
    if (inventoryHasReachedEndRef.current || isFetchingInventoryMoreRef.current) return;
    fetchInventory(false, false, true);
  }, [fetchInventory, searchQuery]);

  // Fetch products for Quick Add (query-based: optional search, limit). Used when modal opens and when search changes.
  const fetchQuickAddProducts = useCallback(async (search?: string) => {
    if (fetchingProductsRef.current) return;
    try {
      fetchingProductsRef.current = true;
      setIsLoadingQuickAddProducts(true);
      setIsLoadingProducts(true);
      const trimmed = search?.trim();
      const isSearch = Boolean(trimmed);
      // Quick Add and category counts: verified catalog only (pending submissions live in the pending queue).
      const params = isSearch ? { search: trimmed, limit: 50 } : { limit: 50 };
      const products = await productService.find(params);
      let productsArray: IProduct[] = Array.isArray(products) ? products : (products as any)?.data ?? (products as any)?.products ?? [];
      setQuickAddProducts(productsArray);
      // IMPORTANT: don't overwrite the base catalog (`allProducts`) with a searched subset.
      // Quick Add search should be temporary; clearing it must still show all products/categories.
      if (!isSearch) setAllProducts(productsArray);
      if (productsArray.length > 0) {
        const uniqueCategories = Array.from(new Set(productsArray.map(p => p.category).filter(Boolean)));
        setCategories(uniqueCategories.sort());
      } else {
        setCategories([]);
      }
    } catch (err: any) {
      console.error('[Inventory] Error fetching Quick Add products:', err);
      feedback.error(getUserFriendlyErrorMessage(err) || 'Failed to load products');
      setQuickAddProducts([]);
      // If this was a search, keep the base catalog/categories intact.
      // Only clear base when the base (non-search) fetch fails.
      if (!(search && search.trim())) {
        setAllProducts([]);
        setCategories([]);
      }
    } finally {
      setIsLoadingQuickAddProducts(false);
      setIsLoadingProducts(false);
      fetchingProductsRef.current = false;
    }
  }, [feedback]);

  useEffect(() => {
    if (!pendingQueueVisible || !canViewPendingQueue) return;
    let cancelled = false;
    (async () => {
      setLoadingPendingQueue(true);
      try {
        const rows = await productService.findPending();
        if (!cancelled) setPendingQueueItems(Array.isArray(rows) ? rows : []);
      } catch (err: any) {
        if (!cancelled) {
          setPendingQueueItems([]);
          feedback.error(getUserFriendlyErrorMessage(err) || 'Could not load pending products');
        }
      } finally {
        if (!cancelled) setLoadingPendingQueue(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pendingQueueVisible, canViewPendingQueue, feedback]);

  // Legacy fetch all products (used by Refresh button in modal - now query-based)
  const fetchAllProducts = useCallback(() => fetchQuickAddProducts(), [fetchQuickAddProducts]);

  // Note: We use batch loading (fetchInventory) instead of syncing inventoryQuery.data,
  // so tab switch uses prefetch cache (first 30) then we load more on scroll.

  // Track previous store ID to detect changes
  const prevStoreIdRef = useRef<string | null>(null);
  const fetchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Clear any pending fetch timeout
    if (fetchTimeoutRef.current) {
      clearTimeout(fetchTimeoutRef.current);
      fetchTimeoutRef.current = null;
    }

    // If auth is done and there's no store, mark loading as complete immediately
    if (!authLoading && !store?._id) {
      setIsInitialLoading(false);
      hasFetchedInventoryRef.current = true;
      return;
    }

    // Reset loading state if store changed
    if (store?._id !== prevStoreIdRef.current && prevStoreIdRef.current !== null) {
      hasFetchedInventoryRef.current = false;
      loadedInventoryCountRef.current = 0;
      inventoryHasReachedEndRef.current = false;
      setTotalInventoryProducts(null);
      setIsInitialLoading(true);
    }
    prevStoreIdRef.current = store?._id || null;

    if (store?._id && !authLoading && !hasFetchedInventoryRef.current) {
      const cached = prefetchCache.getInventory(store._id);
      if (cached) {
        setInventoryItems([cached]);
        const productCount = cached?.products?.length ?? 0;
        const total = (cached as any)?.totalProducts ?? productCount;
        setTotalInventoryProducts(total);
        loadedInventoryCountRef.current = productCount;
        inventoryHasReachedEndRef.current = productCount >= total || productCount < INVENTORY_BATCH_SIZE;
        hasFetchedInventoryRef.current = true;
        setIsInitialLoading(false);
        return;
      }
      // Defer fetch until after tab switch animation so Inventory tab feels instant
      const task = InteractionManager.runAfterInteractions(() => {
        fetchInventory(false, false, false);
      });
      return () => task.cancel();
    }

    // Cleanup function
    return () => {
      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
        fetchTimeoutRef.current = null;
      }
    };
  }, [store?._id, fetchInventory, authLoading]);

  // Server-side search when searchQuery changes (query already debounced in handleSearchChange)
  useEffect(() => {
    const q = searchQuery.trim();
    searchQueryRef.current = q;
    if (!store?._id) {
      setInventorySearchResult([]);
      return;
    }
    if (!q) {
      setInventorySearchResult([]);
      setIsSearchingInventory(false);
      return;
    }
    if (q.length < 2) {
      setInventorySearchResult([]);
      setIsSearchingInventory(false);
      return;
    }
    setIsSearchingInventory(true);
    inventoryService
      .getByStore(store._id, { search: q })
      .then((inventory) => {
        if (searchQueryRef.current !== q) return;
        setInventorySearchResult(inventory ? [inventory] : []);
      })
      .catch((err) => {
        if (searchQueryRef.current !== q) return;
        console.error('[Inventory] Search error:', err);
        setInventorySearchResult([]);
      })
      .finally(() => {
        if (searchQueryRef.current === q) setIsSearchingInventory(false);
      });
  }, [searchQuery, store?._id]);

  // Fetch category counts on modal open (lightweight). Fallback: load small product batch if no category source yet.
  useEffect(() => {
    if (!(quickAddVisible || autoPopulateVisible) || !store?._id) return;
    const task = InteractionManager.runAfterInteractions(() => {
      if (Object.keys(categoryCountsFromServer).length === 0) {
        productService.getCategoryCounts()
          .then((counts) => setCategoryCountsFromServer(counts || {}))
          .catch(() => setCategoryCountsFromServer({}));
      }
      // If no category source yet (counts + productCategories empty), fetch small batch for category list
      if (Object.keys(categoryCountsFromServer).length === 0 && productCategories.length === 0 && quickAddProducts.length === 0 && !isLoadingQuickAddProducts) {
        fetchQuickAddProducts();
      }
    });
    return () => task.cancel();
  }, [quickAddVisible, autoPopulateVisible, store?._id, categoryCountsFromServer, productCategories.length, quickAddProducts.length, isLoadingQuickAddProducts, fetchQuickAddProducts]);

  // Debounced server-side search for Quick Add (400ms for fewer API calls with thousands of products)
  // When search is empty, do NOT refetch – use already-loaded data so modal opens instantly without loading.
  useEffect(() => {
    if (quickAddSearchDebounceRef.current) {
      clearTimeout(quickAddSearchDebounceRef.current);
      quickAddSearchDebounceRef.current = null;
    }
    if (!(quickAddVisible || autoPopulateVisible) || !store?._id) return;
    const q = quickAddSearchQuery.trim();
    if (!q) return;
    quickAddSearchDebounceRef.current = setTimeout(() => {
      fetchQuickAddProducts(q);
      quickAddSearchDebounceRef.current = null;
    }, 400);
    return () => {
      if (quickAddSearchDebounceRef.current) clearTimeout(quickAddSearchDebounceRef.current);
    };
  }, [quickAddSearchQuery, quickAddVisible, autoPopulateVisible, store?._id, fetchQuickAddProducts]);

  // Fetch product-type categories for Quick Add and product form
  useEffect(() => {
    if (authLoading) return;

    const fetchProductCategories = async () => {
      setIsLoadingProductCategories(true);
      try {
        const fetched = await categoryService.find({ type: "products" });
        const names = (fetched || [])
          .map((c: { name?: string }) => c.name)
          .filter((name): name is string => Boolean(name));
        setProductCategories(names.sort());
      } catch (err: any) {
        console.error("[Inventory] Error fetching product categories:", err);
        setProductCategories([]);
      } finally {
        setIsLoadingProductCategories(false);
      }
    };

    fetchProductCategories();
  }, [authLoading]);

  // Tour guide logic - show only on Inventory list screen and only after store is verified
  useFocusEffect(
    useCallback(() => {
      const checkAndShowTour = async () => {
        // Only show tour on list screen, not on form or detail screens
        if (currentScreen !== 'list') {
          return;
        }

        if (!user?._id || authLoading || isInitialLoading) {
          return; // Wait for auth and initial load to complete
        }

        // Only show quick tour after store is verified
        if (!store?.verified) {
          return;
        }

        // Don't show tour if modals are open
        if (filterVisible || pendingQueueVisible || quickAddVisible || autoPopulateVisible || categoryProductsVisible) {
          return;
        }

        // Show tour automatically only once (server flag or local fallback if API failed)
        const serverSeen = (user as { inventoryTourViewed?: boolean }).inventoryTourViewed === true;
        let localSeen = false;
        try {
          const tourKey = `inventory_tour_completed_${user._id}`;
          localSeen = (await AsyncStorage.getItem(tourKey)) === 'true';
        } catch {
          // ignore
        }
        const hasSeenTour = serverSeen || localSeen;
        if (!hasSeenTour) {
          setTimeout(() => {
            if (currentScreen === 'list' && !filterVisible && !pendingQueueVisible && !quickAddVisible && !autoPopulateVisible && !categoryProductsVisible) {
              setShowTourGuide(true);
            }
          }, 1500);
        }
      };

      checkAndShowTour();
      // When leaving Inventory, hide tour so it never appears on other screens
      return () => {
        setShowTourGuide(false);
      };
    }, [user?._id, store?.verified, (user as { inventoryTourViewed?: boolean } | null)?.inventoryTourViewed, authLoading, isInitialLoading, currentScreen, filterVisible, pendingQueueVisible, quickAddVisible, autoPopulateVisible, categoryProductsVisible])
  );

  // Handle tour guide completion – persist on server; fallback to local if API fails (e.g. timeout)
  const handleTourComplete = useCallback(async () => {
    setShowTourGuide(false);
    const userId = user?._id;
    if (!userId) return;

    const tourKey = `inventory_tour_completed_${userId}`;
    try {
      await userService.update(String(userId), { inventoryTourViewed: true });
      await refreshAuthInfo();
    } catch (error) {
      console.error('[Inventory] Error saving tour completion:', error);
      // Fallback: mark as completed locally so user won't see tour again on this device
      try {
        await AsyncStorage.setItem(tourKey, 'true');
      } catch (e) {
        console.warn('[Inventory] Could not save tour completion locally', e);
      }
      await refreshAuthInfo();
    }
  }, [user?._id, refreshAuthInfo]);

  // Tour guide steps configuration
  const tourSteps: TourStep[] = [
    {
      id: 'quick-add',
      title: 'Quick Add Products',
      description: 'Use the lightning bolt button to quickly add multiple products to your inventory from your product catalog.',
      targetRef: headerQuickAddRef as React.RefObject<View | null>,
      position: 'bottom',
      offset: { x: 0, y: 0 },
    },
    {
      id: 'search',
      title: 'Search Products',
      description: 'Search for products by name, brand, SKU, or UPC. The search updates as you type to help you find items quickly.',
      targetRef: searchBarRef as React.RefObject<View | null>,
      position: 'bottom',
      offset: { x: 0, y: 0 },
    },
    {
      id: 'filters',
      title: 'Filter Your Inventory',
      description: 'Filter products by category or stock status (In Stock, Low Stock, Out of Stock) to focus on what matters.',
      targetRef: filterButtonRef as React.RefObject<View | null>,
      position: 'bottom',
      offset: { x: 0, y: 0 },
    },
    {
      id: 'view-toggle',
      title: 'Switch Views',
      description: 'Toggle between grid and list views. Grid view shows product images, while list view provides more details.',
      targetRef: viewToggleRef as React.RefObject<View | null>,
      position: 'bottom',
      offset: { x: 0, y: 0 },
    },
    {
      id: 'products',
      title: 'Manage Your Products',
      description: 'View all your inventory items here. Tap any product to see details or use quick actions (+/-) to update quantities. Swipe left on a product to delete it from your inventory.',
      targetRef: productListRef as React.RefObject<View | null>,
      position: 'top',
      offset: { x: 0, y: -10 },
    },
  ];

  // Categories for Quick Add: prefer product-type categories or getCategoryCounts (no product load); fallback to product-derived
  const quickAddCategories = useMemo(() => {
    if (productCategories.length > 0) return productCategories;
    const fromCounts = Object.keys(categoryCountsFromServer).filter(Boolean).sort();
    if (fromCounts.length > 0) return fromCounts;
    return categories;
  }, [productCategories, categoryCountsFromServer, categories]);

  // Category product counts: use server counts when available (accurate); else fallback to counts from current product list
  const categoryProductCounts = useMemo(() => {
    if (Object.keys(categoryCountsFromServer).length > 0) return categoryCountsFromServer;
    if (allProducts.length === 0) return {};
    const counts: { [key: string]: number } = {};
    allProducts.forEach(product => {
      if (product.category) {
        counts[product.category] = (counts[product.category] || 0) + 1;
      }
    });
    return counts;
  }, [categoryCountsFromServer, allProducts]);

  // Get product count for a category (case-insensitive fallback for key matching)
  const getCategoryProductCount = useCallback((category: string): number => {
    if (!category) return 0;
    const direct = categoryProductCounts[category];
    if (typeof direct === 'number') return direct;
    const keyLower = category.toLowerCase();
    const found = Object.entries(categoryProductCounts).find(
      ([k]) => k.toLowerCase() === keyLower
    );
    return found ? found[1] : 0;
  }, [categoryProductCounts]);

  const totalProductsFromServer = useMemo(
    () => (Object.keys(categoryCountsFromServer).length > 0
      ? Object.values(categoryCountsFromServer).reduce((a, b) => a + b, 0)
      : null),
    [categoryCountsFromServer]
  );

  // Filter Quick Add categories by search: O(categories + products) - one pass over products for matching categories
  const filteredQuickAddCategories = useMemo(() => {
    if (!quickAddSearchQuery.trim()) return quickAddCategories;
    const q = quickAddSearchQuery.trim().toLowerCase();
    const categoriesWithMatches = new Set<string>();
    for (let i = 0; i < allProducts.length; i++) {
      const p = allProducts[i];
      if (!p.category) continue;
      const nameMatch = formatProductName(p).toLowerCase().includes(q) ||
        (p.name && String(p.name).toLowerCase().includes(q)) ||
        (p.brand && String(p.brand).toLowerCase().includes(q));
      if (nameMatch) categoriesWithMatches.add(p.category);
    }
    return quickAddCategories.filter(cat =>
      cat.toLowerCase().includes(q) || categoriesWithMatches.has(cat)
    );
  }, [quickAddCategories, allProducts, quickAddSearchQuery]);

  // Category products list (search is applied server-side via effect below)
  const filteredCategoryProducts = categoryProducts;

  const hasUserTypedCategorySearchRef = useRef(false);
  // Debounced server-side search for category products (only when user has typed or cleared)
  useEffect(() => {
    if (categoryProductsSearchDebounceRef.current) {
      clearTimeout(categoryProductsSearchDebounceRef.current);
      categoryProductsSearchDebounceRef.current = null;
    }
    if (!categoryProductsVisible || !selectedCategoryForView) return;
    const q = categoryProductsSearchQuery.trim();
    if (!q && !hasUserTypedCategorySearchRef.current) return; // initial open: handleViewCategoryProducts already fetched
    if (q) hasUserTypedCategorySearchRef.current = true;
    categoryProductsSearchDebounceRef.current = setTimeout(() => {
      setIsLoadingCategoryProducts(true);
      loadedCategoryProductsCountRef.current = 0;
      categoryProductsFetchedRef.current = 0;
      categoryProductsHasReachedEndRef.current = false;
      const params = q
        ? { category: selectedCategoryForView, search: q, limit: CATEGORY_PRODUCTS_BATCH, skip: 0 }
        : { category: selectedCategoryForView, limit: CATEGORY_PRODUCTS_BATCH, skip: 0 };
      productService.find(params)
        .then((products: IProduct[] | any) => {
          const arr = Array.isArray(products) ? products : products?.data ?? products?.products ?? [];
          const seen = new Set<string>();
          const deduped = arr.filter((p: any) => {
            const id = String(p._id ?? p.id ?? '');
            if (!id || seen.has(id)) return false;
            seen.add(id);
            return true;
          });
          setCategoryProducts(deduped);
          loadedCategoryProductsCountRef.current = deduped.length;
          categoryProductsFetchedRef.current = arr.length;
          categoryProductsHasReachedEndRef.current = arr.length < CATEGORY_PRODUCTS_BATCH;
        })
        .catch((err) => {
          console.error('[Inventory] Error searching category products:', err);
          setCategoryProducts([]);
        })
        .finally(() => {
          setIsLoadingCategoryProducts(false);
          if (!q) hasUserTypedCategorySearchRef.current = false;
        });
      categoryProductsSearchDebounceRef.current = null;
    }, 400);
    return () => {
      if (categoryProductsSearchDebounceRef.current) clearTimeout(categoryProductsSearchDebounceRef.current);
    };
  }, [categoryProductsSearchQuery, categoryProductsVisible, selectedCategoryForView]);

  // View products by category - load first batch
  const handleViewCategoryProducts = useCallback((category: string) => {
    hasUserTypedCategorySearchRef.current = false;
    setSelectedCategoryForView(category);
    setCategoryProductsSearchQuery('');
    setProductStockInputs({});
    setCategoryProductsVisible(true);
    setAutoPopulateVisible(false);
    setIsLoadingCategoryProducts(true);
    loadedCategoryProductsCountRef.current = 0;
    categoryProductsFetchedRef.current = 0;
    categoryProductsHasReachedEndRef.current = false;
    InteractionManager.runAfterInteractions(() => {
      productService.find({ category, limit: CATEGORY_PRODUCTS_BATCH, skip: 0 })
        .then((products: IProduct[] | any) => {
          const arr = Array.isArray(products) ? products : products?.data ?? products?.products ?? [];
          const seen = new Set<string>();
          const deduped = arr.filter((p: any) => {
            const id = String(p._id ?? p.id ?? '');
            if (!id || seen.has(id)) return false;
            seen.add(id);
            return true;
          });
          setCategoryProducts(deduped);
          loadedCategoryProductsCountRef.current = deduped.length;
          categoryProductsFetchedRef.current = arr.length;
          categoryProductsHasReachedEndRef.current = arr.length < CATEGORY_PRODUCTS_BATCH;
        })
        .catch((err) => {
          console.error('[Inventory] Error viewing category products:', err);
          feedback.error(getUserFriendlyErrorMessage(err) || 'Failed to load products for this category');
          setCategoryProducts([]);
        })
        .finally(() => setIsLoadingCategoryProducts(false));
    });
  }, [feedback]);

  // Select All in category: if not all products loaded, fetch all first then select
  const handleSelectAllInCategory = useCallback(async () => {
    const cat = selectedCategoryForView;
    const q = categoryProductsSearchQuery.trim();
    if (!cat) return;

    const currentProducts = categoryProducts;
    const filteredIds = currentProducts.map((p: any) => p._id as string).filter(Boolean);
    const allFilteredSelected = filteredIds.length > 0 && filteredIds.every(id => selectedProducts.has(id));

    if (allFilteredSelected) {
      const next = new Set(selectedProducts);
      filteredIds.forEach(id => next.delete(id));
      setSelectedProducts(next);
      setProductStockInputs(prev => {
        const newInputs = { ...prev };
        filteredIds.forEach(id => delete newInputs[id]);
        return newInputs;
      });
      return;
    }

    // Select all - fetch all products first if not loaded yet
    if (!categoryProductsHasReachedEndRef.current) {
      setIsSelectingAllInCategory(true);
      try {
        const totalInCat = getCategoryProductCount(cat) || 500;
        const limit = Math.min(2000, totalInCat + 50);
        const params = q
          ? { category: cat, search: q, limit, skip: 0 }
          : { category: cat, limit, skip: 0 };
        const products: IProduct[] | any = await productService.find(params);
        const arr = Array.isArray(products) ? products : products?.data ?? products?.products ?? [];
        const seen = new Set<string>();
        const deduped = arr.filter((p: any) => {
          const id = String(p._id ?? p.id ?? '');
          if (!id || seen.has(id)) return false;
          seen.add(id);
          return true;
        });
        setCategoryProducts(deduped);
        loadedCategoryProductsCountRef.current = deduped.length;
        categoryProductsFetchedRef.current = arr.length;
        categoryProductsHasReachedEndRef.current = arr.length < limit;
        const next = new Set(selectedProducts);
        const defaultInputs: { [key: string]: string } = { ...productStockInputs };
        deduped.forEach((product: any) => {
          const id = product._id as string;
          next.add(id);
          defaultInputs[id] = defaultInputs[id] || '1';
        });
        setSelectedProducts(next);
        setProductStockInputs(defaultInputs);
      } catch (err) {
        feedback.error(getUserFriendlyErrorMessage(err as any) || 'Failed to load all products');
      } finally {
        setIsSelectingAllInCategory(false);
      }
    } else {
      const next = new Set(selectedProducts);
      const defaultInputs: { [key: string]: string } = { ...productStockInputs };
      currentProducts.forEach((product: any) => {
        const id = product._id as string;
        next.add(id);
        defaultInputs[id] = defaultInputs[id] || '1';
      });
      setSelectedProducts(next);
      setProductStockInputs(defaultInputs);
    }
  }, [selectedCategoryForView, categoryProductsSearchQuery, categoryProducts, selectedProducts, productStockInputs, getCategoryProductCount, feedback]);

  // Load more category products on scroll
  const handleLoadMoreCategoryProducts = useCallback(() => {
    const cat = selectedCategoryForView;
    const q = categoryProductsSearchQuery.trim();
    if (!cat || categoryProductsHasReachedEndRef.current || isLoadingMoreCategoryProductsRef.current) return;
    isLoadingMoreCategoryProductsRef.current = true;
    setIsLoadingMoreCategoryProducts(true);
    const skip = categoryProductsFetchedRef.current;
    const params = q
      ? { category: cat, search: q, limit: CATEGORY_PRODUCTS_BATCH, skip }
      : { category: cat, limit: CATEGORY_PRODUCTS_BATCH, skip };
    productService.find(params)
      .then((products: IProduct[] | any) => {
        const arr = Array.isArray(products) ? products : products?.data ?? products?.products ?? [];
        categoryProductsFetchedRef.current += arr.length;
        categoryProductsHasReachedEndRef.current = arr.length < CATEGORY_PRODUCTS_BATCH;
        setCategoryProducts(prev => {
          const existingIds = new Set(prev.map(p => String((p as any)._id ?? (p as any).id ?? '')));
          const newProducts = arr.filter((p: any) => {
            const id = String(p._id ?? p.id ?? '');
            return id && !existingIds.has(id);
          });
          loadedCategoryProductsCountRef.current += newProducts.length;
          return [...prev, ...newProducts];
        });
      })
      .catch(() => { })
      .finally(() => {
        isLoadingMoreCategoryProductsRef.current = false;
        setIsLoadingMoreCategoryProducts(false);
      });
  }, [selectedCategoryForView, categoryProductsSearchQuery]);

  // Stable callbacks for category product list (FlatList) - avoid per-row function creation
  const handleCategoryProductStockChange = useCallback((productId: string, value: string) => {
    setProductStockInputs(prev => {
      const newInputs = { ...prev };
      if (value === '' || value === '0') {
        delete newInputs[productId];
      } else {
        newInputs[productId] = value;
      }
      return newInputs;
    });
  }, []);
  const handleCategoryProductToggleSelect = useCallback((productId: string) => {
    setSelectedProducts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(productId)) {
        newSet.delete(productId);
        setProductStockInputs(prevInputs => {
          const newInputs = { ...prevInputs };
          delete newInputs[productId];
          return newInputs;
        });
      } else {
        newSet.add(productId);
        setProductStockInputs(prevInputs => ({ ...prevInputs, [productId]: '1' }));
      }
      return newSet;
    });
  }, []);

  // Add products from category / auto-populate flow: bulk API + refresh, then success toast and close modals.
  const handleAddProductsToInventory = useCallback(async () => {
    if (isAddingProductsToInventory) return;

    if (!store?._id) {
      Alert.alert('Error', 'Store not found. Please ensure you have a store set up.');
      return;
    }

    if (!user?._id) {
      Alert.alert('Error', 'User not found. Please log in again.');
      return;
    }

    // Get products that are selected and have valid stock inputs
    const productsToAdd = Array.from(selectedProducts)
      .map(productId => {
        if (!productId) return null;
        const stock = productStockInputs[productId] || '1';
        const quantity = parseInt(stock);
        return quantity > 0 && !isNaN(quantity) ? { productId, quantity } : null;
      })
      .filter((item): item is { productId: string; quantity: number } => item !== null);

    if (productsToAdd.length === 0) {
      Alert.alert('Error', 'Please select at least one product to add to inventory');
      return;
    }

    const thresholdLow = 5;
    const bulkItems = productsToAdd.map(({ productId, quantity }) => ({
      productId,
      quantity,
      thresholdLow,
    }));

    try {
      setIsAddingProductsToInventory(true);
      setIsLoading(true);
      console.log(`[Inventory] Adding ${productsToAdd.length} products to inventory...`);

      const result = await inventoryService.bulkAdd({
        storeId: store._id,
        items: bulkItems,
      });

      try {
        await fetchInventory(false);
      } catch (refreshErr) {
        console.error('[Inventory] Error refreshing after add:', refreshErr);
      }

      setProductStockInputs({});
      setSelectedProducts(new Set());
      setCategoryProductsVisible(false);
      setAutoPopulateVisible(false);

      if (result.errors?.length) {
        feedback.error(
          `Only ${result.appliedCount} of ${productsToAdd.length} products were added. Check your connection and try again for the rest.`
        );
      } else {
        feedback.success(
          `Added ${productsToAdd.length} product(s) to inventory successfully`
        );
      }
    } catch (err: any) {
      console.error('[Inventory] Error in handleAddProductsToInventory:', err);
      const errorMessage = getUserFriendlyErrorMessage(err);
      if (err?.response?.status !== 401 && err?.response?.status !== 403) {
        feedback.error(errorMessage || 'Failed to add products to inventory');
      }
    } finally {
      setIsLoading(false);
      setIsAddingProductsToInventory(false);
    }
  }, [store?._id, selectedProducts, productStockInputs, fetchInventory, feedback, isAddingProductsToInventory]);

  // Convert inventory to products for UI. When user has typed search, use server-side search result; otherwise full inventory.
  const displayInventoryItems = useMemo(
    () => (searchQuery.trim() ? inventorySearchResult : inventoryItems),
    [searchQuery, inventorySearchResult, inventoryItems]
  );

  // Load store-specific product prices for the currently visible inventory items (cards in list + grid).
  useEffect(() => {
    if (!store?._id) return;
    if (!canViewStoreProductConfigs) return;

    const visibleProductIds = new Set<string>();
    (displayInventoryItems || []).forEach((inv: any) => {
      (inv?.products || []).forEach((invProduct: any) => {
        const pid =
          typeof invProduct?.productId === 'string'
            ? invProduct.productId
            : invProduct?.productId?._id || invProduct?.productId;
        if (pid) visibleProductIds.add(String(pid));
      });
    });

    const idsToFetch = Array.from(visibleProductIds).filter((pid) => !storeProductPriceFetchedRef.current.has(pid));
    if (idsToFetch.length === 0) return;

    let cancelled = false;
    storeProductConfigService
      .getBatch(store._id, idsToFetch)
      .then((byPid) => {
        if (cancelled) return;
        setStoreProductPriceByProductId((prev) => {
          const next = { ...prev };
          idsToFetch.forEach((pid) => {
            const doc = byPid[pid];
            if (doc && doc.productPrice != null) {
              next[pid] = doc.productPrice;
            }
          });
          return next;
        });
        idsToFetch.forEach((pid) => storeProductPriceFetchedRef.current.add(pid));
      })
      .catch(() => {
        idsToFetch.forEach((pid) => storeProductPriceFetchedRef.current.add(pid));
      });

    return () => {
      cancelled = true;
    };
  }, [displayInventoryItems, store?._id, canViewStoreProductConfigs]);

  // Reset per-store pricing cache when the store changes.
  useEffect(() => {
    setStoreProductPriceByProductId({});
    storeProductPriceFetchedRef.current = new Set();
  }, [store?._id]);
  const products = useMemo(
    () => inventoryToProducts(displayInventoryItems),
    [displayInventoryItems, storeProductPriceByProductId]
  );

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    brand: '',
    price: '',
    costPrice: '',
    stock: '',
    minStock: '',
    maxStock: '',
    sku: '',
    upc: '',
    barcode: '',
    variants: '',
    weight: '',
    dimensions: '',
    manufacturer: '',
    supplier: '',
    warranty: '',
    tags: '',
    notes: '',
    image: '📦'
  });

  // Single update handler like Store Setup - matches their pattern exactly
  const updateField = useCallback((field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const availableCategoryOptions = useMemo(() => {
    const allCats = productCategories || [];
    const input = (formData.category || '').trim().toLowerCase();
    if (!input) return allCats;
    return allCats.filter((cat) => cat.toLowerCase().includes(input));
  }, [productCategories, formData.category]);

  const showCreateCategoryOption = useMemo(() => {
    const input = (formData.category || '').trim();
    if (!input) return false;
    return !productCategories.some(
      (cat) => cat.toLowerCase() === input.toLowerCase()
    );
  }, [productCategories, formData.category]);

  // Handle image upload
  const handleImageUpload = useCallback(async () => {
    try {
      setIsUploadingImage(true);

      // Pick image
      const pickedFile = await pickPhotoForStore();
      if (!pickedFile) {
        setIsUploadingImage(false);
        return;
      }

      // Validate file size
      if (!validateFileSize(pickedFile, 5)) {
        setIsUploadingImage(false);
        return;
      }

      // Upload image
      const uploadedFile = await uploadService.uploadFile(pickedFile);
      setUploadedImageUrl(uploadedFile.url);

      console.log('[Inventory] Image uploaded successfully:', uploadedFile.url);
    } catch (err: any) {
      console.error('[Inventory] Image upload error:', err);
      const errorMessage = getUserFriendlyErrorMessage(err);
      feedback.error(errorMessage || 'Failed to upload image');
    } finally {
      setIsUploadingImage(false);
    }
  }, []);

  const statuses = ['All', 'In Stock', 'Low Stock', 'Out of Stock'];

  // Filter categories for inventory products (used in filter)
  const inventoryCategories = useMemo(() => {
    const cats = ['All', ...Array.from(new Set(products.map(p => p.category).filter(Boolean)))];
    return cats.sort();
  }, [products]);

  // Filter by category and status only (search is done server-side)
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
      const matchesStatus = selectedStatus === 'All' || product.status === selectedStatus;
      return matchesCategory && matchesStatus;
    });
  }, [products, selectedCategory, selectedStatus]);

  const handleSaveProduct = async () => {
    try {
      setIsLoading(true);

      // Validate required fields
      if (!formData.name) {
        Alert.alert('Error', 'Product name is required');
        setIsLoading(false);
        return;
      }
      if (!(formData.upc || '').trim()) {
        Alert.alert('Error', 'UPC is required');
        setIsLoading(false);
        return;
      }

      if (selectedProduct && selectedProduct.inventoryId && selectedProduct.productInventoryId) {
        // Update existing product and inventory
        console.log('[Inventory] Updating product:', selectedProduct.productInventoryId);

        // Map category to ProductCategory enum
        const categoryMap: { [key: string]: string } = {
          'Electronics': 'Electronics',
          'Fashion': 'Fashion',
          'Sports': 'Sports',
          'Home': 'Household',
          'Drinks': 'Drinks',
          'Snacks': 'Snacks',
          'Candy': 'Candy',
          'BakeryPackaged': 'BakeryPackaged',
          'Frozen': 'Frozen',
          'OTCMed': 'OTCMed',
          'PersonalCare': 'PersonalCare',
          'Household': 'Household',
          'Automotive': 'Automotive',
          'TobaccoAlternatives': 'TobaccoAlternatives',
          'HotFoods': 'HotFoods',
          'AlcoholModerate': 'AlcoholModerate',
          'Cigarettes': 'Cigarettes',
        };
        const mappedCategory = categoryMap[formData.category] || formData.category || 'Others';

        // Update product details
        await productService.modify(selectedProduct.productInventoryId, {
          name: formData.name,
          description: formData.description || undefined,
          category: mappedCategory,
          brand: formData.brand || undefined,
          price: formData.price ? parseFloat(String(formData.price)) : undefined,
          barcode: formData.barcode || undefined,
          sku: (formData.sku || '').trim() || undefined,
          upc: formData.upc.trim(),
          sizeOrVariant: formData.variants ? formData.variants.split(',').map((s: string) => s.trim()) : undefined,
          weight: formData.weight ? parseFloat(String(formData.weight)) : undefined,
          tags: formData.tags ? formData.tags.split(',').map((s: string) => s.trim()) : undefined,
        });

        // Update inventory product (quantity, thresholdLow)
        await inventoryService.update(selectedProduct.inventoryId, selectedProduct.productInventoryId, {
          quantity: parseInt(String(formData.stock)) || 0,
          thresholdLow: parseInt(String(formData.minStock)) || 0
        });

        console.log('[Inventory] Product and inventory updated successfully');

        // Reset loading state first to unblock UI
        setIsLoading(false);

        // Reset form and navigate (non-blocking UI update)
        resetForm();
        setCurrentScreen('list');

        // Show success message immediately
        Alert.alert('Success', 'Product and inventory updated successfully');

        // Refresh inventory list in background after a delay to allow UI to update
        // Don't show loading state when refreshing after update
        setTimeout(() => {
          fetchInventory(false).catch(err => {
            console.error('[Inventory] Error refreshing after save:', err);
            // Don't show error to user - product was saved successfully
          });
        }, 300);
      } else {
        // Create new product first
        console.log('[Inventory] Creating new product:', formData.name);

        // Generate a unique productId
        const productId = `PROD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

        // Map category to ProductCategory enum (use "Others" as fallback)
        const categoryMap: { [key: string]: string } = {
          'Electronics': 'Others',
          'Fashion': 'Others',
          'Sports': 'Others',
          'Home': 'Household',
          'Drinks': 'Drinks',
          'Snacks': 'Snacks',
          'Candy': 'Candy',
          'BakeryPackaged': 'BakeryPackaged',
          'Frozen': 'Frozen',
          'OTCMed': 'OTCMed',
          'PersonalCare': 'PersonalCare',
          'Household': 'Household',
          'Automotive': 'Automotive',
          'TobaccoAlternatives': 'TobaccoAlternatives',
          'HotFoods': 'HotFoods',
          'AlcoholModerate': 'AlcoholModerate',
          'Cigarettes': 'Cigarettes',
        };
        const mappedCategory = categoryMap[formData.category] || 'Others';

        if (!store?._id) {
          Alert.alert('Error', 'Store not found. Please ensure you have a store set up.');
          setIsLoading(false);
          return;
        }

        const newProduct = await productService.add({
          productId: productId,
          name: formData.name,
          description: formData.description || undefined,
          category: mappedCategory,
          brand: formData.brand || undefined,
          price: formData.price ? parseFloat(String(formData.price)) : 0,
          currency: 'INR',
          sku: (formData.sku || '').trim() || undefined,
          upc: formData.upc.trim(),
          barcode: formData.barcode || undefined,
          sizeOrVariant: formData.variants ? formData.variants.split(',').map((s: string) => s.trim()) : [],
          weight: formData.weight ? parseFloat(String(formData.weight)) : undefined,
          tags: formData.tags ? formData.tags.split(',').map((s: string) => s.trim()) : [],
          images: uploadedImageUrl ? [uploadedImageUrl] : undefined,
          isCoreCatalog: false,
          pendingInventory: {
            storeId: store._id,
            quantity: parseInt(String(formData.stock), 10) || 0,
            thresholdLow: parseInt(String(formData.minStock), 10) || 0,
          },
        });

        console.log('[Inventory] Product created:', newProduct._id);

        const awaitingApproval = Boolean((newProduct as IProduct & { pendingApproval?: boolean }).pendingApproval);

        if (!awaitingApproval) {
          await inventoryService.add({
            storeId: store._id,
            productId: newProduct._id as string,
            quantity: parseInt(String(formData.stock)) || 0,
            thresholdLow: parseInt(String(formData.minStock)) || 0
          });
        }

        console.log(awaitingApproval ? '[Inventory] Product submitted for approval' : '[Inventory] Product and inventory created successfully');

        // Reset loading state first to unblock UI
        setIsLoading(false);

        // Reset form and navigate (non-blocking UI update)
        resetForm();
        setCurrentScreen('list');

        if (awaitingApproval) {
          feedback.success('Product submitted for admin approval. It will appear in inventory after approval. View pending items with the clock icon next to Filters.');
        } else {
          feedback.success('Product and inventory added successfully');
        }

        // Refresh inventory list in background after a delay to allow UI to update
        // Don't show loading state when refreshing after save
        setTimeout(() => {
          fetchInventory(false).catch(err => {
            console.error('[Inventory] Error refreshing after save:', err);
            // Don't show error to user - product was saved successfully
          });
        }, 300);
      }
    } catch (err: any) {
      console.error('[Inventory] Error saving:', err);
      console.error('[Inventory] Error details:', err?.response?.data || err?.message);

      let errorMessage = err?.response?.data?.message || err?.message || 'Failed to save product and inventory';

      // Handle specific error cases
      if (errorMessage.includes('already exists')) {
        // If inventory already exists, the product might have been added anyway
        // Try to refresh and check if product was added
        try {
          await fetchInventory();
          // If we got here, the refresh worked - product might have been added
          // Reset form and navigate anyway
          resetForm();
          setCurrentScreen('list');
          setIsLoading(false);
          return; // Exit early - don't show error
        } catch (refreshErr) {
          // Refresh failed, show the original error
          errorMessage = 'Product may have been added. Please refresh the list to verify.';
        }
      }

      const friendlyMessage = getUserFriendlyErrorMessage(err);
      feedback.error(friendlyMessage || errorMessage || 'Failed to save product');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatus = (stock: string | number): string => {
    if (stock === null || stock === undefined) return 'Out of Stock';
    const s = typeof stock === 'string' ? parseInt(stock) : stock;
    if (isNaN(s)) return 'Out of Stock';
    return s > 20 ? 'In Stock' : s > 0 ? 'Low Stock' : 'Out of Stock';
  };

  const handleEditProduct = (product: any) => {
    if (!product) {
      console.error('[Inventory] Cannot edit: product is null or undefined');
      feedback.error('Invalid product data');
      return;
    }

    setSelectedProduct(product);
    setFormData({
      name: product.name || '',
      description: product.description || '',
      category: product.category || '',
      brand: product.brand || '',
      price: product.price?.toString() || '',
      costPrice: product.costPrice?.toString() || '',
      stock: product.stock?.toString() || '',
      minStock: product.thresholdLow?.toString() || '',
      maxStock: product.maxStock?.toString() || '',
      sku: product.sku || '',
      upc: product.upc || '',
      barcode: product.barcode || '',
      variants: Array.isArray(product.variants) ? product.variants.join(', ') : (product.variants || ''),
      weight: product.weight?.toString() || '',
      dimensions: product.dimensions || '',
      manufacturer: product.manufacturer || '',
      supplier: product.supplier || '',
      warranty: product.warranty || '',
      tags: Array.isArray(product.tags) ? product.tags.join(', ') : (product.tags || ''),
      notes: product.notes || '',
      image: product.image || '📦'
    });
    // Set image URL if product has images
    if (product.images && Array.isArray(product.images) && product.images.length > 0 && typeof product.images[0] === 'string') {
      setUploadedImageUrl(product.images[0]);
    } else {
      setUploadedImageUrl(null);
    }
    setCurrentScreen('form');
  };

  const handleDeleteProduct = async (inventoryId: string, productId: string) => {
    if (!inventoryId || !productId) {
      feedback.error('Invalid product or inventory ID');
      return;
    }

    Alert.alert(
      'Delete Product from Inventory',
      'Are you sure you want to remove this product from inventory?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoading(true);
              await inventoryService.removeProduct(inventoryId, productId);
              feedback.success('Product removed from inventory successfully');
              try {
                loadedInventoryCountRef.current = 0;
                inventoryHasReachedEndRef.current = false;
                hasFetchedInventoryRef.current = false;
                await fetchInventory(false, true, false, true);
                // If search is active, refetch search results so deleted item disappears
                const q = searchQueryRef.current?.trim();
                if (q && q.length >= 2 && store?._id) {
                  inventoryService.getByStore(store._id, { search: q })
                    .then((inv) => setInventorySearchResult(inv ? [inv] : []))
                    .catch(() => setInventorySearchResult([]));
                }
              } catch (refreshErr) {
                console.error('[Inventory] Error refreshing after delete:', refreshErr);
                // Don't show error - product was deleted successfully
              }
              if (currentScreen === 'detail') {
                setCurrentScreen('list');
              }
            } catch (err: any) {
              console.error('Error deleting product from inventory:', err);
              const errorMessage = getUserFriendlyErrorMessage(err);
              if (err?.response?.status !== 401 && err?.response?.status !== 403) {
                feedback.error(errorMessage || 'Failed to remove product from inventory');
              }
            } finally {
              setIsLoading(false);
            }
          }
        }
      ]
    );
  };

  const addingToCartRef = useRef<Set<string>>(new Set());
  const handleAddToCart = useCallback(async (product: { productId: string; name?: string }) => {
    const productId = product.productId || (product as any)._id;
    if (!productId) {
      feedback.error('Product ID is required');
      return;
    }
    if (!user?._id || !store?._id) {
      feedback.error('Please log in and ensure you have a store set up.');
      return;
    }
    if (addingToCartRef.current.has(productId)) return;
    addingToCartRef.current.add(productId);

    const productName = product.name || formatProductName(product) || 'Product';
    try {
      feedback.success(`${productName} has been added to your cart!`);

      let cart = await cartService.getByStoreAndOwner(store._id, user._id);
      if (!cart || !cart._id) {
        cart = await cartService.add({
          storeId: store._id,
          ownerId: user._id,
          name: 'Shopping Cart',
          items: [],
          metadata: {},
        });
      }

      const cartId = cart._id || '';
      const existingItem = cart.items?.find((item: any) =>
        (item.productId?._id || item.productId) === productId
      );

      if (existingItem) {
        await cartService.updateItem(cartId, productId, {
          qty: (existingItem.qty || 1) + 1,
          status: CartItemStatus.PENDING,
        });
      } else {
        await cartService.addItem(cartId, {
          productId,
          qty: 1,
          status: CartItemStatus.PENDING,
        });
      }

      cartEvents.emit();
    } catch (err: any) {
      console.error('[Inventory] Error adding to cart:', err);
      feedback.error(getUserFriendlyErrorMessage(err) || 'Failed to add product to cart');
    } finally {
      addingToCartRef.current.delete(productId);
    }
  }, [user?._id, store?._id, feedback]);

  const openQuickAddModal = useCallback((product: any) => {
    setSelectedProduct(product);
    setQuickAddVisible(true);
  }, []);

  const openDetailQuickStockEditor = useCallback(() => {
    // Same as inventory page: open the Quick Stock Update sheet
    if (selectedProduct) {
      setQuickAddVisible(true);
    }
  }, [selectedProduct]);

  const handleSaveStoreProductConfig = useCallback(async () => {
    if (!store?._id || !selectedProduct?.inventoryId || !detailInventoryProductId) {
      feedback.error('Missing store or product information.');
      return;
    }
    const parsePrice = (s: string): number | null | undefined => {
      const t = s.trim();
      if (!t) return null;
      const n = parseFloat(t.replace(/,/g, ''));
      return Number.isFinite(n) ? n : undefined;
    };
    const pp = parsePrice(detailProductPrice);
    const cp = parsePrice(detailCostPrice);
    const dp = detailDealEnabled ? parsePrice(detailDealPrice) : null;
    const dealPriceToSave: number | null = detailDealEnabled ? (dp ?? null) : null;
    const dealDescription = detailDealEnabled ? detailDealDescription.trim() : '';

    if (pp === undefined) {
      feedback.error('Enter a valid selling price or leave it empty.');
      return;
    }
    if (cp === undefined) {
      feedback.error('Enter a valid cost price or leave it empty.');
      return;
    }
    if (detailDealEnabled && dp === undefined) {
      feedback.error('Enter a valid deal price or leave it empty.');
      return;
    }
    setDetailStoreConfigSaving(true);
    try {
      await storeProductConfigService.upsert({
        storeId: store._id,
        productId: detailInventoryProductId,
        productPrice: pp,
        costPrice: cp,
        dealPrice: dealPriceToSave,
        dealDescription,
        productDescription: detailProductDescription.trim(),
      });
      // Update UI instantly in list/grid by updating local price override cache.
      setStoreProductPriceByProductId((prev) => {
        const next = { ...prev };
        if (pp == null) {
          delete next[detailInventoryProductId];
        } else {
          next[detailInventoryProductId] = pp;
        }
        return next;
      });
      setSelectedProduct((prev: any) => {
        if (!prev) return prev;
        // `prev` is the selected card object used in the detail screen; keep its displayed price in sync.
        return { ...prev, price: pp == null ? '' : String(pp) };
      });
      feedback.success('Stock and pricing saved');
    } catch (err: any) {
      feedback.error(getUserFriendlyErrorMessage(err) || 'Could not save');
    } finally {
      setDetailStoreConfigSaving(false);
    }
  }, [
    store?._id,
    selectedProduct?.inventoryId,
    detailInventoryProductId,
    detailProductPrice,
    detailCostPrice,
    detailDealPrice,
    detailDealEnabled,
    detailDealDescription,
    detailProductDescription,
    feedback,
  ]);

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      brand: '',
      price: '',
      costPrice: '',
      stock: '',
      minStock: '',
      maxStock: '',
      sku: '',
      upc: '',
      barcode: '',
      variants: '',
      weight: '',
      dimensions: '',
      manufacturer: '',
      supplier: '',
      warranty: '',
      tags: '',
      notes: '',
      image: '📦'
    });
    setUploadedImageUrl(null);
    setSelectedProduct(null);
  };

  const listRef = useRef<FlatList>(null);
  const scrollPositionRef = useRef(0);

  // Stable style for grid rows to avoid re-render loops when switching view mode
  const gridColumnWrapperStyle = useMemo(() => {
    if (viewMode !== 'grid') return undefined;
    const sx = windowWidth / FIGMA_W;
    return {
      marginBottom: invU(FIGMA_TILE_ROW_GAP_PT, sx),
      gap: invU(FIGMA_TILE_COL_GAP_PT, sx),
    };
  }, [viewMode, windowWidth]);

  // Track scroll position
  const handleScroll = useCallback((event: any) => {
    scrollPositionRef.current = event.nativeEvent.contentOffset.y;
  }, []);

  // Quick Stock Adjustment - Optimistic UI Update (Instagram-like instant feedback)
  const handleQuickStockUpdate = useCallback(async (inventoryId: string, productId: string, adjustment: number) => {
    // Don't prevent multiple updates - allow rapid clicking for smooth UX
    // Just queue them up instead

    if (!inventoryId || !productId || isNaN(adjustment)) {
      feedback.error('Invalid stock update parameters');
      return;
    }

    const savedScrollY = scrollPositionRef.current;

    // Save previous state for potential revert
    const previousInventoryItems = [...inventoryItems];
    const hasActiveSearch = searchQuery.trim().length > 0;
    const previousSearchResults = hasActiveSearch ? [...inventorySearchResult] : [];

    // Find the current quantity of the product and preserve original product data
    let currentQuantity = 0;
    let productName = 'Product';
    let originalProductData: any = null; // Preserve the full product object
    inventoryItems.forEach(inv => {
      if (inv._id === inventoryId && inv.products) {
        (inv as any).products.forEach((invProduct: any) => {
          const prodId = typeof invProduct.productId === 'string'
            ? invProduct.productId
            : invProduct.productId?._id || invProduct.productId;
          if (String(prodId) === String(productId)) {
            currentQuantity = invProduct.quantity || 0;
            productName = invProduct.productId?.name || 'Product';
            // Preserve the full productId structure (whether it's an object or string)
            originalProductData = invProduct.productId;
          }
        });
      }
    });

    const newQuantity = Math.max(0, currentQuantity + adjustment);

    // Find the product and calculate new stock optimistically
    // IMPORTANT: Preserve the full productId structure to prevent "Unknown Unknown" display
    const updateInventoriesForQuantity = (inventories: IInventory[]) =>
      inventories.map(inv => {
        if (inv._id === inventoryId && inv.products) {
          const updatedProducts = (inv as any).products.map((invProduct: any) => {
            const prodId = typeof invProduct.productId === 'string'
              ? invProduct.productId
              : invProduct.productId?._id || invProduct.productId;

            if (String(prodId) === String(productId)) {
              const currentQty = invProduct.quantity || 0;
              const newQty = Math.max(0, currentQty + adjustment);
              return {
                ...invProduct,
                // Preserve the original productId structure (populated object or string)
                // This ensures product name/brand data is available during optimistic update
                productId: originalProductData !== null ? originalProductData : invProduct.productId,
                quantity: newQty,
                status: newQty === 0 ? InventoryStatus.OUT_OF_STOCK
                  : newQty <= (invProduct.thresholdLow || 5) ? InventoryStatus.LOW_STOCK
                    : InventoryStatus.IN_STOCK
              };
            }
            return invProduct;
          });

          return {
            ...inv,
            products: updatedProducts
          };
        }
        return inv;
      });

    const updatedInventoryItems = updateInventoriesForQuantity(inventoryItems);

    // Update UI immediately (optimistic update) - THIS IS INSTANT
    setInventoryItems(updatedInventoryItems);
    if (hasActiveSearch) {
      setInventorySearchResult(updateInventoriesForQuantity(inventorySearchResult));
    }
    // Keep dashboard prefetch cache in sync so navigating to Dashboard shows instant update
    if (store?._id && updatedInventoryItems.length > 0) {
      prefetchCache.setInventory(store._id, updatedInventoryItems[0]);
      queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all });
    }

    // Update selectedProduct if we're on the detail screen and it matches this product
    if (selectedProduct && selectedProduct.inventoryId === inventoryId &&
      (selectedProduct.productInventoryId === productId || selectedProduct.productId === productId)) {
      // Find the updated product from the new inventoryItems
      const updatedInv = updatedInventoryItems.find(inv => inv._id === inventoryId);
      if (updatedInv && updatedInv.products) {
        const updatedProduct = (updatedInv as any).products.find((invProduct: any) => {
          const prodId = typeof invProduct.productId === 'string'
            ? invProduct.productId
            : invProduct.productId?._id || invProduct.productId;
          return String(prodId) === String(productId);
        });

        if (updatedProduct) {
          // Find the corresponding product in the products array
          const products = inventoryToProducts(updatedInventoryItems);
          const matchingProduct = products.find(p =>
            p.inventoryId === inventoryId &&
            (p.productInventoryId === productId || p.productId === productId)
          );

          if (matchingProduct) {
            setSelectedProduct(matchingProduct);
          }
        }
      }
    }

    // Update API in background (completely non-blocking, don't set loading state)
    try {
      const operation = adjustment > 0 ? 'add' : 'subtract';

      // Fire and forget - don't await, don't block UI
      inventoryService.updateQuantity(inventoryId, productId, Math.abs(adjustment), operation)
        .then(() => {
          // Success - no need to refresh or show feedback, optimistic update is already done
          console.log('[QuickStockUpdate] Stock updated successfully');
        })
        .catch((err: any) => {
          // Revert optimistic update on error
          setInventoryItems(previousInventoryItems);
          if (hasActiveSearch) setInventorySearchResult(previousSearchResults);
          const errorMessage = getUserFriendlyErrorMessage(err);
          if (err?.response?.status !== 401 && err?.response?.status !== 403) {
            feedback.error(errorMessage || 'Failed to update stock');
          }
          // Silently refresh to get correct state (in background)
          fetchInventory(false).catch(refreshErr => {
            // Silently fail - no need to show error to user
          });
        });

    } catch (err: any) {
      // Revert optimistic update on error
      setInventoryItems(previousInventoryItems);
      if (hasActiveSearch) setInventorySearchResult(previousSearchResults);
      console.error('[QuickStockUpdate] Error in stock update:', err);
      const errorMessage = getUserFriendlyErrorMessage(err);
      if (err?.response?.status !== 401 && err?.response?.status !== 403) {
        feedback.error(errorMessage || 'Failed to update stock');
      }
    }
  }, [inventoryItems, inventorySearchResult, searchQuery, fetchInventory, feedback, selectedProduct, store?._id]);

  const handleQuickStockConfirm = useCallback(
    async (adjustment: number) => {
      const p = selectedProduct;
      if (!p?.inventoryId || !(p.productInventoryId || p.productId) || !adjustment) return;
      setQuickStockSubmitting(true);
      try {
        await handleQuickStockUpdate(p.inventoryId, p.productInventoryId || p.productId, adjustment);
        setQuickAddVisible(false);
      } finally {
        setQuickStockSubmitting(false);
      }
    },
    [selectedProduct, handleQuickStockUpdate],
  );

  // Memoize profit margin calculation to prevent recalculation on every render
  const profitMargin = useMemo(() => {
    if (!formData.price || !formData.costPrice) return null;
    const price = parseFloat(formData.price) || 0;
    const costPrice = parseFloat(formData.costPrice) || 0;
    if (price === 0) return null;
    const profit = price - costPrice;
    const margin = (profit / price) * 100;
    return { profit: profit.toFixed(2), margin: margin.toFixed(1) };
  }, [formData.price, formData.costPrice]);

  const detailProfitMargin = useMemo(() => {
    if (!detailProductPrice.trim() || !detailCostPrice.trim()) return null;
    const price = parseFloat(detailProductPrice.replace(/,/g, '')) || 0;
    const cost = parseFloat(detailCostPrice.replace(/,/g, '')) || 0;
    if (price === 0) return null;
    const profit = price - cost;
    const margin = (profit / price) * 100;
    return { profit: profit.toFixed(2), margin: margin.toFixed(1) };
  }, [detailProductPrice, detailCostPrice]);

  /** When a deal is on, show list vs deal for merchant clarity */
  const detailCustomerPricePreview = useMemo(() => {
    if (!detailDealEnabled) return null;
    const list = parseFloat(detailProductPrice.replace(/,/g, '')) || 0;
    const deal = parseFloat(detailDealPrice.replace(/,/g, '')) || 0;
    if (list <= 0 || deal <= 0) return null;
    return { list: list.toFixed(2), deal: deal.toFixed(2) };
  }, [detailDealEnabled, detailProductPrice, detailDealPrice]);

  // Main render - using conditional rendering instead of function components
  if (currentScreen === 'list') {
    // While auth/session is still resolving (including right after login/signup), avoid showing "Please log in"
    if (!user && (authLoading || isLoggedIn !== false)) {
      return (
        <View style={styles.app}>
          <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#166534" />
            <View style={styles.header}>
              <View style={styles.headerContent}>
                <View>
                  <Text style={styles.headerTitle}>Inventory</Text>
                  <Text style={styles.headerSubtitle}>Loading...</Text>
                </View>
              </View>
            </View>
            <View style={[styles.emptyState, { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
              <ActivityIndicator size="large" color="#166534" />
              <Text style={[styles.emptyStateSubtitle, { marginTop: 16, color: '#6B7280', fontSize: 14 }]}>
                Loading your inventory
              </Text>
            </View>
          </View>
        </View>
      );
    }

    // Show error state only when session is explicitly logged out, or when user exists but store is missing
    if (isLoggedIn === false || (user && !store)) {
      return (
        <View style={styles.app}>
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
                <View>
                  <Text style={styles.headerTitle}>Inventory</Text>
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
                  ? 'You need to be logged in to manage your inventory and track your products.'
                  : 'Set up your store to start managing inventory, tracking products, and growing your business.'}
              </Text>

              {/* Action Button */}
              {user && !store && (
                <TouchableOpacity
                  style={{
                    width: '100%',
                    maxWidth: 300,
                    marginTop: 4,
                  }}
                  onPress={() => navigation.navigate('store-setup')}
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
        </View>
      );
    }

    // Show setup message if store is not verified
    if (store && !store.verified) {
      return (
        <View style={styles.app}>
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
                  <Text style={styles.headerTitle}>Inventory</Text>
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
                onPress={() => navigation.navigate('store-setup')}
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
        </View>
      );
    }

    const invSx = windowWidth / FIGMA_W;
    const invInsetX = invU(22.03, invSx);
    const invHeaderImgH = invU(FIGMA_INV_HEADER_H, invSx);
    const invHeaderBlockH = insets.top + invHeaderImgH;
    const invHeaderOverlayBottomPad = invU(FIGMA_INV_HEADER_BOTTOM_PAD, invSx);
    const invSearchH = invU(FIGMA_SEARCH_FIELD_H_PT, invSx);
    const invSearchW = invU(322.094, invSx);
    const invFilterW = invU(55, invSx);
    const invFilterGap = invU(7.976, invSx);
    const invBackIconH = invU(15, invSx);
    const invBodyGradH = windowWidth * (960 / 428);
    const invNavInset = bottomNavContentInset(invSx, insets.bottom);
    const invTileGap = invU(FIGMA_TILE_COL_GAP_PT, invSx);
    const invTileRowGap = invU(FIGMA_TILE_ROW_GAP_PT, invSx);
    const invGridContentW = windowWidth - invInsetX * 2;
    const invTileColW = (invGridContentW - invTileGap) / 2;
    const invTilePadX = (invTileColW * FIGMA_TILE_PADDING_X_PT) / FIGMA_TILE_W;
    const invTileImageWellW = invTileColW - 2 * invTilePadX;
    const invTileImageWellH = invU(120, invSx);
    const invTileImageInset = invTileImageWellW * (110.272 / 167.381);

    return (
      <View style={styles.app}>
        <View style={{ flex: 1, backgroundColor: INV.screenBg }}>
          <StatusBar barStyle="light-content" backgroundColor={INV.headerGreen} />

          <View style={{ zIndex: 10, elevation: 10, backgroundColor: INV.screenBg, width: windowWidth }} pointerEvents="box-none">
            <View style={{ height: invHeaderBlockH, width: windowWidth, overflow: 'hidden', backgroundColor: INV.headerGreen }}>
              <View style={{ height: insets.top, width: windowWidth, backgroundColor: INV.headerGreen }} />
              <View style={{ width: windowWidth, height: invHeaderImgH, overflow: 'hidden', backgroundColor: INV.headerGreen }}>
                <Image
                  source={INV_ASSETS.headerBgShared}
                  style={{ width: windowWidth, height: invHeaderImgH }}
                  resizeMode="stretch"
                  accessibilityIgnoresInvertColors
                />
              </View>
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  zIndex: 2,
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  paddingTop: insets.top,
                  paddingBottom: invHeaderOverlayBottomPad,
                }}
                pointerEvents="box-none"
              >
                <View style={{ paddingHorizontal: invInsetX, width: '100%' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' }}>
                    <Pressable
                      hitSlop={14}
                      accessibilityRole="button"
                      accessibilityLabel="Go back"
                      onPress={() => {
                        if ((navigation as any).canGoBack?.()) {
                          navigation.goBack();
                        }
                      }}
                      style={{ paddingVertical: 4, paddingRight: 12, marginLeft: invU(HEADER_BACK_MARGIN_LEFT_PT, invSx) }}
                    >
                      <Image
                        source={INV_ASSETS.backChevron}
                        style={{ height: invBackIconH, aspectRatio: 23 / 18 }}
                        resizeMode="contain"
                        accessibilityIgnoresInvertColors
                      />
                    </Pressable>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%', marginTop: invU(18, invSx) }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
                      <Text
                        style={{
                          fontFamily: 'Parkinsans_700Bold',
                          color: '#ffffff',
                          textTransform: 'capitalize',
                          fontSize: invU(24, invSx),
                          lineHeight: invU(33, invSx),
                        }}
                        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                      >
                        Inventory
                      </Text>
                      <View style={{ marginLeft: invU(6, invSx), justifyContent: 'center', transform: [{ translateY: invU(-1.5, invSx) }] }}>
                        <Pressable
                          hitSlop={10}
                          accessibilityRole="button"
                          accessibilityLabel="Show tour guide again"
                          onPress={() => setShowTourGuide(true)}
                        >
                          <Image
                            source={INV_ASSETS.iconHelpComposite}
                            style={{ width: invU(19.307, invSx), height: invU(19.307, invSx) }}
                            resizeMode="contain"
                            accessibilityIgnoresInvertColors
                          />
                        </Pressable>
                      </View>
                    </View>
                    <View style={{ flex: 1, minWidth: 10 }} />
                    <View ref={headerQuickAddRef} collapsable={false}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Quick add"
                        onPress={() => {
                          setAutoPopulateVisible(true);
                          if (!isLoadingProducts && !fetchingProductsRef.current && allProducts.length === 0) {
                            fetchAllProducts();
                          }
                        }}
                        style={{ flexShrink: 0 }}
                      >
                        <Text
                          style={{
                            fontFamily: 'Parkinsans_600SemiBold',
                            color: INV.accentYellow,
                            textDecorationLine: 'underline',
                            textTransform: 'capitalize',
                            fontSize: invU(16, invSx),
                            lineHeight: invU(23, invSx),
                            textAlign: 'right',
                          }}
                          numberOfLines={1}
                        >
                          Quick Add
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <Text
                    style={{
                      fontFamily: 'Parkinsans_400Regular',
                      color: '#ffffff',
                      marginTop: invU(4, invSx),
                      fontSize: invU(14, invSx),
                      lineHeight: invU(25, invSx),
                    }}
                  >
                    {`${searchQuery.trim() ? products.length : (totalInventoryProducts ?? products.length)} products`}
                  </Text>

                  <View ref={searchBarRef} collapsable={false} style={{ flexDirection: 'row', alignItems: 'center', marginTop: invU(18, invSx) }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: '#ffffff',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.18)',
                        width: invSearchW,
                        height: invSearchH,
                        borderRadius: invU(10, invSx),
                        paddingLeft: invU(14, invSx),
                        paddingRight: invU(12, invSx),
                      }}
                    >
                      <Image
                        source={INV_ASSETS.iconSearch}
                        style={{ width: invU(18, invSx), height: invU(18, invSx), marginRight: invU(8, invSx) }}
                        resizeMode="contain"
                      />
                      <TextInput
                        placeholder="search products, SKU or UPC..."
                        placeholderTextColor={INV.muted}
                        style={{
                          fontFamily: 'Parkinsans_400Regular',
                          color: INV.primaryText,
                          paddingVertical: 0,
                          fontSize: invU(14, invSx),
                          letterSpacing: 0.14,
                          flex: 1,
                        }}
                        value={searchInputValue}
                        onChangeText={handleSearchChange}
                        onFocus={() => setSearchFocused(true)}
                        onBlur={() => setSearchFocused(false)}
                        blurOnSubmit={false}
                        autoCorrect={false}
                        autoCapitalize="none"
                        returnKeyType="search"
                        underlineColorAndroid="transparent"
                      />
                      {searchInputValue.length > 0 ? (
                        <Pressable onPress={handleClearSearch} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ padding: 4 }}>
                          <X color="#6B7280" size={20} strokeWidth={2.5} />
                        </Pressable>
                      ) : (
                        <Pressable onPress={() => setShowUpcScanner(true)} style={{ padding: 2 }}>
                          <Image
                            source={INV_ASSETS.iconBarcode}
                            style={{ width: invU(24, invSx), height: invU(24, invSx) }}
                            resizeMode="contain"
                          />
                        </Pressable>
                      )}
                    </View>
                    <View ref={filterButtonRef} collapsable={false}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Filter products"
                        onPress={() => setFilterVisible(true)}
                        style={{
                          width: invFilterW,
                          height: invFilterW,
                          borderRadius: invU(10, invSx),
                          marginLeft: invFilterGap,
                          backgroundColor: 'transparent',
                          borderWidth: 1,
                          borderColor: 'rgba(255,255,255,0.13)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Image
                          source={INV_ASSETS.iconFilterTile}
                          style={{ width: invU(26, invSx), height: invU(26, invSx) }}
                          resizeMode="contain"
                          accessibilityIgnoresInvertColors
                        />
                        {(selectedCategory !== 'All' || selectedStatus !== 'All') ? (
                          <View
                            style={{
                              position: 'absolute',
                              top: 4,
                              right: 4,
                              width: 8,
                              height: 8,
                              borderRadius: 4,
                              backgroundColor: INV.accentYellow,
                            }}
                          />
                        ) : null}
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            </View>
            <HeaderBottomAccentStrip width={windowWidth} sx={invSx} />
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

          <View ref={productListRef} collapsable={false} style={{ flex: 1 }}>
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                bottom: 0,
                zIndex: -1,
              }}
              pointerEvents="none"
            >
              <Image
                source={INV_ASSETS.bodyGradientBg}
                style={{ width: windowWidth, height: invBodyGradH }}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
            </View>
            <FlatList
              ref={listRef}
              data={filteredProducts}
              keyExtractor={(item) => {
                // Prefer item.id (inv._id-index) — guaranteed unique per row; inventoryId-productId can duplicate when same product appears multiple times
                if (item.id) return item.id;
                if (item.inventoryId && (item.productInventoryId || item.productId)) {
                  return `${item.inventoryId}-${item.productInventoryId || item.productId}`;
                }
                return item.productId || String(item.productId);
              }}
              numColumns={viewMode === 'grid' ? 2 : 1}
              key={viewMode}
              initialNumToRender={14}
              maxToRenderPerBatch={10}
              windowSize={6}
              removeClippedSubviews={true}
              style={{ flex: 1, marginTop: 0, backgroundColor: 'transparent' }}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.productListContent,
                {
                  paddingHorizontal: invInsetX,
                  paddingTop: invU(2, invSx),
                  paddingBottom: invU(120, invSx) + invNavInset,
                  backgroundColor: 'transparent',
                },
              ]}
              keyboardShouldPersistTaps="handled"
              onScroll={handleScroll}
              scrollEventThrottle={16}
              onEndReached={handleLoadMoreInventory}
              onEndReachedThreshold={0.4}
              ListFooterComponent={
                isLoadingMoreInventory && !searchQuery.trim() ? (
                  <View style={{ paddingVertical: 16, alignItems: 'center' }}>
                    <ActivityIndicator size="small" color={INV.headerGreen} />
                  </View>
                ) : null
              }
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={onRefresh}
                  colors={[INV.headerGreen]}
                  tintColor={INV.headerGreen}
                />
              }
              columnWrapperStyle={gridColumnWrapperStyle}
              ListHeaderComponent={
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: invInsetX,
                    paddingTop: invU(14, invSx),
                    paddingBottom: invU(12, invSx),
                    backgroundColor: INV.screenBg,
                  }}
                >
                  {canViewPendingQueue ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Pending review"
                      hitSlop={10}
                      onPress={() => setPendingQueueVisible(true)}
                    >
                      <Image
                        source={INV_ASSETS.iconHistory}
                        style={{ width: invU(22, invSx), height: invU(22, invSx) }}
                        resizeMode="contain"
                      />
                    </Pressable>
                  ) : (
                    <View style={{ width: invU(22, invSx) }} />
                  )}
                  <View style={{ flex: 1 }} />
                  <View ref={viewToggleRef} collapsable={false} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Tile grid view"
                      hitSlop={6}
                      onPress={() => requestAnimationFrame(() => setViewMode('grid'))}
                      style={{
                        width: invU(28, invSx),
                        height: invU(28, invSx),
                        borderRadius: invU(6, invSx),
                        marginRight: invU(16, invSx),
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Image
                        source={INV_ASSETS.iconGrid}
                        style={{
                          width: invU(18, invSx),
                          height: invU(18, invSx),
                          tintColor: viewMode === 'grid' ? INV.inStock : INV.bodyText,
                        }}
                        resizeMode="contain"
                      />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="List view"
                      hitSlop={6}
                      onPress={() => requestAnimationFrame(() => setViewMode('list'))}
                      style={{
                        width: invU(28, invSx),
                        height: invU(28, invSx),
                        borderRadius: invU(6, invSx),
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Image
                        source={INV_ASSETS.iconList}
                        style={{
                          width: invU(18, invSx),
                          height: invU(18, invSx),
                          tintColor: viewMode === 'list' ? INV.inStock : INV.bodyText,
                        }}
                        resizeMode="contain"
                      />
                    </Pressable>
                  </View>
                </View>
              }
              ListEmptyComponent={
                isInitialLoading && !hasFetchedInventoryRef.current ? (
                  <View style={[styles.productListContent, styles.gridContainer]}>
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <View key={i} style={styles.gridCard}>
                        <ProductCardSkeleton variant="grid" />
                      </View>
                    ))}
                  </View>
                ) : filteredProducts.length === 0 && !isLoading && hasFetchedInventoryRef.current && !isRefreshing ? (
                  <View style={styles.emptyState}>
                    <View style={styles.emptyStateIcon}>
                      <Package color="#9CA3AF" size={64} strokeWidth={1.5} />
                    </View>
                    <Text style={styles.emptyStateTitle}>No Products Found</Text>
                    <Text style={styles.emptyStateSubtitle}>
                      {searchQuery || selectedCategory !== 'All' || selectedStatus !== 'All'
                        ? 'Try adjusting your filters or search query'
                        : 'Get started by adding your first product to inventory'}
                    </Text>
                    {(searchQuery || selectedCategory !== 'All' || selectedStatus !== 'All') && (
                      <TouchableOpacity
                        style={styles.emptyStateButtonSecondary}
                        onPress={() => {
                          handleClearSearch();
                          setSelectedCategory('All');
                          setSelectedStatus('All');
                          setFilterVisible(false);
                        }}
                      >
                        <Text style={styles.emptyStateButtonSecondaryText}>Clear filters</Text>
                      </TouchableOpacity>
                    )}
                    {!searchQuery && selectedCategory === 'All' && selectedStatus === 'All' && (
                      <View style={styles.emptyStateActions}>
                        <TouchableOpacity
                          style={styles.emptyStateButton}
                          onPress={() => {
                            resetForm();
                            setCurrentScreen('form');
                          }}
                        >
                          <Plus color="#FFFFFF" size={20} strokeWidth={2.5} />
                          <Text style={styles.emptyStateButtonText}>Add Product</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.emptyStateButtonSecondary}
                          onPress={() => {
                            // Open modal first
                            setAutoPopulateVisible(true);
                            // Then refresh products if needed (don't block modal opening)
                            if (!isLoadingProducts && !fetchingProductsRef.current && allProducts.length === 0) {
                              fetchAllProducts();
                            }
                          }}
                        >
                          <Zap color="#14532d" size={20} strokeWidth={2.5} />
                          <Text style={styles.emptyStateButtonSecondaryText}>Quick Add</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ) : null
              }
              renderItem={({ item: product, index }) => {
                if (product.isDataIncomplete) {
                  return viewMode === 'grid' ? (
                    <View
                      style={[
                        styles.gridCard,
                        {
                          width: invTileColW,
                          marginRight: index % 2 === 0 ? invTileGap : 0,
                          marginBottom: 0,
                          backgroundColor: '#f3f4f6',
                          minHeight: invU(FIGMA_TILE_H_PT, invSx),
                        },
                      ]}
                    />
                  ) : (
                    <View style={[styles.listCard, { backgroundColor: '#f3f4f6', minHeight: 88 }]} />
                  );
                }
                if (viewMode === 'grid') {
                  const rowIndex = Math.floor(index / 2);
                  const totalRows = Math.ceil(filteredProducts.length / 2);
                  const tileMarginBottom = rowIndex < totalRows - 1 ? invTileRowGap : 0;
                  return (
                    <View
                      style={{
                        width: invTileColW,
                        marginRight: index % 2 === 0 ? invTileGap : 0,
                        marginBottom: tileMarginBottom,
                        borderRadius: invU(10, invSx),
                        borderWidth: 1,
                        borderColor: INV.cardBorder,
                        backgroundColor: '#ffffff',
                        overflow: 'hidden',
                        ...invTileCardShadow(),
                      }}
                    >
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => {
                          setSelectedProduct(product);
                          setCurrentScreen('detail');
                        }}
                      >
                        <View style={{ paddingHorizontal: invTilePadX, paddingTop: invU(12, invSx) }}>
                          <View style={{ position: 'relative', alignSelf: 'center' }}>
                            <View
                              style={{
                                width: invTileImageWellW,
                                height: invTileImageWellH,
                                borderRadius: invU(12, invSx),
                                borderWidth: 1,
                                borderColor: INV.thumbBorder,
                                backgroundColor: '#ffffff',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {product.images && Array.isArray(product.images) && product.images.length > 0 && product.images[0] ? (
                                <Image
                                  source={{ uri: product.images[0] }}
                                  style={{
                                    width: invTileImageInset,
                                    height: invTileImageInset,
                                    borderRadius: invU(8, invSx),
                                  }}
                                  resizeMode="cover"
                                  accessibilityIgnoresInvertColors
                                />
                              ) : (
                                <Image
                                  source={INV_ASSETS.productThumb}
                                  style={{
                                    width: invTileImageInset,
                                    height: invTileImageInset,
                                    borderRadius: invU(8, invSx),
                                  }}
                                  resizeMode="cover"
                                  accessibilityIgnoresInvertColors
                                />
                              )}
                            </View>
                            <Pressable
                              style={{ position: 'absolute', top: invU(6, invSx), right: invU(6, invSx), zIndex: 2, padding: 2 }}
                              onPress={() => handleAddToCart(product)}
                              disabled={product.status === 'Out of Stock'}
                              accessibilityLabel="Add to cart"
                            >
                              <Image
                                source={INV_ASSETS.iconCartEnd}
                                style={{ width: invU(22, invSx), height: invU(22, invSx) }}
                                resizeMode="contain"
                              />
                            </Pressable>
                          </View>
                        </View>

                        <View style={{ paddingHorizontal: invTilePadX, marginTop: invU(10, invSx) }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            {product.status === 'Out of Stock' ? (
                              <View
                                style={{
                                  width: invU(5, invSx),
                                  height: invU(5, invSx),
                                  borderRadius: invU(3, invSx),
                                  backgroundColor: INV.muted,
                                  marginRight: invU(6, invSx),
                                }}
                              />
                            ) : (
                              <Image
                                source={product.status === 'Low Stock' ? INV_ASSETS.dotLow : INV_ASSETS.dotInStock}
                                style={{ width: invU(5, invSx), height: invU(5, invSx), marginRight: invU(6, invSx) }}
                                resizeMode="contain"
                              />
                            )}
                            <Text
                              style={{
                                fontFamily: 'Parkinsans_500Medium',
                                fontSize: invU(12, invSx),
                                lineHeight: invU(20, invSx),
                                textTransform: 'capitalize',
                                color:
                                  product.status === 'Out of Stock'
                                    ? INV.muted
                                    : product.status === 'Low Stock'
                                      ? INV.accentYellow
                                      : INV.inStock,
                              }}
                            >
                              {product.status}
                            </Text>
                          </View>

                          <View style={{ marginTop: invU(10, invSx) }}>
                            <Text
                              style={{
                                fontFamily: 'Parkinsans_500Medium',
                                fontSize: invU(12, invSx),
                                lineHeight: invU(18, invSx),
                                color: INV.primaryText,
                                textTransform: 'capitalize',
                              }}
                              numberOfLines={1}
                            >
                              {formatProductName(product)}
                            </Text>
                            <Text
                              style={{
                                fontFamily: 'Parkinsans_500Medium',
                                fontSize: invU(12, invSx),
                                lineHeight: invU(18, invSx),
                                color: INV.bodyText,
                                textTransform: 'capitalize',
                              }}
                              numberOfLines={1}
                            >
                              {product.category.replace(/_/g, ' ')}
                              {product.sizeOrVariant ? ` • ${product.sizeOrVariant}` : ''}
                            </Text>
                          </View>
                        </View>
                      </TouchableOpacity>

                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          width: '100%',
                          height: invU(44, invSx),
                        }}
                      >
                        <Pressable
                          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40 }}
                          onPress={() => {
                            if (product.inventoryId && (product.productInventoryId || product.productId)) {
                              handleQuickStockUpdate(product.inventoryId, product.productInventoryId || product.productId, -1);
                            }
                          }}
                          disabled={isLoading || !product.inventoryId || !(product.productInventoryId || product.productId)}
                          accessibilityLabel="Decrease quantity"
                        >
                          <Image
                            source={INV_ASSETS.tileQtyMinus}
                            style={{ width: invU(18, invSx), height: invU(18, invSx) }}
                            resizeMode="contain"
                          />
                        </Pressable>
                        <View style={{ width: StyleSheet.hairlineWidth, height: invU(28, invSx), alignSelf: 'center', backgroundColor: INV.actionBorder }} />
                        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40 }}>
                          <Text
                            style={{
                              fontFamily: 'Parkinsans_400Regular',
                              fontSize: invU(12, invSx),
                              lineHeight: invU(20, invSx),
                              color: INV.bodyText,
                              textTransform: 'capitalize',
                              textAlign: 'center',
                            }}
                          >
                            {product.stock} units
                          </Text>
                        </View>
                        <View style={{ width: StyleSheet.hairlineWidth, height: invU(28, invSx), alignSelf: 'center', backgroundColor: INV.actionBorder }} />
                        <Pressable
                          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40 }}
                          onPress={() => {
                            if (product.inventoryId && (product.productInventoryId || product.productId)) {
                              handleQuickStockUpdate(product.inventoryId, product.productInventoryId || product.productId, 1);
                            }
                          }}
                          disabled={isLoading || !product.inventoryId || !(product.productInventoryId || product.productId)}
                          accessibilityLabel="Increase quantity"
                        >
                          <Image
                            source={INV_ASSETS.tileQtyPlus}
                            style={{ width: invU(18, invSx), height: invU(18, invSx) }}
                            resizeMode="contain"
                          />
                        </Pressable>
                      </View>
                    </View>
                  );
                }
                return (
                  <SwipeableListCard
                    onDelete={() => {
                      if (product.inventoryId && (product.productInventoryId || product.productId)) {
                        handleDeleteProduct(product.inventoryId, product.productInventoryId || product.productId);
                      }
                    }}
                    disabled={isLoading || !product.inventoryId || !(product.productInventoryId || product.productId)}
                  >
                    <View
                      style={[
                        styles.listCard,
                        {
                          borderColor: INV.cardBorder,
                          borderWidth: 1,
                          borderRadius: invU(10, invSx),
                          marginBottom: invU(10.7, invSx),
                          ...invCardShadow(),
                        },
                      ]}
                    >
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => {
                          setSelectedProduct(product);
                          setCurrentScreen('detail');
                        }}
                        style={{ paddingHorizontal: invU(12, invSx), paddingTop: invU(12, invSx), paddingBottom: invU(10, invSx) }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                          <View
                            style={{
                              width: invU(60, invSx),
                              height: invU(60, invSx),
                              borderRadius: invU(10, invSx),
                              borderWidth: 1,
                              borderColor: INV.thumbBorder,
                              backgroundColor: '#ffffff',
                              alignItems: 'center',
                              justifyContent: 'center',
                              overflow: 'hidden',
                            }}
                          >
                            {product.images && Array.isArray(product.images) && product.images.length > 0 && product.images[0] ? (
                              <Image
                                source={{ uri: product.images[0] }}
                                style={{
                                  width: invU(46.685, invSx),
                                  height: invU(46.685, invSx),
                                  borderRadius: invU(6, invSx),
                                }}
                                resizeMode="cover"
                              />
                            ) : (
                              <Image
                                source={INV_ASSETS.productThumb}
                                style={{
                                  width: invU(46.685, invSx),
                                  height: invU(46.685, invSx),
                                  borderRadius: invU(6, invSx),
                                }}
                                resizeMode="cover"
                              />
                            )}
                          </View>
                          <View style={{ flex: 1, marginLeft: invU(10, invSx), justifyContent: 'center', minWidth: 0 }}>
                            <Text
                              style={{
                                fontFamily: 'Parkinsans_500Medium',
                                fontSize: invU(14, invSx),
                                lineHeight: invU(20, invSx),
                                color: INV.primaryText,
                                textTransform: 'capitalize',
                              }}
                              numberOfLines={2}
                            >
                              {formatProductName(product)}
                            </Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: invU(4, invSx) }}>
                              <Text
                                style={{
                                  fontFamily: 'Parkinsans_400Regular',
                                  fontSize: invU(12, invSx),
                                  lineHeight: invU(20, invSx),
                                  color: INV.bodyText,
                                  textTransform: 'capitalize',
                                }}
                              >
                                {product.category.replace(/_/g, ' ')}
                                {product.sizeOrVariant ? ` • ${product.sizeOrVariant}` : ''}
                              </Text>
                              <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: invU(6, invSx) }}>
                                {product.status === 'Out of Stock' ? (
                                  <View
                                    style={{
                                      width: invU(7.084, invSx),
                                      height: invU(7.084, invSx),
                                      borderRadius: invU(4, invSx),
                                      backgroundColor: INV.muted,
                                      marginRight: invU(6, invSx),
                                    }}
                                  />
                                ) : (
                                  <Image
                                    source={product.status === 'Low Stock' ? INV_ASSETS.dotLow : INV_ASSETS.dotInStock}
                                    style={{ width: invU(7.084, invSx), height: invU(7.084, invSx), marginRight: invU(6, invSx) }}
                                    resizeMode="contain"
                                  />
                                )}
                                <Text
                                  style={{
                                    fontFamily: 'Parkinsans_400Regular',
                                    fontSize: invU(12, invSx),
                                    lineHeight: invU(20, invSx),
                                    textTransform: 'capitalize',
                                    color:
                                      product.status === 'Out of Stock'
                                        ? INV.muted
                                        : product.status === 'Low Stock'
                                          ? INV.accentYellow
                                          : INV.inStock,
                                  }}
                                >
                                  {product.status}
                                </Text>
                              </View>
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>

                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginTop: invU(8, invSx),
                          height: invU(36, invSx),
                          paddingHorizontal: invU(12, invSx),
                          paddingBottom: invU(10, invSx),
                        }}
                      >
                        <Pressable
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#ffffff',
                            borderWidth: 1,
                            borderColor: INV.actionBorder,
                            width: invU(75, invSx),
                            height: invU(35, invSx),
                            borderRadius: invU(6, invSx),
                          }}
                          onPress={() => {
                            if (product.inventoryId && (product.productInventoryId || product.productId)) {
                              handleQuickStockUpdate(product.inventoryId, product.productInventoryId || product.productId, -5);
                            }
                          }}
                          disabled={isLoading || !product.inventoryId || !(product.productInventoryId || product.productId)}
                        >
                          <Image
                            source={INV_ASSETS.iconMinus}
                            style={{ width: invU(15, invSx), height: invU(15, invSx), marginRight: invU(4, invSx) }}
                            resizeMode="contain"
                          />
                          <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: invU(12, invSx), color: INV.bodyText, textTransform: 'capitalize' }}>
                            -5
                          </Text>
                        </Pressable>

                        <Text
                          style={{
                            fontFamily: 'Parkinsans_400Regular',
                            fontSize: invU(12, invSx),
                            color: INV.bodyText,
                            textAlign: 'center',
                            textTransform: 'capitalize',
                            width: invU(72, invSx),
                          }}
                        >
                          {product.stock} units
                        </Text>

                        <Pressable
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#ffffff',
                            borderWidth: 1,
                            borderColor: INV.actionBorder,
                            width: invU(75, invSx),
                            height: invU(35, invSx),
                            borderRadius: invU(6, invSx),
                          }}
                          onPress={() => {
                            if (product.inventoryId && (product.productInventoryId || product.productId)) {
                              handleQuickStockUpdate(product.inventoryId, product.productInventoryId || product.productId, 5);
                            }
                          }}
                          disabled={isLoading || !product.inventoryId || !(product.productInventoryId || product.productId)}
                        >
                          <Image
                            source={INV_ASSETS.iconPlus}
                            style={{ width: invU(15, invSx), height: invU(15, invSx), marginRight: invU(4, invSx) }}
                            resizeMode="contain"
                          />
                          <Text style={{ fontFamily: 'Parkinsans_400Regular', fontSize: invU(12, invSx), color: INV.bodyText, textTransform: 'capitalize' }}>
                            +5
                          </Text>
                        </Pressable>

                        <View style={{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                          <Image source={INV_ASSETS.lineV} style={{ width: 1, height: invU(28, invSx) }} resizeMode="stretch" />
                        </View>

                        <Pressable
                          style={{ alignItems: 'center', justifyContent: 'center', minWidth: invU(36, invSx), minHeight: invU(36, invSx) }}
                          onPress={() => openQuickAddModal(product)}
                          accessibilityLabel="Quick stock update"
                        >
                          <Image source={INV_ASSETS.iconAddBox} style={{ width: invU(18, invSx), height: invU(18, invSx) }} resizeMode="contain" />
                        </Pressable>

                        <View style={{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                          <Image source={INV_ASSETS.lineV} style={{ width: 1, height: invU(28, invSx) }} resizeMode="stretch" />
                        </View>

                        <Pressable
                          style={{ alignItems: 'center', justifyContent: 'center', minWidth: invU(36, invSx), minHeight: invU(36, invSx) }}
                          onPress={() => handleAddToCart(product)}
                          disabled={product.status === 'Out of Stock'}
                          accessibilityLabel="Add to cart"
                        >
                          <Image source={INV_ASSETS.iconCartEnd} style={{ width: invU(30, invSx), height: invU(30, invSx) }} resizeMode="contain" />
                        </Pressable>
                      </View>
                    </View>
                  </SwipeableListCard>
                );
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add product"
              onPress={() => {
                resetForm();
                setCurrentScreen('form');
              }}
              style={{
                position: 'absolute',
                zIndex: 10,
                bottom: insets.bottom + invU(4, invSx),
                right: invU(8, invSx),
              }}
            >
              <Image
                source={INV_ASSETS.fabBg}
                style={{ width: invU(65.9, invSx), height: invU(65.9, invSx) }}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
              />
            </Pressable>
          </View>

          <QuickStockUpdateModal
            visible={quickAddVisible}
            onRequestClose={() => setQuickAddVisible(false)}
            productTitle={String(selectedProduct?.name ?? 'Product')}
            currentStock={Number.parseInt(String(selectedProduct?.stock ?? 0), 10) || 0}
            productImageUri={selectedProduct?.images?.[0]}
            onConfirm={handleQuickStockConfirm}
            isSubmitting={quickStockSubmitting}
          />

          <QuickAddModal
            visible={autoPopulateVisible && !categoryProductsVisible}
            onRequestClose={() => {
              setQuickAddSearchQuery('');
              setAutoPopulateVisible(false);
            }}
            categories={filteredQuickAddCategories}
            totalCategoryCount={quickAddCategories.length}
            totalProductsCount={totalProductsFromServer ?? allProducts.length}
            searchQuery={quickAddSearchQuery}
            onSearchChange={setQuickAddSearchQuery}
            getProductCountForCategory={getCategoryProductCount}
            onSelectCategory={(category) => {
              if (!isLoadingProducts && !fetchingProductsRef.current && !categoryProductsVisible) {
                handleViewCategoryProducts(category);
              }
            }}
            loading={isLoadingProducts || isLoadingProductCategories}
          />

          {/* Category Products Modal - Show Products in Selected Category */}
          <Modal
            visible={categoryProductsVisible}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={() => {
              setCategoryProductsSearchQuery('');
              setCategoryProductsVisible(false);
              setProductStockInputs({});
              setSelectedProducts(new Set());
              // Reopen category modal when closing product list
              setAutoPopulateVisible(true);
            }}
          >
            <View style={styles.modalOverlayWrapper}>
              <TouchableOpacity
                style={styles.modalOverlayBg}
                activeOpacity={1}
                onPress={() => {
                  setCategoryProductsSearchQuery('');
                  setCategoryProductsVisible(false);
                  setProductStockInputs({});
                  setSelectedProducts(new Set());
                  setAutoPopulateVisible(true);
                }}
              />
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={[styles.modalOverlay, { backgroundColor: 'transparent' }]}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
                enabled={false}
              >
                <View style={[styles.autoPopulateModal, styles.categoryProductsModalContent]}>
                  <View style={styles.modalHeaderOptimized}>
                    <TouchableOpacity
                      onPress={() => {
                        setCategoryProductsSearchQuery('');
                        setCategoryProductsVisible(false);
                        setProductStockInputs({});
                        setSelectedProducts(new Set());
                        // Reopen category modal when going back
                        setAutoPopulateVisible(true);
                      }}
                      style={styles.modalHeaderActionButton}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <ChevronLeft color="#6B7280" size={22} />
                    </TouchableOpacity>

                    <View style={styles.modalHeaderCenter}>
                      <View style={styles.modalHeaderText}>
                        <Text style={styles.modalTitle} numberOfLines={1}>{selectedCategoryForView}</Text>
                        <Text style={styles.modalSubtitle}>
                          {selectedProducts.size > 0
                            ? `${selectedProducts.size} selected • ${(getCategoryProductCount(selectedCategoryForView) || filteredCategoryProducts.length)} products`
                            : `${getCategoryProductCount(selectedCategoryForView) || filteredCategoryProducts.length} products • Select to add`
                          }
                        </Text>
                      </View>
                    </View>

                    <View style={styles.modalHeaderRight}>
                      <TouchableOpacity
                        onPress={() => {
                          Alert.alert(
                            'Category Details',
                            `Category: ${selectedCategoryForView}\n\nTotal Products: ${categoryProducts.length}\nSelected: ${selectedProducts.size}\n\nSelect products and set quantities to add them to your inventory.`,
                            [{ text: 'OK' }]
                          );
                        }}
                        style={styles.modalHeaderActionButton}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Info color="#166534" size={20} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          setCategoryProductsSearchQuery('');
                          setCategoryProductsVisible(false);
                          setProductStockInputs({});
                          setSelectedProducts(new Set());
                          // Close all modals when using X button
                          setAutoPopulateVisible(false);
                        }}
                        style={styles.modalHeaderActionButton}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <X color="#6B7280" size={22} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {categoryProducts.length > 0 && (
                    <View style={styles.quickAddSearchWrapper}>
                      <View style={styles.quickAddSearchContainer}>
                        <Search color="#6B7280" size={20} />
                        <TextInput
                          style={styles.quickAddSearchInput}
                          placeholder="Search products in this category..."
                          placeholderTextColor="#9CA3AF"
                          value={categoryProductsSearchQuery}
                          onChangeText={setCategoryProductsSearchQuery}
                          autoCorrect={false}
                          autoCapitalize="none"
                          returnKeyType="search"
                          underlineColorAndroid="transparent"
                        />
                        {categoryProductsSearchQuery.length > 0 && (
                          <TouchableOpacity
                            onPress={() => setCategoryProductsSearchQuery('')}
                            style={styles.quickAddSearchClear}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <X color="#6B7280" size={18} />
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  )}

                  <View style={styles.quickAddModalScrollWrapper}>
                    {isLoadingCategoryProducts ? (
                      <View style={[styles.loadingContainer, { minHeight: 200, paddingVertical: 40 }]}>
                        <ActivityIndicator size="large" color="#166534" />
                        <Text style={styles.loadingText}>Loading products...</Text>
                      </View>
                    ) : categoryProducts.length === 0 ? (
                      <View style={[styles.emptyState, { minHeight: 200, paddingVertical: 40 }]}>
                        <Package color="#9CA3AF" size={64} strokeWidth={1.5} />
                        <Text style={styles.emptyStateTitle}>No Products Found</Text>
                        <Text style={styles.emptyStateSubtitle}>
                          No products available in this category.
                        </Text>
                      </View>
                    ) : filteredCategoryProducts.length === 0 ? (
                      <View style={[styles.emptyState, { minHeight: 160, paddingVertical: 24 }]}>
                        <Search color="#9CA3AF" size={48} strokeWidth={1.5} />
                        <Text style={styles.emptyStateTitle}>No matches</Text>
                        <Text style={styles.emptyStateSubtitle}>
                          No products match "{categoryProductsSearchQuery.trim()}". Try a different search.
                        </Text>
                        <TouchableOpacity
                          style={[styles.emptyStateButton, { marginTop: 12 }]}
                          onPress={() => setCategoryProductsSearchQuery('')}
                        >
                          <Text style={styles.emptyStateButtonText}>Clear search</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={{ flex: 1, minHeight: 0, backgroundColor: '#FFFFFF' }}>
                        {/* Select All Button */}
                        <View style={styles.selectAllContainer}>
                          <TouchableOpacity
                            style={styles.selectAllButton}
                            onPress={handleSelectAllInCategory}
                            disabled={isSelectingAllInCategory}
                            activeOpacity={0.7}
                          >
                            {isSelectingAllInCategory ? (
                              <ActivityIndicator size="small" color="#166534" />
                            ) : (
                              <Text style={styles.selectAllButtonText}>
                                {filteredCategoryProducts.every(p => selectedProducts.has(p._id as string))
                                  ? 'Deselect All'
                                  : 'Select All'}
                              </Text>
                            )}
                          </TouchableOpacity>
                        </View>
                        <FlatList
                          data={filteredCategoryProducts}
                          keyExtractor={(item, index) => {
                            const id = (item as any)._id ?? (item as any).id;
                            return id ? String(id) : `cat-product-${index}`;
                          }}
                          renderItem={({ item: product }) => {
                            const productId = product._id as string;
                            const isSelected = selectedProducts.has(productId);
                            const stockValue = productStockInputs[productId] || (isSelected ? '1' : '');
                            return (
                              <ProductStockInput
                                product={product}
                                productId={productId}
                                stockValue={stockValue}
                                isLoading={isLoading}
                                isSelected={isSelected}
                                onStockChange={(value) => handleCategoryProductStockChange(productId, value)}
                                onToggleSelect={() => handleCategoryProductToggleSelect(productId)}
                              />
                            );
                          }}
                          style={{ flex: 1 }}
                          contentContainerStyle={{ paddingTop: 20, paddingBottom: 20 }}
                          showsVerticalScrollIndicator={true}
                          keyboardShouldPersistTaps="handled"
                          keyboardDismissMode="on-drag"
                          initialNumToRender={12}
                          maxToRenderPerBatch={16}
                          updateCellsBatchingPeriod={50}
                          windowSize={8}
                          removeClippedSubviews={false}
                          onEndReached={handleLoadMoreCategoryProducts}
                          onEndReachedThreshold={0.4}
                          ListFooterComponent={
                            isLoadingMoreCategoryProducts ? (
                              <View style={{ paddingVertical: 16, alignItems: 'center' }}>
                                <ActivityIndicator size="small" color="#166534" />
                              </View>
                            ) : null
                          }
                        />

                        <View style={[styles.modalActions, { paddingTop: 16, paddingBottom: Platform.OS === 'ios' ? 24 : 16, paddingHorizontal: 0, backgroundColor: '#FFFFFF' }]}>
                          <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={() => {
                              setCategoryProductsVisible(false);
                              setProductStockInputs({});
                              setSelectedProducts(new Set());
                              // Reopen category modal when canceling
                              setAutoPopulateVisible(true);
                            }}
                          >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[
                              styles.applyButton,
                              (selectedProducts.size === 0 || isAddingProductsToInventory) && { opacity: 0.6 }
                            ]}
                            onPress={handleAddProductsToInventory}
                            disabled={selectedProducts.size === 0 || isAddingProductsToInventory}
                          >
                            {isAddingProductsToInventory ? (
                              <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                              <PackagePlus color="#FFFFFF" size={20} />
                            )}
                            <Text style={styles.applyButtonText}>
                              {isAddingProductsToInventory ? 'Adding to Inventory...' : 'Add to Inventory'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                </View>
              </KeyboardAvoidingView>
            </View>
          </Modal>

          <FilterProductsModal
            visible={filterVisible}
            onRequestClose={() => setFilterVisible(false)}
            categoryOptions={inventoryCategories}
            statusOptions={statuses}
            appliedCategory={selectedCategory}
            appliedStatus={selectedStatus}
            onApply={({ category, status }) => {
              setSelectedCategory(category);
              setSelectedStatus(status);
            }}
          />

          <PendingReviewModal
            visible={pendingQueueVisible}
            onRequestClose={() => setPendingQueueVisible(false)}
            items={pendingReviewModalRows}
            loading={loadingPendingQueue}
          />

          {/* Quick Tour - restrict to Inventory list screen only when this screen is focused */}
          {isFocused && currentScreen === 'list' && (
            <TourGuide
              steps={tourSteps}
              visible={isFocused && showTourGuide && !filterVisible && !pendingQueueVisible && !quickAddVisible && !autoPopulateVisible && !categoryProductsVisible}
              onComplete={handleTourComplete}
              onSkip={handleTourComplete}
            />
          )}
        </View>
      </View>
    );
  }

  if (currentScreen === 'form') {
    return (
      <View style={styles.app}>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" backgroundColor="#166534" />

          <View style={styles.formHeader}>
            {/* Decorative Pattern Circles */}
            <View style={styles.headerPattern}>
              <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
              <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
              <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
            </View>
            <TouchableOpacity
              onPress={() => {
                resetForm();
                setCurrentScreen('list');
              }}
              style={styles.backButton}
            >
              <ChevronLeft color="#FFFFFF" size={28} />
            </TouchableOpacity>
            <Text style={styles.formHeaderTitle}>
              {selectedProduct ? 'Edit Product' : 'Add New Product'}
            </Text>
            <View style={{ width: 40 }} />
          </View>

          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
            style={{ flex: 1 }}
          >
            <ScrollView
              style={styles.formScroll}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.formScrollContent}
              keyboardShouldPersistTaps="handled"
            >
            {/* Image Upload Section */}
            <View style={styles.imageUploadSection}>
              {uploadedImageUrl ? (
                <View style={styles.uploadedImageContainer}>
                  <Image
                    source={{ uri: uploadedImageUrl }}
                    style={styles.uploadedImage}
                    resizeMode="contain"
                  />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => {
                      setUploadedImageUrl(null);
                    }}
                  >
                    <X size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.imageUploadButton}
                  activeOpacity={0.7}
                  onPress={handleImageUpload}
                  disabled={isUploadingImage}
                >
                  {isUploadingImage ? (
                    <ActivityIndicator size="large" color="#14532d" />
                  ) : (
                    <>
                      <View style={styles.imageUploadIcon}>
                        <Camera color="#14532d" size={32} />
                      </View>
                      <Text style={styles.imageUploadTitle}>Upload Product Image</Text>
                      <Text style={styles.imageUploadSubtitle}>JPG, PNG or WEBP (Max 5MB)</Text>
                      <Text style={styles.imageUploadHint}>Tap to select image from gallery</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {/* Basic Information */}
            <View style={styles.formCard}>
              <View style={styles.formSectionHeader}>
                <Package color="#14532d" size={20} />
                <Text style={styles.formSectionTitle}>Basic Information</Text>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Product Name *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Enter product name"
                  value={formData.name}
                  onChangeText={(text) => updateField("name", text)}
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                  returnKeyType="next"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Description *</Text>
                <TextInput
                  style={[styles.formInput, styles.textArea]}
                  placeholder="Enter detailed product description"
                  value={formData.description}
                  onChangeText={(text) => updateField("description", text)}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                />
              </View>

              <View style={styles.formRow}>
                <View style={[styles.formHalf, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Category *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Select or type category (e.g., Electronics)"
                    value={formData.category}
                    onChangeText={(text) => {
                      updateField("category", text);
                      if (!isCategoryDropdownOpen) setIsCategoryDropdownOpen(true);
                    }}
                    onFocus={() => setIsCategoryDropdownOpen(true)}
                    onBlur={() => setTimeout(() => setIsCategoryDropdownOpen(false), 200)}
                    placeholderTextColor="#9CA3AF"
                    blurOnSubmit={false}
                    returnKeyType="next"
                  />
                  {isCategoryDropdownOpen && (availableCategoryOptions.length > 0 || showCreateCategoryOption) && (
                    <View style={categoryDropdownStyles.dropdownPanel}>
                      <FlatList
                        data={availableCategoryOptions}
                        keyExtractor={(item) => item}
                        style={{ maxHeight: 220 }}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={true}
                        nestedScrollEnabled={true}
                        scrollEventThrottle={16}
                        ListFooterComponent={
                          showCreateCategoryOption ? (
                            <>
                              {availableCategoryOptions.length > 0 && <View style={categoryDropdownStyles.divider} />}
                              <TouchableOpacity
                                style={categoryDropdownStyles.optionRow}
                                onPress={() => {
                                  const trimmed = (formData.category || '').trim();
                                  updateField("category", trimmed);
                                  setIsCategoryDropdownOpen(false);
                                }}
                                activeOpacity={0.7}
                              >
                                <View>
                                  <Text style={categoryDropdownStyles.optionText}>
                                    {(formData.category || '').trim()}
                                  </Text>
                                  <Text style={categoryDropdownStyles.optionSubText}>
                                    Use this as a new category
                                  </Text>
                                </View>
                              </TouchableOpacity>
                            </>
                          ) : null
                        }
                        renderItem={({ item: cat }) => (
                          <TouchableOpacity
                            style={categoryDropdownStyles.optionRow}
                            onPress={() => {
                              updateField("category", cat);
                              setIsCategoryDropdownOpen(false);
                            }}
                            activeOpacity={0.7}
                          >
                            <Text style={categoryDropdownStyles.optionText}>
                              {cat.replace(/_/g, " ")}
                            </Text>
                          </TouchableOpacity>
                        )}
                      />
                    </View>
                  )}
                </View>

                <View style={styles.formHalf}>
                  <Text style={styles.inputLabel}>Brand *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter brand name"
                    value={formData.brand}
                    onChangeText={(text) => updateField("brand", text)}
                    placeholderTextColor="#9CA3AF"
                    blurOnSubmit={false}
                    returnKeyType="next"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Tags</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g., wireless, premium, bestseller"
                  value={formData.tags}
                  onChangeText={(text) => updateField("tags", text)}
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                  returnKeyType="done"
                />
                <Text style={styles.inputHint}>Separate tags with commas</Text>
              </View>
            </View>

            {/* Pricing Information */}
            <View style={styles.formCard}>
              <View style={styles.formSectionHeader}>
                <TrendingUp color="#14532d" size={20} />
                <Text style={styles.formSectionTitle}>Pricing Information</Text>
              </View>

              <View style={styles.formRow}>
                <View style={styles.formHalf}>
                  <Text style={styles.inputLabel}>Selling Price *</Text>
                  <View style={styles.inputWithIcon}>
                    <Text style={styles.inputIcon}>$</Text>
                    <TextInput
                      value={formData.price}
                      onChangeText={(text) => updateField("price", text)}
                      placeholder="0.00"
                      style={[styles.formInput, styles.inputWithPadding]}
                      keyboardType="decimal-pad"
                      placeholderTextColor="#9CA3AF"
                      blurOnSubmit={false}
                      returnKeyType="next"
                    />
                  </View>
                </View>

                <View style={styles.formHalf}>
                  <Text style={styles.inputLabel}>Cost Price</Text>
                  <View style={styles.inputWithIcon}>
                    <Text style={styles.inputIcon}>$</Text>
                    <TextInput
                      value={formData.costPrice}
                      onChangeText={(text) => updateField("costPrice", text)}
                      placeholder="0.00"
                      style={[styles.formInput, styles.inputWithPadding]}
                      keyboardType="decimal-pad"
                      placeholderTextColor="#9CA3AF"
                      blurOnSubmit={false}
                      returnKeyType="next"
                    />
                  </View>
                </View>
              </View>

              {profitMargin && (
                <View style={styles.profitMarginCard}>
                  <Text style={styles.profitMarginLabel}>Profit Margin</Text>
                  <Text style={styles.profitMarginValue}>
                    ${profitMargin.profit} ({profitMargin.margin}%)
                  </Text>
                </View>
              )}
            </View>

            {/* Inventory Management */}
            <View style={styles.formCard}>
              <View style={styles.formSectionHeader}>
                <Package color="#14532d" size={20} />
                <Text style={styles.formSectionTitle}>Inventory Management</Text>
              </View>

              <View style={styles.formRow}>
                <View style={styles.formHalf}>
                  <Text style={styles.inputLabel}>Current Stock *</Text>
                  <TextInput
                    value={formData.stock}
                    onChangeText={(text) => updateField("stock", text)}
                    placeholder="0"
                    keyboardType="number-pad"
                    style={styles.formInput}
                    placeholderTextColor="#9CA3AF"
                    blurOnSubmit={false}
                    returnKeyType="next"
                  />
                </View>

                <View style={styles.formHalf}>
                  <Text style={styles.inputLabel}>Min Stock Alert</Text>
                  <TextInput
                    value={formData.minStock}
                    onChangeText={(text) => updateField("minStock", text)}
                    placeholder="0"
                    keyboardType="number-pad"
                    style={styles.formInput}
                    placeholderTextColor="#9CA3AF"
                    blurOnSubmit={false}
                    returnKeyType="next"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Max Stock Capacity</Text>
                <TextInput
                  value={formData.maxStock}
                  onChangeText={(text) => updateField("maxStock", text)}
                  placeholder="0"
                  keyboardType="number-pad"
                  style={styles.formInput}
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                  returnKeyType="done"
                />
              </View>
            </View>

            {/* Product Identification */}
            <View style={styles.formCard}>
              <View style={styles.formSectionHeader}>
                <Filter color="#14532d" size={20} />
                <Text style={styles.formSectionTitle}>Product Identification</Text>
              </View>

              <View style={styles.formRow}>
                <View style={styles.formHalf}>
                  <Text style={styles.inputLabel}>SKU (Optional)</Text>
                  <TextInput
                    value={formData.sku}
                    onChangeText={(text) => updateField("sku", text)}
                    placeholder="Enter SKU (optional)"
                    style={styles.formInput}
                    placeholderTextColor="#9CA3AF"
                    blurOnSubmit={false}
                    returnKeyType="next"
                  />
                </View>

                <View style={styles.formHalf}>
                  <Text style={styles.inputLabel}>UPC *</Text>
                  <TextInput
                    value={formData.upc}
                    onChangeText={(text) => updateField("upc", text)}
                    placeholder="Scan or enter UPC"
                    style={styles.formInput}
                    placeholderTextColor="#9CA3AF"
                    blurOnSubmit={false}
                    returnKeyType="next"
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Barcode/EAN</Text>
                <TextInput
                  value={formData.barcode}
                  onChangeText={(text) => updateField("barcode", text)}
                  placeholder="Optional secondary barcode"
                  keyboardType="number-pad"
                  style={styles.formInput}
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                  returnKeyType="next"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Variants</Text>
                <TextInput
                  value={formData.variants}
                  onChangeText={(text) => updateField("variants", text)}
                  placeholder="e.g., Small, Medium, Large OR Black, White, Blue"
                  style={styles.formInput}
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                  returnKeyType="done"
                />
                <Text style={styles.inputHint}>Separate variants with commas</Text>
              </View>
            </View>

            {/* Physical Properties */}
            <View style={styles.formCard}>
              <View style={styles.formSectionHeader}>
                <Layers color="#14532d" size={20} />
                <Text style={styles.formSectionTitle}>Physical Properties</Text>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Weight</Text>
                <TextInput
                  value={formData.weight}
                  onChangeText={(text) => updateField("weight", text)}
                  placeholder="e.g., 500g or 1.5kg"
                  style={styles.formInput}
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                  returnKeyType="next"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Dimensions (L × W × H)</Text>
                <TextInput
                  value={formData.dimensions}
                  onChangeText={(text) => updateField("dimensions", text)}
                  placeholder="e.g., 20cm × 15cm × 10cm"
                  style={styles.formInput}
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Supplier & Manufacturer */}
            <View style={styles.formCard}>
              <View style={styles.formSectionHeader}>
                <ShoppingCart color="#14532d" size={20} />
                <Text style={styles.formSectionTitle}>Supplier & Manufacturer</Text>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Manufacturer</Text>
                <TextInput
                  value={formData.manufacturer}
                  onChangeText={(text) => updateField("manufacturer", text)}
                  placeholder="Enter manufacturer name"
                  style={styles.formInput}
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                  returnKeyType="next"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Supplier</Text>
                <TextInput
                  value={formData.supplier}
                  onChangeText={(text) => updateField("supplier", text)}
                  placeholder="Enter supplier name"
                  style={styles.formInput}
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                  returnKeyType="next"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Warranty Period</Text>
                <TextInput
                  value={formData.warranty}
                  onChangeText={(text) => updateField("warranty", text)}
                  placeholder="e.g., 1 year, 6 months, No warranty"
                  style={styles.formInput}
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Additional Notes */}
            <View style={styles.formCard}>
              <View style={styles.formSectionHeader}>
                <Edit2 color="#14532d" size={20} />
                <Text style={styles.formSectionTitle}>Additional Notes</Text>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.inputLabel}>Internal Notes</Text>
                <TextInput
                  value={formData.notes}
                  onChangeText={(text) => updateField("notes", text)}
                  placeholder="Add any internal notes or special instructions..."
                  style={[styles.formInput, styles.textArea]}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  placeholderTextColor="#9CA3AF"
                  blurOnSubmit={false}
                />
              </View>
            </View>

            {/* Form Actions */}
            <View style={styles.formActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                activeOpacity={0.7}
                onPress={() => {
                  resetForm();
                  setCurrentScreen('list');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveButton}
                activeOpacity={0.8}
                onPress={handleSaveProduct}
              >
                <Check color="#FFFFFF" size={20} />
                <Text style={styles.saveButtonText}>
                  {selectedProduct ? 'Update Product' : 'Save Product'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </View>
    );
  }

  if (currentScreen === 'detail') {
    if (!selectedProduct) {
      return (
        <View style={styles.app}>
          <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#166534" />
          </View>
        </View>
      );
    }

    const hasInventoryInfo = !!(selectedProduct.inventoryId && (selectedProduct.productInventoryId || selectedProduct.productId));

    return (
      <View style={styles.app}>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" backgroundColor="#166534" />

          <View style={styles.detailHeader}>
            {/* Decorative Pattern Circles */}
            <View style={styles.headerPattern}>
              <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
              <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
              <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
            </View>
            <TouchableOpacity
              onPress={() => {
                if (cameFromDashboard) {
                  setCurrentScreen('list');
                  setSelectedProduct(null);
                  setCameFromDashboard(false);
                  const shouldOpenModal = cameFromModal;
                  setCameFromModal(false);
                  (navigation as any).navigate('home', { openNewProductsModal: shouldOpenModal });
                } else {
                  setCurrentScreen('list');
                }
              }}
              style={styles.backButton}
            >
              <ChevronLeft color="#FFFFFF" size={28} />
            </TouchableOpacity>
            <Text style={styles.detailHeaderTitle}>Product Details</Text>
            <View style={styles.detailHeaderActions}>
              <TouchableOpacity
                style={styles.headerActionButton}
                onPress={() => setReportIssueVisible(true)}
                accessibilityLabel="Report issue"
              >
                <Flag color="#FFFFFF" size={20} />
              </TouchableOpacity>
              {hasInventoryInfo ? (
                <>
                  <TouchableOpacity
                    style={styles.headerActionButton}
                    onPress={() => handleDeleteProduct(selectedProduct.inventoryId || '', selectedProduct.productInventoryId || selectedProduct.productId)}
                  >
                    <Trash2 color="#FFFFFF" size={20} />
                  </TouchableOpacity>
                </>
              ) : null}
            </View>
          </View>

          <ScrollView
            style={styles.detailScroll}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.detailScrollContent}
          >
            <View style={styles.detailImageCard}>
              {selectedProduct.images && Array.isArray(selectedProduct.images) && selectedProduct.images.length > 0 && selectedProduct.images[0] ? (
                <Image
                  source={{ uri: selectedProduct.images[0] }}
                  style={styles.detailProductImage}
                  resizeMode="contain"
                />
              ) : (
                <Text style={styles.detailEmoji}>{selectedProduct.image}</Text>
              )}
            </View>

            <View style={styles.detailCard}>
              <View style={styles.detailTitleRow}>
                <View style={styles.detailTitleContainer}>
                  <Text style={styles.detailProductName}>{selectedProduct.name}</Text>
                  <Text style={styles.detailProductCategory}>{selectedProduct.category.replace(/_/g, ' ')}</Text>
                </View>
                {hasInventoryInfo && (
                  <View style={[styles.statusBadge, styles.detailStatusBadge,
                  selectedProduct.status === 'In Stock' && styles.statusInStock,
                  selectedProduct.status === 'Low Stock' && styles.statusLowStock,
                  selectedProduct.status === 'Out of Stock' && styles.statusOutStock
                  ]}>
                    <View style={[styles.statusDot,
                    selectedProduct.status === 'In Stock' && styles.dotInStock,
                    selectedProduct.status === 'Low Stock' && styles.dotLowStock,
                    selectedProduct.status === 'Out of Stock' && styles.dotOutStock
                    ]} />
                    <Text style={styles.statusText}>{selectedProduct.status}</Text>
                  </View>
                )}
              </View>

              {hasInventoryInfo && (
                <>
                  <View style={styles.statsContainer}>
                    {/* <View style={styles.statBox}>
                    <View style={styles.statIcon}>
                      <TrendingUp color="#14532d" size={24} />
                    </View>
                    <Text style={styles.statLabel}>Price</Text>
                    <Text style={styles.statValue}>${selectedProduct.price}</Text>
                  </View> */}

                    <View style={styles.statBox}>
                      <View style={styles.statIcon}>
                        <Package color="#14532d" size={24} />
                      </View>
                      <Text style={styles.statLabel}>In Stock</Text>
                      <Text style={styles.statValue}>{selectedProduct.stock}</Text>
                    </View>
                  </View>

                  {/* Stock management: quantity shortcuts + store price / deal / descriptions (saved to store product config) */}
                  <View style={styles.detailQuickStock}>
                    <View style={styles.detailQuickStockHeader}>
                      <Text style={styles.detailQuickStockTitle}>Stock Management</Text>
                      {detailStoreConfigLoading ? (
                        <ActivityIndicator size="small" color="#166534" />
                      ) : null}
                    </View>
                    <View style={styles.detailQuickButtons}>
                      <TouchableOpacity
                        style={styles.detailStockButton}
                        onPress={() => {
                          const inventoryId = selectedProduct?.inventoryId;
                          const productId = selectedProduct?.productInventoryId || selectedProduct?.productId;
                          if (inventoryId && productId) {
                            handleQuickStockUpdate(inventoryId, productId, -10);
                          } else {
                            console.error('[Detail] Missing inventoryId or productId:', { inventoryId, productId, selectedProduct });
                            feedback.error('Unable to update stock: Missing product information');
                          }
                        }}
                        disabled={isLoading || !selectedProduct?.inventoryId || !(selectedProduct?.productInventoryId || selectedProduct?.productId)}
                      >
                        <PackageMinus color="#EF4444" size={20} />
                        <Text style={styles.detailStockButtonText}>-10</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.detailQuickStockEditButton,
                          (isLoading || !selectedProduct?.inventoryId || !(selectedProduct?.productInventoryId || selectedProduct?.productId)) &&
                          { opacity: 0.5 },
                        ]}
                        onPress={openDetailQuickStockEditor}
                        disabled={
                          isLoading ||
                          !selectedProduct?.inventoryId ||
                          !(selectedProduct?.productInventoryId || selectedProduct?.productId)
                        }
                        activeOpacity={0.8}
                        accessibilityLabel="Edit stock quantity"
                      >
                        <Edit2 color="#111827" size={16} strokeWidth={2.5} />
                        <Text style={styles.detailQuickStockEditButtonText}>Edit Stock</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.detailStockButton}
                        onPress={() => {
                          const inventoryId = selectedProduct?.inventoryId;
                          const productId = selectedProduct?.productInventoryId || selectedProduct?.productId;
                          if (inventoryId && productId) {
                            handleQuickStockUpdate(inventoryId, productId, 10);
                          } else {
                            console.error('[Detail] Missing inventoryId or productId:', { inventoryId, productId, selectedProduct });
                            feedback.error('Unable to update stock: Missing product information');
                          }
                        }}
                        disabled={isLoading || !selectedProduct?.inventoryId || !(selectedProduct?.productInventoryId || selectedProduct?.productId)}
                      >
                        <PackagePlus color="#10B981" size={20} />
                        <Text style={styles.detailStockButtonText}>+10</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.detailStockManagementSection}>
                      <View style={styles.detailPricingSectionIntro}>
                        <Text style={styles.detailPricingEyebrow}>STORE LISTING</Text>
                        <Text style={styles.detailPricingHeadline}>Pricing & offers</Text>
                        <Text style={styles.detailPricingSub}>
                          Set your costs and shelf price, add how customers read about this item, then optionally turn on a
                          special price.
                        </Text>
                      </View>

                      <View style={[styles.detailConfigCard, styles.detailConfigCardAccent]}>
                        <View style={styles.detailConfigCardHeader}>
                          <View style={styles.detailConfigCardIconWrap}>
                            <CircleDollarSign color="#166534" size={22} strokeWidth={2.2} />
                          </View>
                          <View style={styles.detailConfigCardTitleBlock}>
                            <Text style={styles.detailConfigCardTitle}>Prices & profit</Text>
                            <Text style={styles.detailConfigCardSubtitle}>Regular selling price and what you pay per unit</Text>
                          </View>
                        </View>
                        <View style={styles.formRow}>
                          <View style={styles.formHalf}>
                            <Text style={styles.inputLabel}>Selling price</Text>
                            <View style={styles.inputWithIcon}>
                              <Text style={styles.inputIcon}>$</Text>
                              <TextInput
                                value={detailProductPrice}
                                onChangeText={setDetailProductPrice}
                                placeholder="0.00"
                                style={[styles.formInput, styles.inputWithPadding]}
                                keyboardType="decimal-pad"
                                placeholderTextColor="#9CA3AF"
                                editable={!detailStoreConfigLoading && !detailStoreConfigSaving}
                                blurOnSubmit={false}
                              />
                            </View>
                          </View>
                          <View style={styles.formHalf}>
                            <Text style={styles.inputLabel}>Cost price</Text>
                            <View style={styles.inputWithIcon}>
                              <Text style={styles.inputIcon}>$</Text>
                              <TextInput
                                value={detailCostPrice}
                                onChangeText={setDetailCostPrice}
                                placeholder="0.00"
                                style={[styles.formInput, styles.inputWithPadding]}
                                keyboardType="decimal-pad"
                                placeholderTextColor="#9CA3AF"
                                editable={!detailStoreConfigLoading && !detailStoreConfigSaving}
                                blurOnSubmit={false}
                              />
                            </View>
                          </View>
                        </View>
                        {detailProfitMargin ? (
                          <View style={styles.detailProfitMarginRow}>
                            <View style={styles.detailProfitMarginLeft}>
                              <Percent color="#166534" size={18} strokeWidth={2.4} />
                              <Text style={styles.detailProfitMarginLabel}>Estimated margin</Text>
                            </View>
                            <Text style={styles.detailProfitMarginValue}>
                              ${detailProfitMargin.profit} · {detailProfitMargin.margin}%
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.detailConfigCard}>
                        <View style={styles.detailConfigCardHeader}>
                          <View style={[styles.detailConfigCardIconWrap, styles.detailConfigCardIconWrapMuted]}>
                            <FileText color="#475569" size={20} strokeWidth={2.2} />
                          </View>
                          <View style={styles.detailConfigCardTitleBlock}>
                            <Text style={styles.detailConfigCardTitle}>How it reads in your store</Text>
                            <Text style={styles.detailConfigCardSubtitle}>Shown to customers alongside the product</Text>
                          </View>
                        </View>
                        <View style={[styles.formGroup, { marginBottom: 0 }]}>
                          <Text style={styles.inputLabel}>Description</Text>
                          <TextInput
                            value={detailProductDescription}
                            onChangeText={setDetailProductDescription}
                            placeholder="Short, friendly description for this product"
                            placeholderTextColor="#9CA3AF"
                            style={[styles.formInput, styles.textArea]}
                            multiline
                            numberOfLines={4}
                            textAlignVertical="top"
                            editable={!detailStoreConfigLoading && !detailStoreConfigSaving}
                          />
                        </View>
                      </View>

                      <View
                        style={[
                          styles.detailConfigCard,
                          detailDealEnabled ? styles.detailConfigCardDealOn : styles.detailConfigCardDealOff,
                        ]}
                      >
                        <View style={styles.detailConfigCardHeader}>
                          <View style={[styles.detailConfigCardIconWrap, styles.detailConfigCardIconWrapDeal]}>
                            <Tag color="#B45309" size={20} strokeWidth={2.2} />
                          </View>
                          <View style={styles.detailConfigCardTitleBlock}>
                            <Text style={styles.detailConfigCardTitle}>Special offer</Text>
                            <Text style={styles.detailConfigCardSubtitle}>Optional — highlight a lower price and a short line of copy</Text>
                          </View>
                        </View>
                        <View style={styles.detailDealToggleSurface}>
                          <View style={styles.detailDealToggleTextWrap}>
                            <Text style={styles.detailDealToggleTitle}>Turn on for this product</Text>
                            <Text style={styles.detailDealToggleHint}>
                              When on, shoppers can see your deal price and message in the customer app.
                            </Text>
                          </View>
                          <Switch
                            value={detailDealEnabled}
                            onValueChange={(v) => {
                              setDetailDealEnabled(v);
                              if (!v) {
                                setDetailDealPrice('');
                                setDetailDealDescription('');
                              }
                            }}
                            disabled={detailStoreConfigLoading || detailStoreConfigSaving}
                            trackColor={{ false: '#E5E7EB', true: '#86efac' }}
                            thumbColor={detailDealEnabled ? '#166534' : '#f4f4f5'}
                          />
                        </View>
                        <View style={styles.formGroup}>
                          <Text style={[styles.inputLabel, !detailDealEnabled && { opacity: 0.55 }]}>Deal price</Text>
                          <View style={styles.inputWithIcon}>
                            <Text style={styles.inputIcon}>$</Text>
                            <TextInput
                              value={detailDealPrice}
                              onChangeText={setDetailDealPrice}
                              placeholder="0.00"
                              placeholderTextColor="#9CA3AF"
                              keyboardType="decimal-pad"
                              style={[
                                styles.formInput,
                                styles.inputWithPadding,
                                !detailDealEnabled && { opacity: 0.6 },
                              ]}
                              editable={detailDealEnabled && !detailStoreConfigLoading && !detailStoreConfigSaving}
                              blurOnSubmit={false}
                            />
                          </View>
                        </View>
                        <View style={[styles.formGroup, { marginBottom: 0 }]}>
                          <Text style={[styles.inputLabel, !detailDealEnabled && { opacity: 0.55 }]}>Deal message</Text>
                          <TextInput
                            value={detailDealDescription}
                            onChangeText={setDetailDealDescription}
                            placeholder="e.g. Limited time, Buy 2 get 1"
                            placeholderTextColor="#9CA3AF"
                            style={[styles.formInput, styles.textArea, !detailDealEnabled && { opacity: 0.6 }]}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                            editable={detailDealEnabled && !detailStoreConfigLoading && !detailStoreConfigSaving}
                          />
                        </View>
                        {detailCustomerPricePreview ? (
                          <View style={[styles.detailCustomerPreview, styles.detailCustomerPreviewEmbedded]}>
                            <Store color="#166534" size={18} strokeWidth={2.2} />
                            <Text style={styles.detailCustomerPreviewText} numberOfLines={3}>
                              <Text style={styles.detailCustomerPreviewLabel}>Customer view · </Text>
                              List{' '}
                              <Text style={styles.detailCustomerStrike}>${detailCustomerPricePreview.list}</Text>
                              {' · Deal '}
                              <Text style={styles.detailCustomerDealPrice}>${detailCustomerPricePreview.deal}</Text>
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.detailStockManagementSaveButton,
                          (detailStoreConfigLoading || detailStoreConfigSaving) && styles.detailStockManagementSaveButtonDisabled,
                        ]}
                        onPress={handleSaveStoreProductConfig}
                        disabled={detailStoreConfigLoading || detailStoreConfigSaving}
                        activeOpacity={0.85}
                      >
                        <Check color="#FFFFFF" size={20} />
                        <Text style={styles.detailStockManagementSaveButtonText}>
                          {detailStoreConfigSaving ? 'Saving…' : 'Save pricing & offers'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </>
              )}
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.sectionTitle}>Product Information</Text>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Brand</Text>
                <Text style={styles.infoValue}>{selectedProduct.brand}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Category</Text>
                <Text style={styles.infoValue}>{selectedProduct.category.replace(/_/g, ' ')}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>UPC</Text>
                <Text style={styles.infoValue}>
                  {selectedProduct.upc || '—'}
                </Text>
              </View>

              {/* <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Price</Text>
              <Text style={styles.infoValue}>${selectedProduct.price}</Text>
            </View> */}
            </View>

            {hasInventoryInfo && (
              <View style={styles.detailCard}>
                {selectedProduct.inventoryId && (selectedProduct.productInventoryId || selectedProduct.productId) && (
                  <ProductStockHistoryChart
                    inventoryId={selectedProduct.inventoryId}
                    productId={selectedProduct.productInventoryId || selectedProduct.productId}
                  />
                )}
              </View>
            )}
          </ScrollView>

          <ReportIssueModal
            visible={reportIssueVisible}
            onClose={() => setReportIssueVisible(false)}
            entityType="product"
            entityId={String(selectedProduct.productInventoryId || selectedProduct.productId || (selectedProduct as any)._id || '')}
            entityTitle={selectedProduct.name}
          />

          <QuickStockUpdateModal
            visible={quickAddVisible}
            onRequestClose={() => setQuickAddVisible(false)}
            productTitle={String(selectedProduct?.name ?? 'Product')}
            currentStock={Number.parseInt(String(selectedProduct?.stock ?? 0), 10) || 0}
            productImageUri={selectedProduct?.images?.[0]}
            onConfirm={handleQuickStockConfirm}
            isSubmitting={quickStockSubmitting}
          />
        </View>
      </View>
    );
  }

  // Default fallback - show list screen
  return (
    <View style={styles.app}>
      <View style={styles.container} />
    </View>
  );
};

export default InventoryManagement;

