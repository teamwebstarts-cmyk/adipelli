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
import { styles } from "./styles";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { productService, searchService } from "../../services";
import { resolveImageUrl } from "../../services/utils";

const { width } = Dimensions.get("window");

type RouteParams = {
  ProductDetails: { id?: string; productId?: string; stationId?: string | number };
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
          // Filter out null, undefined, and empty strings
          return typeof url === 'string' && url.length > 0;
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

  const mergeStoreDetailsIntoProduct = (prod: any, availability: any[], stationId?: any) => {
    if (!Array.isArray(availability) || availability.length === 0) return prod;

    // Prefer selected station, otherwise nearest
    let chosen = stationId ? availability.find((a) => String(a.stationId) === String(stationId)) ?? null : null;
    if (!chosen) chosen = availability[0];

    const quantity = Number(chosen.quantity ?? 0);
    
    // Use the status directly from the API data (same as what's shown in list views)
    // Normalize the status to match what's displayed elsewhere
    let status = chosen.status || "";
    if (typeof status === "string") {
      status = status.toUpperCase().trim();
      if (status.includes("OUT")) status = "OUT_OF_STOCK";
      else if (status.includes("LOW")) status = "LOW_STOCK";
      else if (status.includes("IN") || quantity > 0) status = "IN_STOCK";
      else status = "OUT_OF_STOCK";
    } else {
      // Fallback: derive from quantity
      status = quantity === 0 ? "OUT_OF_STOCK" : quantity <= 5 ? "LOW_STOCK" : "IN_STOCK";
    }

    return {
      ...prod,
      stationId: chosen.stationId,
      storeName: chosen.stationName ?? prod.storeName ?? null,
      inStock: status === "IN_STOCK" || status === "LOW_STOCK",
      stockCount: quantity,
      stockStatus: status, // Use the same status as shown in list views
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

    // 2. Merge Inventory Data
    if (inv && Array.isArray(inv.availability)) {
      finalProduct = mergeStoreDetailsIntoProduct(finalProduct, inv.availability, routeStationId);
    } else {
      // No stores found fallback (Now this works because finalProduct is 'any')
      finalProduct = { ...finalProduct, inStock: false, stockCount: 0, storeName: "No Nearby Stores" };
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
          <LinearGradient
            colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerGradient}
          >
            <View style={styles.navBar}>
              <ShimmerView style={styles.navButtonCircle} />
            </View>
          </LinearGradient>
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
          <Text style={{ color: "#8B5CF6" }}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- RENDER ---
  // Use the status directly from the product data (same as what's shown in list views)
  const stockStatus = product.stockStatus || (product.inStock ? "IN_STOCK" : "OUT_OF_STOCK");
  const isInStock = stockStatus === "IN_STOCK" || stockStatus === "LOW_STOCK";
  const isLowStock = stockStatus === "LOW_STOCK";
  const isOutOfStock = stockStatus === "OUT_OF_STOCK";
  const stockCount = Number(product.stockCount ?? 0);
  
  // Status label and colors (matching what's shown in list views)
  const stockLabel = isOutOfStock ? "Out of Stock" : isLowStock ? "Low Stock" : "In Stock";
  const stockColor = isOutOfStock ? "#EF4444" : isLowStock ? "#F59E0B" : "#10B981";
  const stockBgColor = isOutOfStock ? "#FEE2E2" : isLowStock ? "#FEF3C7" : "#DCFCE7";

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

            {isInStock && !isOutOfStock && (
              <View style={[styles.stockBadgeAbsolute, isLowStock && styles.stockBadgeAbsoluteLow, { backgroundColor: stockBgColor }]}>
                <View style={[isLowStock ? styles.stockDotYellow : styles.stockDotGreen, { backgroundColor: stockColor }]} />
                <Text style={[styles.stockBadgeTextAbsolute, isLowStock && styles.stockBadgeTextAbsoluteLow, { color: stockColor }]}>
                  {stockLabel}
                </Text>
              </View>
            )}
          </View>

          {/* Title & Category */}
          <View style={styles.headerTopRow}>
            <View style={styles.categoryTag}>
              <Package size={10} color="#7C3AED" />
              <Text style={styles.categoryTagText}>{product.category || "General"}</Text>
            </View>
            {/* Rating removed as per request */}
          </View>

          <Text style={styles.title}>{product.name}</Text>

          {/* Stock Status & Price */}
          <View style={styles.stockRow}>
            <View style={[styles.stockTag, isOutOfStock && styles.stockTagOut, isLowStock && styles.stockTagLow, { backgroundColor: stockBgColor }]}>
              <View style={[isOutOfStock ? styles.stockDotRed : isLowStock ? styles.stockDotYellow : styles.stockDotGreen, { backgroundColor: stockColor }]} />
              <Text style={[styles.stockTagText, isOutOfStock && styles.stockTagOutText, isLowStock && styles.stockTagLowText, { color: stockColor }]}>
                {stockLabel}
              </Text>
              {stockCount > 0 && !isOutOfStock && (
                <Text style={[isLowStock ? styles.stockCountLow : styles.stockCount, { color: stockColor }]}>
                  ({stockCount} available)
                </Text>
              )}
            </View>
            {product.price && (
              <View style={styles.priceContainer}>
                <Text style={styles.priceText}>{product.currency || 'USD'} {product.price}</Text>
              </View>
            )}
          </View>
        </View>

        {/* 3. MAIN CONTENT BODY */}
        <View style={styles.mainContent}>

          {/* Store Info (Simplified) */}
          {product.storeName && (
            <View style={styles.section}>
              <View style={styles.storeInfoSimple}>
                <Store size={18} color="#7C3AED" />
                <Text style={styles.storeInfoText}>
                  Available at <Text style={styles.storeNameBold}>{product.storeName}</Text>
                </Text>
              </View>
            </View>
          )}

          {/* Description - COMMENTED OUT */}
          {/* <View style={styles.section}>
            <View style={styles.sectionHeaderContainer}>
              <View style={styles.sectionIconContainer}>
                <Feather name="file-text" size={16} color="#7C3AED" />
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
                <Feather name="settings" size={16} color="#7C3AED" />
              </View>
              <Text style={styles.sectionHeader}>Specifications</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.specsScroll}>
              {product.specifications.map((spec: any, index: number) => (
                <View key={index} style={styles.specItem}>
                  <View style={styles.specIconContainer}>
                    <Ionicons name={spec.icon} size={20} color="#7C3AED" />
                  </View>
                  <Text style={styles.specLabel}>{spec.label}</Text>
                  <Text style={styles.specValue}>{spec.value}</Text>
                </View>
              ))}
            </ScrollView>
          </View> */}

          {/* Description */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderContainer}>
              <View style={styles.sectionIconContainer}>
                <Feather name="file-text" size={16} color="#7C3AED" />
              </View>
              <Text style={styles.sectionHeader}>Description</Text>
            </View>
            <View style={styles.descriptionCard}>
              <Text style={styles.descriptionText}>{product.description}</Text>
            </View>
          </View>

          {/* Key Features - COMMENTED OUT */}
          {/* <View style={styles.section}>
            <View style={styles.sectionHeaderContainer}>
              <View style={styles.sectionIconContainer}>
                <Feather name="check-circle" size={16} color="#7C3AED" />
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

    </View>
  );
};

export default ProductDetailsScreen;