import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Image,
  RefreshControl,
  Animated,
  Easing,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { Package, Store, MapPin, Clock, Box } from "lucide-react-native";
import { Header } from "../../components/Header";
import StandaloneBottomBar from "../../components/StandaloneBottomBar";
import { styles } from "./styles";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { productService, searchService, storeProductConfigService } from "../../services";
import { resolveImageUrl, calculateStockStatus } from "../../services/utils";

const { width } = Dimensions.get("window");

type RouteParams = {
  ProductDetails: {
    id?: string;
    productId?: string;
    stationId?: string | number;
    stockCount?: number;
    thresholdLow?: number;
    stockStatus?: string;
    productPrice?: number | null;
    dealPrice?: number | null;
    dealDescription?: string;
    productDescription?: string;
  };
};

type Props = {
  route: RouteProp<RouteParams, "ProductDetails">;
};

// --- STATIC FALLBACKS (For fields missing in Schema) ---
const STATIC_RATING = 4.8;
const STATIC_REVIEWS = 120;
const STATIC_DESCRIPTION_FALLBACK = "No description available for this product.";
const STATIC_SPECIFICATIONS = [
  { icon: "battery-charging", value: "30 hours", label: "Battery Life" },
  { icon: "scale-outline", value: "250g", label: "Weight" },
  { icon: "shield-checkmark", value: "2 years", label: "Warranty" },
  { icon: "wifi", value: "10 meters", label: "Range" },
];
const STATIC_FEATURES = [
  "High Quality Materials",
  "Authentic Brand",
  "Best Market Price",
  "Instant Availability",
];

