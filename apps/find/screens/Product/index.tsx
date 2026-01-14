import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Image,
  RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { styles } from "./styles";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { productService, searchService } from "../../services";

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
    const inStock = quantity > 0;
    
    return {
      ...prod,
      storeName: chosen.stationName ?? prod.storeName ?? null,
      inStock,
      stockCount: quantity,
      price: prod.price, // Price from Product Model
      currency: prod.currency ?? "INR",
      distance: chosen.distance ?? null,
      time: chosen.time ?? null,
      // Store rating (if present) overrides static product rating? 
      // Usually product rating and store rating are different. 
      // We will keep them separate or use store rating if you prefer.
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

    // FIX: Add ': any' type here so we can extend it later
    let finalProduct: any = {
        _id: inv.product._id,
        name: inv.product.name,
        images: inv.product.images ?? [],
        category: inv.product.category,
        price: inv.product.price,
        currency: inv.product.currency ?? "INR",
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

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color="#8B5CF6" />
      </View>
    );
  }

  if (error || !product) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center", padding: 20 }]}>
        <Text style={{ marginBottom: 12 }}>{error || "Product not found"}</Text>
        <TouchableOpacity onPress={fetchAll} style={{ padding: 10 }}>
          <Text style={{color: "#8B5CF6"}}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- RENDER ---
  const firstImageUrl = product.images && product.images.length > 0
      ? (typeof product.images[0] === "string" ? product.images[0] : product.images[0]?.url || null)
      : null;

  const isInStock = !!product.inStock;
  const stockCount = Number(product.stockCount ?? 0);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />
      <LinearGradient colors={["#8B5CF6", "#7C3AED"]} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Feather name="arrow-left" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Product Details</Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Store card */}
        <View style={styles.storeCard}>
          <LinearGradient
            colors={["rgba(139, 92, 246, 0.08)", "rgba(167, 139, 250, 0.04)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.storeGradient}
          >
            <View style={styles.storeContent}>
              <View>
                <Text style={styles.storeName}>{product.storeName}</Text>
                <View style={styles.storeMetrics}>
                  <View style={styles.metricItem}>
                    <Feather name="map-pin" size={12} color="#8B5CF6" />
                    <Text style={styles.metricText}>{product.distance ?? "—"}</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricItem}>
                    <Feather name="clock" size={12} color="#8B5CF6" />
                    <Text style={styles.metricText}>{product.time ?? "—"}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.statusContainer}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Open</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Hero / Image */}
        <View style={styles.heroSection}>
          <LinearGradient
            colors={["#8B5CF6", "#A78BFA", "#C4B5FD"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroGradient}
          >
            <View style={styles.heroInner}>
              <View style={styles.floatingBadge}>
                <View style={styles.badgeDot} />
                <Text style={styles.badgeText}>In Stock</Text>
              </View>
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>25% OFF</Text>
              </View>
              {firstImageUrl ? (
                <Image source={{ uri: firstImageUrl }} style={{ width: 180, height: 180, resizeMode: "contain" }} />
              ) : (
                <MaterialCommunityIcons name="headphones" size={140} color="#FFFFFF" />
              )}
            </View>
          </LinearGradient>
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.topMeta}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{(product.category || "General").replace(/_/g, ' ')}</Text>
            </View>
            <Text style={styles.skuText}>SKU: {product.sku || product._id || "N/A"}</Text>
          </View>

          <View style={styles.titleSection}>
            <Text style={styles.productTitle}>{product.name}</Text>
            <Text style={styles.brandText}>by {product.brand}</Text>
          </View>

          {/* Rating / Reviews */}
          <View style={styles.ratingContainer}>
            <View style={styles.ratingBox}>
              <Ionicons name="star" size={16} color="#F59E0B" />
              <Text style={styles.ratingValue}>{product.rating}</Text>
            </View>
            <Text style={styles.ratingReviews}>({product.reviews} reviews)</Text>
            <View style={styles.stockBadge}>
              <Feather name="package" size={12} color="#059669" />
              <Text style={styles.stockText}>{stockCount} units</Text>
            </View>
          </View>

          {/* Price Card */}
          <LinearGradient
            colors={["#F9FAFB", "#FFFFFF"]}
            style={styles.priceCard}
          >
            <View>
              <Text style={styles.priceLabel}>Price</Text>
              <View style={styles.priceRow}>
                <Text style={styles.priceValue}>
                  {product.currency || "₹"}{product.price ?? "N/A"}
                </Text>
                {product.originalPrice && (
                  <Text style={styles.originalPrice}>
                    {product.currency || "₹"}{product.originalPrice}
                  </Text>
                )}
              </View>
            </View>
            {product.originalPrice && product.price && (
              <View style={styles.savingsBox}>
                <Text style={styles.savingsText}>
                  Save {product.currency || "₹"}
                  {(Number(product.originalPrice) - Number(product.price)).toFixed(2)}
                </Text>
              </View>
            )}
          </LinearGradient>

          {/* Size & Color Info */}
          <View style={styles.infoRow}>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Size</Text>
              <Text style={styles.infoValue}>{product.size || "Medium"}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Color</Text>
              <Text style={styles.infoValue}>{product.color || "Matte Black"}</Text>
            </View>
          </View>

          {/* ABOUT PRODUCT (Dynamic Description) */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About Product</Text>
            <View style={styles.descriptionBox}>
              <Text style={styles.description}>{product.description}</Text>
            </View>
          </View>

          {/* SPECIFICATIONS (Static) */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Specifications</Text>
            <View style={styles.specsGrid}>
              {product.specifications.map((spec: any, index: number) => (
                <View key={index} style={styles.specCard}>
                  <View style={styles.specIconBox}>
                    <Ionicons name={spec.icon} size={24} color="#8B5CF6" />
                  </View>
                  <Text style={styles.specValue}>{spec.value}</Text>
                  <Text style={styles.specLabel}>{spec.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* KEY FEATURES (Static) */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Key Features</Text>
            <View style={styles.featuresContainer}>
              {product.features.map((feature: string, index: number) => (
                <View key={index} style={styles.featureItem}>
                  <View style={styles.featureIcon}>
                    <Feather name="check" size={14} color="#FFFFFF" />
                  </View>
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

export default ProductDetailsScreen;