// ProductDetailsScreen.tsx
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
import { productService, searchService } from "../../services"; // ensure these are exported from your services

type RouteParams = {
  ProductDetails: { id?: string; productId?: string; stationId?: string | number };
};

type Props = {
  route: RouteProp<RouteParams, "ProductDetails">;
};

// STATIC UI CONTENT (matches screenshot)
const STATIC_RATING = 4.8;
const STATIC_REVIEWS = 120;
const STATIC_DESCRIPTION =
  "Premium wireless headphones with active noise cancellation, superior sound quality, and up to 30 hours of battery life. Perfect for music lovers and professionals seeking the ultimate audio experience.";
const STATIC_SPECIFICATIONS = [
  // use MaterialCommunityIcons names here (these are valid)
  { icon: "battery-charging", value: "30 hours", label: "Battery Life" },
  { icon: "weight-kilogram", value: "250g", label: "Weight" },
  { icon: "shield-check", value: "2 years", label: "Warranty" },
  { icon: "wifi", value: "10 meters", label: "Range" },
];
const STATIC_FEATURES = [
  "Active Noise Cancellation",
  "Premium Sound Quality",
  "Long Battery Life",
  "Comfortable Design",
  "Bluetooth 5.0",
  "Fast Charging",
];

const ProductDetailsScreen: React.FC<Props> = ({ route }) => {
  const navigation = useNavigation();
  const routeProductId = route?.params?.productId ?? route?.params?.id;
  const routeStationId = route?.params?.stationId ?? null;

  const [product, setProduct] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Helper to fetch product from primary endpoint
  const fetchProductFromPrimary = async (id: string) => {
    try {
      return await productService.get(id);
    } catch (err) {
      console.warn("[ProductDetails] productService.get failed:", (err as any)?.message ?? err);
      return null;
    }
  };

  // Helper to fetch inventory/availability by product id
  const fetchInventoryByProduct = async (id: string) => {
    try {
      const res = await searchService.getByProductId(id);
      return res;
    } catch (err) {
      console.warn("[ProductDetails] searchService.getByProductId failed:", (err as any)?.message ?? err);
      return null;
    }
  };

  /**
   * Merge store availability row(s) into the product object for UI.
   *
   * Important change: we treat numeric `quantity` and boolean `inStock`
   * as the source of truth for whether the product is available.
   * If quantity > 0 -> inStock true, even if status === "OUT_OF_STOCK".
   *
   * This handles inconsistent backend rows like:
   * { quantity: 75, inStock: true, status: "OUT_OF_STOCK" }
   */
  const mergeStoreDetailsIntoProduct = (prod: any, availability: any[], stationId?: any) => {
    if (!Array.isArray(availability) || availability.length === 0) return prod;

    // Prefer row matching stationId (if provided)
    let chosen = stationId ? availability.find((a) => String(a.stationId) === String(stationId)) ?? null : null;

    // Otherwise pick a reasonable row (prefer in-stock / quantity > 0)
    if (!chosen) {
      chosen =
        availability.find((a) => {
          const qty = Number(a.quantity ?? 0);
          const inStockFlag = !!a.inStock;
          return inStockFlag || qty > 0;
        }) ??
        availability.reduce((best: any, a: any) => {
          if (!best) return a;
          // prefer higher quantity or rating
          const bestQty = Number(best.quantity ?? 0);
          const aQty = Number(a.quantity ?? 0);
          if (aQty > bestQty) return a;
          const bestRating = Number(best.rating ?? 0);
          const aRating = Number(a.rating ?? 0);
          if (aRating > bestRating) return a;
          return best;
        }, null);
    }

    if (!chosen) chosen = availability[0];

    // Normalize numeric quantity
    const quantity = Number(chosen.quantity ?? 0);

    // Normalize rawStatus
    const rawStatusStr = String(chosen.status ?? chosen.status?.toString?.() ?? "").toUpperCase();

    // Normalize statusFromString (common variations)
    const statusFromString =
      rawStatusStr.includes("OUT_OF_STOCK") || rawStatusStr.includes("OUT") || rawStatusStr.includes("UNAVAILABLE")
        ? "OUT_OF_STOCK"
        : rawStatusStr.includes("LOW_STOCK") || rawStatusStr.includes("LOW")
        ? "LOW_STOCK"
        : rawStatusStr.includes("IN_STOCK") ||
          rawStatusStr.includes("INSTOCK") ||
          rawStatusStr.includes("AVAILABLE") ||
          rawStatusStr.includes("OK")
        ? "IN_STOCK"
        : null;

    // Decide inStock: prefer explicit inStock flag, then numeric quantity, then status string.
    // If quantity > 0 we force inStock = true even if status says OUT_OF_STOCK (handles backend bug).
    let inStock: boolean;
    if (typeof chosen.inStock === "boolean") {
      inStock = chosen.inStock;
    } else if (Number.isFinite(quantity) && quantity > 0) {
      inStock = true;
    } else if (statusFromString === "IN_STOCK") {
      inStock = true;
    } else {
      inStock = false;
    }

    // Construct a normalized status for display/debugging:
    const normalizedStatus = inStock ? (quantity > 0 && quantity < (chosen.thresholdLow ?? 5) ? "LOW_STOCK" : "IN_STOCK") : "OUT_OF_STOCK";

    // If we detected a mismatch (status says OUT_OF_STOCK but quantity > 0), log a warning for backend debugging
    if (statusFromString === "OUT_OF_STOCK" && quantity > 0) {
      console.warn(
        "[ProductDetails] availability row has conflicting fields (status=OUT_OF_STOCK but quantity>0). Treating as IN_STOCK. Row:",
        chosen
      );
    }

    const merged = {
      ...prod,
      // store-specific UI fields
      storeName: chosen.stationName ?? prod.storeName ?? null,
      inStock,
      stockCount: quantity,
      price: typeof chosen.price !== "undefined" && chosen.price !== null ? chosen.price : prod.price ?? null,
      currency: chosen.currency ?? prod.currency ?? "INR",
      distance: chosen.distance ?? prod.distance ?? null,
      time: chosen.time ?? prod.time ?? null,
      sku: chosen.sku ?? prod.sku ?? prod.skuOrUPC ?? null,
      rating:
        typeof chosen.rating !== "undefined"
          ? Number(chosen.rating)
          : typeof prod.rating !== "undefined"
          ? Number(prod.rating)
          : 0,
      reviews:
        typeof chosen.reviews !== "undefined"
          ? Number(chosen.reviews)
          : typeof prod.reviews !== "undefined"
          ? Number(prod.reviews)
          : 0,
      // keep both raw status and normalizedStatus for debugging and UI
      rawStatus: chosen.status ?? prod.status ?? null,
      status: normalizedStatus,
      inventoryId: chosen.inventoryId ?? prod.inventoryId ?? null,
      lastUpdatedAt: chosen.lastUpdatedAt ?? prod.lastUpdatedAt ?? null,
      openNow: typeof chosen.openNow !== "undefined" ? chosen.openNow : prod.openNow ?? null,
      availability,
    };

    return merged;
  };

  const fetchAll = async () => {
    if (!routeProductId) {
      setError("No product id provided");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    let primary = await fetchProductFromPrimary(routeProductId);
    const inv = await fetchInventoryByProduct(routeProductId);

    if (!primary && inv && inv.product) {
      primary = {
        _id: inv.product._id,
        productId: inv.product.productId,
        name: inv.product.name,
        images: inv.product.images ?? [],
        description: inv.product.description ?? inv.product.desc ?? "",
        category: inv.product.category ?? null,
        price: inv.product.price ?? inv.product.priceOnStore ?? null,
        currency: inv.product.currency ?? "INR",
        skuOrUPC: inv.product.skuOrUPC ?? inv.product.sku ?? null,
        brand: inv.product.brand ?? null,
        specifications: inv.product.specifications ?? [],
        features: inv.product.features ?? [],
      };
    }

    if (!primary) {
      setError("Product not found");
      setProduct(null);
      setLoading(false);
      return;
    }

    let finalProduct = primary;

    if (inv && Array.isArray(inv.availability)) {
      finalProduct = mergeStoreDetailsIntoProduct(primary, inv.availability, routeStationId);
    }

    finalProduct.images = finalProduct.images ?? [];
    finalProduct.description = finalProduct.description ?? "";
    finalProduct.features = finalProduct.features ?? [];
    finalProduct.specifications = finalProduct.specifications ?? [];
    finalProduct.price =
      typeof finalProduct.price === "number" ? finalProduct.price : finalProduct.price ?? null;
    finalProduct.currency = finalProduct.currency ?? "INR";
    finalProduct.sku = finalProduct.sku ?? finalProduct.skuOrUPC ?? null;

    setProduct(finalProduct);
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeProductId, routeStationId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center", padding: 20 }]}>
        <Text style={{ marginBottom: 12 }}>{error}</Text>
        <TouchableOpacity onPress={fetchAll} style={{ padding: 10 }}>
          <Text>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!product) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <Text>Product not found</Text>
      </View>
    );
  }

  // compute safe display values
  const firstImageUrl =
    product.images && product.images.length > 0
      ? (typeof product.images[0] === "string" ? product.images[0] : product.images[0]?.url || null)
      : null;

  // Size and Color fallbacks (static)
  const size = product.size || "Medium";
  const color = product.color || "Matte Black";
  const brand = product.brand || "Unknown";

  // Use static rating / reviews as requested
  const ratingValue = STATIC_RATING;
  const reviewsCount = STATIC_REVIEWS;
  const descriptionText = STATIC_DESCRIPTION;
  const specifications = STATIC_SPECIFICATIONS;
  const features = STATIC_FEATURES;

  // Use normalized inStock/stockCount from merged product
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
                <Text style={styles.storeName}>{product.storeName ?? product.vendorName ?? "TechStore Downtown"}</Text>
                <View style={styles.storeMetrics}>
                  <View style={styles.metricItem}>
                    <Feather name="map-pin" size={12} color="#8B5CF6" />
                    <Text style={styles.metricText}>{product.distance ?? "0.5 mi"}</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricItem}>
                    <Feather name="clock" size={12} color="#8B5CF6" />
                    <Text style={styles.metricText}>{product.time ?? "5 min"}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.statusContainer}>
                <View style={[styles.statusDot, { backgroundColor: isInStock ? "#10B981" : "#EF4444" }]} />
                <Text style={styles.statusText}>{isInStock ? "In Stock" : "Out of Stock"}</Text>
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
                <Text style={styles.badgeText}>{isInStock ? "In Stock" : "Out of Stock"}</Text>
              </View>

              {product.discountPercent ? (
                <View style={styles.discountBadge}>
                  <Text style={styles.discountText}>{product.discountPercent}% OFF</Text>
                </View>
              ) : null}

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
              <Text style={styles.categoryText}>{product.category || "—"}</Text>
            </View>
            {/* SKU removed per request */}
          </View>

          <View style={styles.titleSection}>
            <Text style={styles.productTitle}>{product.name}</Text>
            <Text style={styles.brandText}>by {brand}</Text>
          </View>

          {/* STATIC Rating / Reviews */}
          <View style={styles.ratingContainer}>
            <View style={styles.ratingBox}>
              <Ionicons name="star" size={16} color="#F59E0B" />
              <Text style={styles.ratingValue}>{ratingValue.toFixed(1)}</Text>
            </View>
            <Text style={styles.ratingReviews}>({reviewsCount} reviews)</Text>
            <View style={styles.stockBadge}>
              <Feather name="package" size={12} color="#059669" />
              <Text style={styles.stockText}>{stockCount} units</Text>
            </View>
          </View>

          {/* Size & Color with static fallbacks */}
          <View style={styles.infoRow}>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Size</Text>
              <Text style={styles.infoValue}>{size}</Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Color</Text>
              <Text style={styles.infoValue}>{color}</Text>
            </View>
          </View>

          {/* ABOUT PRODUCT - STATIC */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About Product</Text>
            <View style={styles.descriptionBox}>
              <Text style={styles.description}>{descriptionText}</Text>
            </View>
          </View>

          {/* SPECIFICATIONS - STATIC GRID (2x2) */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Specifications</Text>
            <View style={styles.specsGrid}>
              {specifications.map((spec: any, index: number) => (
                <View key={index} style={styles.specCard}>
                  <View style={styles.specIconBox}>
                    {/* Use MaterialCommunityIcons for these spec icons */}
                    <MaterialCommunityIcons name={spec.icon as any} size={24} color="#8B5CF6" />
                  </View>
                  <Text style={styles.specValue}>{spec.value}</Text>
                  <Text style={styles.specLabel}>{spec.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* KEY FEATURES - STATIC */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Key Features</Text>
            <View style={styles.featuresContainer}>
              {features.map((feature: string, index: number) => (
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
