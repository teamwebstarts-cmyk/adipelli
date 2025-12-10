// ProductDetailsScreen.tsx
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  ActivityIndicator,
  Image,
  RefreshControl,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather, MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { styles } from "./styles";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
// if productService is exported from your client SDK, import it:
import { productService } from "../../services"; // adjust path to where you export productService

type RouteParams = {
  ProductDetails: { id?: string; productId?: string };
};

type Props = {
  route: RouteProp<RouteParams, "ProductDetails">;
};

const { width } = Dimensions.get("window");

const ProductDetailsScreen = ({ route }: Props) => {
  const navigation = useNavigation();
  // route params (expects { id })
  // const route = useRoute<RouteProp<RouteParams, "ProductDetails">>();
  const productId = route?.params?.productId ?? route?.params?.id;

  const [product, setProduct] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProduct = async () => {
    if (!productId) {
      setError("No product id provided");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // Use your client SDK:
      const res = await productService.get(productId);
      // res should be the IProduct object
      setProduct(res);
    } catch (err: any) {
      console.error("Fetch product failed", err);
      setError(err?.message || "Failed to load product");
    } finally {
      setLoading(false);
    }
  };

 useEffect(() => {
  // console.log("ProductDetails route params:", route?.params);
  fetchProduct();
}, [productId]);


  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProduct();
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
        <TouchableOpacity onPress={fetchProduct} style={{ padding: 10 }}>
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

  // Helper: get first image URL if available (backend should return media URL)
  const firstImageUrl =
    product.images && product.images.length > 0
      ? // if your API returns array of media objects -> media.url else treat as string
        (typeof product.images[0] === "string" ? product.images[0] : product.images[0]?.url || null)
      : null;

  // safe field mapping (sku vs skuOrUPC, variants vs sizeOrVariant)
  const sku = product.sku || product.skuOrUPC || "—";
  const size = product.size || product.sizeOrVariant?.[0] || "—";
  const brand = product.brand || "Unknown";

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
        {/* Store card (keep as-is) */}
        <View style={styles.storeCard}>
          <LinearGradient
            colors={["rgba(139, 92, 246, 0.08)", "rgba(167, 139, 250, 0.04)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.storeGradient}
          >
            <View style={styles.storeContent}>
              <View>
                <Text style={styles.storeName}>{product.storeName || "TechStore Downtown"}</Text>
                <View style={styles.storeMetrics}>
                  <View style={styles.metricItem}>
                    <Feather name="map-pin" size={12} color="#8B5CF6" />
                    <Text style={styles.metricText}>0.5 mi away</Text>
                  </View>
                  <View style={styles.metricDivider} />
                  <View style={styles.metricItem}>
                    <Feather name="clock" size={12} color="#8B5CF6" />
                    <Text style={styles.metricText}>5 min drive</Text>
                  </View>
                </View>
              </View>
              <View style={styles.statusContainer}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>{product.inStock ? "Open" : "Closed"}</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Hero / Image */}
        <View style={styles.heroSection}>
          <LinearGradient colors={["#8B5CF6", "#A78BFA", "#C4B5FD"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroGradient}>
            <View style={styles.heroInner}>
              <View style={styles.floatingBadge}>
                <View style={styles.badgeDot} />
                <Text style={styles.badgeText}>{product.inStock ? "In Stock" : "Out of Stock"}</Text>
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
            <Text style={styles.skuText}>SKU: {sku}</Text>
          </View>

          <View style={styles.titleSection}>
            <Text style={styles.productTitle}>{product.name}</Text>
            <Text style={styles.brandText}>by {brand}</Text>
          </View>

          <View style={styles.ratingContainer}>
            <View style={styles.ratingBox}>
              <Ionicons name="star" size={16} color="#F59E0B" />
              <Text style={styles.ratingValue}>{product.rating ?? "0.0"}</Text>
            </View>
            <Text style={styles.ratingReviews}>({product.reviews ?? 0} reviews)</Text>
            <View style={styles.stockBadge}>
              <Feather name="package" size={12} color="#059669" />
              <Text style={styles.stockText}>{product.stockCount ?? 0} units</Text>
            </View>
          </View>

          <LinearGradient colors={["#F9FAFB", "#FFFFFF"]} style={styles.priceCard}>
            <View>
              <Text style={styles.priceLabel}>Price</Text>
              <View style={styles.priceRow}>
                <Text style={styles.priceValue}>
                  {product.currency ?? "INR"} {product.price?.toFixed ? product.price.toFixed(2) : product.price}
                </Text>
                {product.originalPrice ? <Text style={styles.originalPrice}>{product.currency ?? "INR"} {product.originalPrice}</Text> : null}
              </View>
            </View>
            <View style={styles.savingsBox}>
              {product.originalPrice ? (
                <Text style={styles.savingsText}>Save {(product.originalPrice - product.price).toFixed(2)}</Text>
              ) : null}
            </View>
          </LinearGradient>

          <View style={styles.infoRow}>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Size</Text>
              <Text style={styles.infoValue}>{size}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Color</Text>
              <Text style={styles.infoValue}>{product.color || "—"}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About Product</Text>
            <View style={styles.descriptionBox}>
              <Text style={styles.description}>{product.description}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Specifications</Text>
            <View style={styles.specsGrid}>
              {(product.specifications || []).map((spec: any, index: number) => (
                <View key={index} style={styles.specCard}>
                  <View style={styles.specIconBox}>
                    <Ionicons name={spec.icon || "list"} size={24} color="#8B5CF6" />
                  </View>
                  <Text style={styles.specValue}>{spec.value}</Text>
                  <Text style={styles.specLabel}>{spec.label}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Key Features</Text>
            <View style={styles.featuresContainer}>
              {(product.features || []).map((feature: string, index: number) => (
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
