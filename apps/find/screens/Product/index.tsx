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
      stationId: chosen.stationId, // Add stationId for navigation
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
          <Text style={{ color: "#8B5CF6" }}>Try again</Text>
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
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* 1. PURPLE GRADIENT & NAV */}
        <LinearGradient
          colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.navBar}>
            <TouchableOpacity style={styles.navButton} onPress={() => navigation.goBack()}>
              <Feather name="arrow-left" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* 2. OVERLAPPING HEADER CARD */}
        <View style={styles.headerContainer}>
          {/* Image */}
          <View style={styles.prodImageContainer}>
            {firstImageUrl ? (
              <Image source={{ uri: firstImageUrl }} style={styles.prodImage} />
            ) : (
              <MaterialCommunityIcons name="image-off-outline" size={60} color="#CBD5E1" />
            )}
          </View>

          {/* Title & Category */}
          <View style={styles.headerTopRow}>
            <View style={styles.categoryTag}>
              <Text style={styles.categoryTagText}>{product.category || "General"}</Text>
            </View>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={14} color="#F59E0B" />
              <Text style={styles.ratingText}>{product.rating} ({product.reviews})</Text>
            </View>
          </View>

          <Text style={styles.title}>{product.name}</Text>

          {/* Stock Status */}
          <View style={styles.stockRow}>
            {isInStock ? (
              <View style={styles.stockTag}>
                <Feather name="check" size={14} color="#15803D" />
                <Text style={styles.stockTagText}>In Stock</Text>
              </View>
            ) : (
              <View style={[styles.stockTag, styles.stockTagOut]}>
                <Feather name="x" size={14} color="#B91C1C" />
                <Text style={[styles.stockTagText, styles.stockTagOutText]}>Out of Stock</Text>
              </View>
            )}
          </View>
        </View>

        {/* 3. MAIN CONTENT BODY */}
        <View style={styles.mainContent}>

          {/* Store Card (Compact) */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Availability</Text>
            <TouchableOpacity
              style={styles.storeCard}
              onPress={() => {
                if (product.stationId) {
                  (navigation as any).navigate('station-profile', { stationId: product.stationId });
                }
              }}
            >
              <View style={styles.storeIconBox}>
                <MaterialCommunityIcons name="storefront-outline" size={24} color="#7C3AED" />
              </View>
              <View style={styles.storeInfoColumn}>
                <Text style={styles.storeNameLabel}>{product.inStock ? "Available at" : "Unavailable at"}</Text>
                <Text style={styles.storeNameValue}>{product.storeName || "Unknown Store"}</Text>
                <View style={styles.storeMeta}>
                  <View style={styles.storeMetaItem}>
                    <Feather name="box" size={12} color="#64748B" />
                    <Text style={styles.storeMetaText}>{stockCount} units</Text>
                  </View>
                  <View style={styles.storeMetaItem}>
                    <Feather name="map-pin" size={12} color="#64748B" />
                    <Text style={styles.storeMetaText}>{product.distance ?? "?"}</Text>
                  </View>
                  <View style={styles.storeMetaItem}>
                    <Feather name="clock" size={12} color="#64748B" />
                    <Text style={styles.storeMetaText}>{product.time ?? "?"}</Text>
                  </View>
                </View>
              </View>
              <Feather name="chevron-right" size={20} color="#CBD5E1" />
            </TouchableOpacity>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Description</Text>
            <Text style={styles.descriptionText} numberOfLines={10}>{product.description}</Text>
          </View>

          {/* Specifications (Horizontal Scroll) */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Specifications</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.specsScroll}>
              {product.specifications.map((spec: any, index: number) => (
                <View key={index} style={styles.specItem}>
                  <View style={styles.specIcon}>
                    <Ionicons name={spec.icon} size={20} color="#64748B" />
                  </View>
                  <Text style={styles.specLabel}>{spec.label}</Text>
                  <Text style={styles.specValue}>{spec.value}</Text>
                </View>
              ))}
            </ScrollView>
          </View>

          {/* Key Features (List) */}
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>Key Features</Text>
            {product.features.map((feature: string, index: number) => (
              <View key={index} style={styles.featureRow}>
                <View style={styles.featureBullet} />
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>

          <View style={{ height: 60 }} />
        </View>
      </ScrollView>

      {/* Sticky Bottom Actions */}

    </View>
  );
};

export default ProductDetailsScreen;