const ProductDetailsScreen: React.FC<Props> = ({ route }) => {
  const navigation = useNavigation();
  const routeProductId = route?.params?.productId ?? route?.params?.id;
  const routeStationId = route?.params?.stationId ?? null;

  const [product, setProduct] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [activeSlide, setActiveSlide] = useState(0);
  const IMAGE_WIDTH = width - 72; // width - (marginHorizontal: 20*2) - (padding: 16*2)

  // --- RENDER HELPERS ---
  const imageUrls = React.useMemo(() => {
    if (!product) return [];
    
    let urls: string[] = [];
    
    // First try images array
    if (product.images && Array.isArray(product.images) && product.images.length > 0) {
      urls = product.images
        .filter((img: any) => img !== null && img !== undefined) // Filter out null/undefined
        .map((img: any) => {
          // Safe extraction - handle string or object
          let raw: string | null = null;
          if (typeof img === "string") {
            raw = img.trim(); // Trim whitespace
            if (raw.length === 0) return null; // Skip empty strings
          } else if (img && typeof img === "object") {
            raw = img?.url || img?.image || img?.src || null;
            if (raw && typeof raw === 'string') {
              raw = raw.trim();
              if (raw.length === 0) return null;
            }
          }
          // If it's still not a string, skip it
          if (typeof raw !== 'string' || !raw) return null;
          // Images from backend are already signed URLs, so use them directly
          // Only resolve if it's not already a full URL
          if (raw.startsWith('http') || raw.startsWith('file')) {
            return raw;
          }
          const resolved = resolveImageUrl(raw);
          return resolved || raw; // Fallback to raw if resolveImageUrl returns undefined
        })
        .filter((url: any): url is string => {
          // Filter out null, undefined, empty strings, and short emoji strings that aren't valid URLs
          if (typeof url !== 'string' || url.length === 0) return false;
          // If it's a short string (less than 5 chars) and doesn't look like a URL, exclude it
          if (url.length < 5 && !url.includes('/') && !url.startsWith('http') && !url.startsWith('file')) return false;
          return true;
        });
    }
    
    // Fallback to single image field if no images array or array is empty
    if (urls.length === 0 && product.image) {
      let raw: string | null = null;
      if (typeof product.image === "string") {
        raw = product.image;
      } else if (product.image && typeof product.image === "object") {
        raw = product.image?.url || product.image?.image || product.image?.src || null;
      }
      if (typeof raw === 'string' && raw) {
        // Images from backend are already signed URLs, so use them directly
        if (raw.startsWith('http') || raw.startsWith('file')) {
          urls.push(raw);
        } else {
          const url = resolveImageUrl(raw);
          if (url) {
            urls.push(url);
          } else if (raw) {
            urls.push(raw); // Fallback to raw URL
          }
        }
      }
    }
    
    return urls;
  }, [product]);

  const fetchInventoryByProduct = async (id: string) => {
    try {
      const res = await searchService.getByProductId(id);
      return res;
    } catch (err) {
      console.warn("[ProductDetails] searchService failed:", err);
      return null;
    }
  };

  const mergeStoreDetailsIntoProduct = (
    prod: any,
    availability: any[],
    stationId?: any,
    listStock?: { stockCount?: number; thresholdLow?: number; stockStatus?: string }
  ) => {
    if (!Array.isArray(availability) || availability.length === 0) return prod;

    let chosen = stationId ? availability.find((a) => String(a.stationId) === String(stationId)) ?? null : null;
    if (!chosen) chosen = availability[0];

    const quantity = listStock?.stockCount != null
      ? Number(listStock.stockCount)
      : Number(chosen.quantity ?? 0);
    const thresholdLow = listStock?.thresholdLow != null
      ? Number(listStock.thresholdLow)
      : Number(chosen.thresholdLow ?? 5);

    // Use list status when provided; otherwise derive from quantity only (never trust API OUT when qty > 0)
    const stockInfo =
      listStock?.stockStatus != null && listStock.stockStatus !== ""
        ? calculateStockStatus(quantity, thresholdLow, listStock.stockStatus)
        : calculateStockStatus(quantity, thresholdLow, null);

    return {
      ...prod,
      stationId: chosen.stationId,
      storeName: chosen.stationName ?? prod.storeName ?? null,
      inStock: stockInfo.isInStock,
      stockCount: quantity,
      stockStatus: stockInfo.status,
      price: prod.price,
      currency: prod.currency ?? "USD",
      distance: chosen.distance ?? null,
      time: chosen.time ?? null,
      storeRating: chosen.rating ?? 0,
      storeReviews: chosen.reviews ?? 0,
      availability,
    };
  };

  const fetchAll = async () => {
    if (!routeProductId) {
      setError("No product id provided");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const inv = await fetchInventoryByProduct(routeProductId);

    if (!inv || !inv.product) {
      setError("Product not found");
      setProduct(null);
      setLoading(false);
      return;
    }

    // Extract images properly - handle both array and single image
    let productImages: any[] = [];
    
    // Try multiple ways to get images
    if (Array.isArray(inv.product.images) && inv.product.images.length > 0) {
      // Filter out empty strings and null values
      productImages = inv.product.images.filter((img: any) => {
        if (!img) return false;
        if (typeof img === 'string') return img.trim().length > 0;
        if (typeof img === 'object') return img.url || img.image || img.src;
        return false;
      });
    } else if (inv.product.image) {
      // If single image exists, convert to array (only if it's valid)
      const singleImg = inv.product.image;
      if (typeof singleImg === 'string' && singleImg.trim().length > 0) {
        productImages = [singleImg];
      } else if (singleImg && typeof singleImg === 'object' && (singleImg.url || singleImg.image || singleImg.src)) {
        productImages = [singleImg];
      }
    } else if (inv.product.images && !Array.isArray(inv.product.images)) {
      // If images is not an array but exists, wrap it (only if valid)
      const imagesValue: any = inv.product.images;
      if (typeof imagesValue === 'string' && imagesValue.trim().length > 0) {
        productImages = [imagesValue];
      } else if (imagesValue && typeof imagesValue === 'object') {
        productImages = [imagesValue];
      }
    }
    
    // Also check if product has a nested structure (like productId.product.images)
    if (productImages.length === 0 && inv.product.productId && typeof inv.product.productId === 'object') {
      const nestedProduct = inv.product.productId as any;
      if (nestedProduct && Array.isArray(nestedProduct.images) && nestedProduct.images.length > 0) {
        productImages = nestedProduct.images.filter((img: any) => {
          if (!img) return false;
          if (typeof img === 'string') return img.trim().length > 0;
          if (typeof img === 'object') return img.url || img.image || img.src;
          return false;
        });
      } else if (nestedProduct && nestedProduct.image) {
        const nestedImg = nestedProduct.image;
        if (typeof nestedImg === 'string' && nestedImg.trim().length > 0) {
          productImages = [nestedImg];
        } else if (nestedImg && typeof nestedImg === 'object' && (nestedImg.url || nestedImg.image || nestedImg.src)) {
          productImages = [nestedImg];
        }
      }
    }
    

    // FIX: Add ': any' type here so we can extend it later
    let finalProduct: any = {
      _id: inv.product._id,
      name: inv.product.name,
      images: productImages,
      image: inv.product.image || (productImages.length > 0 ? productImages[0] : null), // Also include single image field
      category: inv.product.category,
      price: inv.product.price,
      currency: inv.product.currency ?? "USD",
      // DYNAMIC FIELDS
      description: inv.product.description || STATIC_DESCRIPTION_FALLBACK,
      brand: inv.product.brand || "Generic",
      sku: inv.product.sku || inv.product.productId || inv.product._id,
      size: inv.product.size || "Medium",
      color: inv.product.color || "Matte Black",
      originalPrice: inv.product.originalPrice || null,
      // STATIC FIELDS (Not in schema)
      rating: STATIC_RATING,
      reviews: STATIC_REVIEWS,
      features: STATIC_FEATURES,
      specifications: STATIC_SPECIFICATIONS
    };

    // 2. Merge Inventory Data (pass list stock when coming from store profile so detail matches list)
    const listStock =
      route?.params?.stockCount != null || route?.params?.stockStatus != null
        ? {
            stockCount: route?.params?.stockCount,
            thresholdLow: route?.params?.thresholdLow,
            stockStatus: route?.params?.stockStatus,
          }
        : undefined;
    if (inv && Array.isArray(inv.availability)) {
      finalProduct = mergeStoreDetailsIntoProduct(
        finalProduct,
        inv.availability,
        routeStationId,
        listStock
      );
    } else if (listStock) {
      // No availability from API but we have list stock (from store profile) — use it so detail matches list
      const stockInfo = calculateStockStatus(
        Number(listStock.stockCount ?? 0),
        Number(listStock.thresholdLow ?? 5),
        listStock.stockStatus
      );
      finalProduct = {
        ...finalProduct,
        inStock: stockInfo.isInStock,
        stockCount: listStock.stockCount ?? 0,
        stockStatus: stockInfo.status,
        storeName: finalProduct.storeName ?? "Store",
      };
    } else {
      finalProduct = { ...finalProduct, inStock: false, stockCount: 0, storeName: "No Nearby Stores" };
    }

    // Final override: if list passed stock info, always use it so detail matches list
    if (listStock && (listStock.stockCount != null || listStock.stockStatus != null)) {
      const qty = Number(listStock.stockCount ?? finalProduct.stockCount ?? 0);
      const thresh = Number(listStock.thresholdLow ?? 5);
      const info =
        listStock.stockStatus != null && listStock.stockStatus !== ""
          ? calculateStockStatus(qty, thresh, listStock.stockStatus)
          : calculateStockStatus(qty, thresh, null);
      finalProduct = {
        ...finalProduct,
        stockCount: qty,
        stockStatus: info.status,
        inStock: info.isInStock,
      };
    }

    const stationIdForConfig = routeStationId ?? finalProduct.stationId;
    if (stationIdForConfig) {
      try {
        const cfg = await storeProductConfigService.get(String(stationIdForConfig), String(routeProductId));
        if (cfg) {
          finalProduct = {
            ...finalProduct,
            productPrice: cfg.productPrice ?? null,
            dealPrice: cfg.dealPrice ?? null,
            dealDescription: cfg.dealDescription ?? "",
            productDescription: cfg.productDescription ?? "",
          };
        }
      } catch {
        // Keep base product data if config fetch fails.
      }
    } else if (route?.params) {
      // Fallback from navigation params (if provided by store profile list cards).
      finalProduct = {
        ...finalProduct,
        productPrice: route.params.productPrice ?? null,
        dealPrice: route.params.dealPrice ?? null,
        dealDescription: route.params.dealDescription ?? "",
        productDescription: route.params.productDescription ?? "",
      };
    }

    setProduct(finalProduct);
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, [routeProductId, routeStationId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  };

  // Skeleton Loader Component (showHeader: false = real header is used, so only body skeleton)
  const SkeletonLoader = ({ showHeader = true }: { showHeader?: boolean }) => {
    const shimmerAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      Animated.loop(
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    }, []);

    const shimmerTranslateX = shimmerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [-200, 200],
    });

    const shimmerOpacity = shimmerAnim.interpolate({
      inputRange: [0, 0.3, 0.5, 0.7, 1],
      outputRange: [0.3, 0.6, 0.9, 0.6, 0.3],
    });

    const ShimmerView = ({ style }: { style: any }) => (
      <View style={[style, { backgroundColor: '#F1F5F9', overflow: 'hidden' }]}>
        <Animated.View
          style={[
            styles.shimmerOverlay,
            {
              transform: [{ translateX: shimmerTranslateX }],
              opacity: shimmerOpacity,
            },
          ]}
        />
      </View>
    );

    const skeletonBody = (
      <>
        {/* Header Card Skeleton */}
        <View style={styles.headerContainer}>
          <ShimmerView style={styles.prodImageContainer} />
          <View style={styles.headerTopRow}>
            <ShimmerView style={{ height: 24, width: 100, borderRadius: 8 }} />
            <ShimmerView style={{ height: 20, width: 80, borderRadius: 8 }} />
          </View>
          <ShimmerView style={{ height: 28, width: '80%', borderRadius: 6, marginBottom: 12 }} />
          <ShimmerView style={{ height: 24, width: 100, borderRadius: 12 }} />
        </View>

        {/* Store Card Skeleton */}
        <View style={styles.mainContent}>
          <View style={styles.section}>
            <ShimmerView style={{ height: 18, width: 120, borderRadius: 4, marginBottom: 12 }} />
            <View style={styles.storeCard}>
              <ShimmerView style={styles.storeIconBox} />
              <View style={{ flex: 1 }}>
                <ShimmerView style={{ height: 14, width: 100, borderRadius: 4, marginBottom: 8 }} />
                <ShimmerView style={{ height: 20, width: '70%', borderRadius: 4, marginBottom: 12 }} />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <ShimmerView style={{ height: 24, width: 70, borderRadius: 8 }} />
                  <ShimmerView style={{ height: 24, width: 70, borderRadius: 8 }} />
                  <ShimmerView style={{ height: 24, width: 70, borderRadius: 8 }} />
                </View>
              </View>
            </View>
          </View>

          {/* Description Skeleton */}
          <View style={styles.section}>
            <ShimmerView style={{ height: 18, width: 100, borderRadius: 4, marginBottom: 12 }} />
            <ShimmerView style={{ height: 14, width: '100%', borderRadius: 4, marginBottom: 8 }} />
            <ShimmerView style={{ height: 14, width: '95%', borderRadius: 4, marginBottom: 8 }} />
            <ShimmerView style={{ height: 14, width: '90%', borderRadius: 4 }} />
          </View>

          {/* Specifications Skeleton */}
          <View style={styles.section}>
            <ShimmerView style={{ height: 18, width: 120, borderRadius: 4, marginBottom: 12 }} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {[1, 2, 3, 4].map((i) => (
                <ShimmerView key={i} style={styles.specItem} />
              ))}
            </View>
          </View>

          {/* Features Skeleton */}
          <View style={styles.section}>
            <ShimmerView style={{ height: 18, width: 100, borderRadius: 4, marginBottom: 12 }} />
            {[1, 2, 3, 4].map((i) => (
              <View key={i} style={{ flexDirection: 'row', marginBottom: 10 }}>
                <ShimmerView style={{ width: 6, height: 6, borderRadius: 3, marginTop: 7, marginRight: 10 }} />
                <ShimmerView style={{ height: 14, width: '80%', borderRadius: 4 }} />
              </View>
            ))}
          </View>
        </View>
      </>
    );

    if (showHeader) {
      return (
        <View style={styles.container}>
          <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
          <View style={[styles.headerGradient, { backgroundColor: '#166534' }]}>
            <View style={styles.navBar}>
              <ShimmerView style={styles.navButtonCircle} />
            </View>
          </View>
          {skeletonBody}
        </View>
      );
    }
    return <View style={{ flex: 1 }}>{skeletonBody}</View>;
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Header title="Product Details" />
        <SkeletonLoader showHeader={false} />
      </View>
    );
  }

  if (error || !product) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center", padding: 20 }]}>
        <Text style={{ marginBottom: 12 }}>{error || "Product not found"}</Text>
        <TouchableOpacity onPress={fetchAll} style={{ padding: 10 }}>
          <Text style={{ color: "#166534" }}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- RENDER ---
  // Product stock status UI commented out
  // const stockStatus = product.stockStatus || (product.inStock ? "IN_STOCK" : "OUT_OF_STOCK");
  // const isInStock = stockStatus === "IN_STOCK" || stockStatus === "LOW_STOCK";
  // const isLowStock = stockStatus === "LOW_STOCK";
  // const isOutOfStock = stockStatus === "OUT_OF_STOCK";
  // const stockCount = Number(product.stockCount ?? 0);
  // const stockLabel = isOutOfStock ? "Out of Stock" : isLowStock ? "Low Stock" : "In Stock";
  // const stockColor = isOutOfStock ? "#EF4444" : isLowStock ? "#F59E0B" : "#10B981";
  // const stockBgColor = isOutOfStock ? "#FEE2E2" : isLowStock ? "#FEF3C7" : "#DCFCE7";

  return (
    <View style={styles.container}>
      <Header title={product.name || "Product Details"} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >

        {/* 2. OVERLAPPING HEADER CARD */}
        <View style={styles.headerContainer}>
          {/* Image */}
          {/* Image Carousel */}
          <View style={styles.prodImageContainer}>
            {imageUrls.length > 0 ? (
              <>
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onScroll={({ nativeEvent }) => {
                    const slide = Math.ceil(nativeEvent.contentOffset.x / nativeEvent.layoutMeasurement.width);
                    if (slide !== activeSlide) {
                      setActiveSlide(slide);
                    }
                  }}
                  scrollEventThrottle={16}
                  style={{ width: '100%', height: '100%' }}
                >
                  {imageUrls.map((url, index) => {
                    // Validate URL before using
                    const isValidUrl = url && typeof url === 'string' && (url.startsWith('http') || url.startsWith('file') || url.startsWith('/'));
                    if (!isValidUrl) {
                      console.warn(`[ProductDetails] Invalid image URL at index ${index}:`, url);
                    }
                    return (
                      <View key={index} style={{ width: IMAGE_WIDTH, height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC' }}>
                        {isValidUrl ? (
                      <Image 
                        source={{ uri: url }} 
                        style={{ width: '100%', height: '100%', resizeMode: 'contain' }}
                      />
                        ) : (
                          <View style={styles.prodImagePlaceholder}>
                            <View style={styles.prodImagePlaceholderBg}>
                              <Package size={36} color="#CBD5E1" strokeWidth={1.5} />
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </ScrollView>

                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.05)']}
                  style={styles.prodImageOverlay}
                  pointerEvents="none"
                />

                {/* Pagination Dots */}
                {imageUrls.length > 1 && (
                  <View style={styles.paginationContainer}>
                    {imageUrls.map((_, index) => (
                      <View
                        key={index}
                        style={[
                          styles.paginationDot,
                          activeSlide === index && styles.paginationDotActive
                        ]}
                      />
                    ))}
                  </View>
                )}
              </>
            ) : (
              <View style={styles.prodImagePlaceholder}>
                <View style={styles.prodImagePlaceholderBg}>
                  <Package size={36} color="#CBD5E1" strokeWidth={1.5} />
                </View>
              </View>
            )}

            {/* Product stock status hidden
            {isInStock && !isOutOfStock && (
              <View style={[styles.stockBadgeAbsolute, isLowStock && styles.stockBadgeAbsoluteLow, { backgroundColor: stockBgColor }]}>
                <View style={[isLowStock ? styles.stockDotYellow : styles.stockDotGreen, { backgroundColor: stockColor }]} />
                <Text style={[styles.stockBadgeTextAbsolute, isLowStock && styles.stockBadgeTextAbsoluteLow, { color: stockColor }]}>
                  {stockLabel}
                </Text>
              </View>
            )}
            */}
          </View>

          {/* Title & Category */}
          <View style={styles.headerTopRow}>
            <View style={styles.categoryTag}>
              <Package size={10} color="#166534" />
              <Text style={styles.categoryTagText}>{product.category || "General"}</Text>
            </View>
            {/* Rating removed as per request */}
          </View>

          <Text style={styles.title}>{product.name}</Text>
          {product.productPrice != null && Number(product.productPrice) > 0 ? (
            <View style={styles.priceContainer}>
              <Text style={styles.priceText}>${Number(product.productPrice).toFixed(2)}</Text>
            </View>
          ) : null}

          {/* Stock Status — hidden
          <View style={styles.stockRow}>
            <View style={[styles.stockTag, isOutOfStock && styles.stockTagOut, isLowStock && styles.stockTagLow, { backgroundColor: stockBgColor }]}>
              <View style={[isOutOfStock ? styles.stockDotRed : isLowStock ? styles.stockDotYellow : styles.stockDotGreen, { backgroundColor: stockColor }]} />
              <Text style={[styles.stockTagText, isOutOfStock && styles.stockTagOutText, isLowStock && styles.stockTagLowText, { color: stockColor }]}>
                {stockLabel}
              </Text>
            </View>
          </View>
          */}
        </View>

        {/* 3. MAIN CONTENT BODY */}
        <View style={styles.mainContent}>

          {/* Description - COMMENTED OUT */}
          {/* <View style={styles.section}>
            <View style={styles.sectionHeaderContainer}>
              <View style={styles.sectionIconContainer}>
                <Feather name="file-text" size={16} color="#166534" />
              </View>
              <Text style={styles.sectionHeader}>Description</Text>
            </View>
            <View style={styles.descriptionCard}>
              <Text style={styles.descriptionText}>{product.description}</Text>
            </View>
          </View> */}

          {/* Specifications - COMMENTED OUT */}
          {/* <View style={styles.section}>
            <View style={styles.sectionHeaderContainer}>
              <View style={styles.sectionIconContainer}>
                <Feather name="settings" size={16} color="#166534" />
              </View>
              <Text style={styles.sectionHeader}>Specifications</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.specsScroll}>
              {product.specifications.map((spec: any, index: number) => (
                <View key={index} style={styles.specItem}>
                  <View style={styles.specIconContainer}>
                    <Ionicons name={spec.icon} size={20} color="#166534" />
                  </View>
                  <Text style={styles.specLabel}>{spec.label}</Text>
                  <Text style={styles.specValue}>{spec.value}</Text>
                </View>
              ))}
            </ScrollView>
          </View> */}

          {(product.dealPrice != null && Number(product.dealPrice) > 0) || (product.dealDescription && String(product.dealDescription).trim().length > 0) ? (
            <View style={styles.section}>
              <View style={styles.sectionHeaderContainer}>
                <View style={styles.sectionIconContainer}>
                  <Feather name="tag" size={16} color="#166534" />
                </View>
                <Text style={styles.sectionHeader}>Deal Info</Text>
              </View>

              <LinearGradient
                colors={['#ECFDF5', '#DCFCE7', '#BBF7D0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.dealHighlightCard}
              >
                <View style={styles.dealTopRow}>
                  <View style={styles.dealChip}>
                    <Text style={styles.dealChipText}>Limited Deal</Text>
                  </View>
                  <MaterialCommunityIcons name="lightning-bolt" size={18} color="#166534" />
                </View>

                {product.dealPrice != null && Number(product.dealPrice) > 0 ? (
                  <View style={styles.dealPriceBlock}>
                    <Text style={styles.dealPriceLabel}>Now at</Text>
                    <View style={styles.dealPriceRow}>
                      <Text style={styles.dealPriceValue}>${Number(product.dealPrice).toFixed(2)}</Text>
                      {product.productPrice != null && Number(product.productPrice) > 0 ? (
                        <Text style={styles.dealOriginalPrice}>${Number(product.productPrice).toFixed(2)}</Text>
                      ) : null}
                    </View>
                  </View>
                ) : null}

                {product.dealDescription && String(product.dealDescription).trim().length > 0 ? (
                  <Text style={styles.dealDescriptionText}>{String(product.dealDescription).trim()}</Text>
                ) : (
                  <Text style={styles.dealDescriptionText}>Grab this offer while it is still active at this store.</Text>
                )}
              </LinearGradient>
            </View>
          ) : null}

          {/* Product Description */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderContainer}>
              <View style={styles.sectionIconContainer}>
                <Feather name="file-text" size={16} color="#166534" />
              </View>
              <Text style={styles.sectionHeader}>Product Description</Text>
            </View>
            <View style={styles.descriptionCard}>
              <Text style={styles.descriptionText}>
                {product.productDescription || product.description || STATIC_DESCRIPTION_FALLBACK}
              </Text>
            </View>
          </View>

          {/* Key Features - COMMENTED OUT */}
          {/* <View style={styles.section}>
            <View style={styles.sectionHeaderContainer}>
              <View style={styles.sectionIconContainer}>
                <Feather name="check-circle" size={16} color="#166534" />
              </View>
              <Text style={styles.sectionHeader}>Key Features</Text>
            </View>
            <View style={styles.featuresCard}>
              {product.features.map((feature: string, index: number) => (
                <View key={index} style={styles.featureRow}>
                  <View style={styles.featureBulletContainer}>
                    <View style={styles.featureBullet} />
                  </View>
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>
          </View> */}

          <View style={{ height: 60 }} />
        </View>
      </ScrollView>

      {/* Sticky Bottom Actions */}

      {/* Bottom Navigation Bar */}
      <StandaloneBottomBar />
    </View>
  );
};

export default ProductDetailsScreen;