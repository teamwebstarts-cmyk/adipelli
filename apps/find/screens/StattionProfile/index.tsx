import React, { useEffect, useState, useRef } from "react";
import { useRoute, useNavigation } from "@react-navigation/native";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Image,
  Linking,
  TextInput,
  FlatList,
  ActivityIndicator,
  Alert,
  StatusBar,
  Share,
  Platform,
  Animated,
  Easing,
  Dimensions
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";

const { width } = Dimensions.get("window");
import {
  Grid,
  Utensils,
  Smartphone,
  Shirt,
  Home,
  Coffee,
  Package,
  MapPin,
  Star as LucideStar,
  Clock,
  Navigation,
  Share as ShareIcon,
  MessageCircle,
  Store,
  Search as SearchIcon,
  LayoutGrid,
  List
} from "lucide-react-native";
import { styles } from "./styles";
import { storeService, inventoryService, favoriteService, locationService } from "../../services";

// --- HELPERS ---
const formatDuration = (raw: string | undefined | null) => {
  if (!raw || raw === "N/A") return "N/A";
  return raw.replace(/\s*hours?/gi, "h").replace(/\s*mins?/gi, "min").trim();
};

const StationProfile: React.FC = () => {
  const navigation = useNavigation();
  const route: any = useRoute();
  const stationId: string | undefined = route?.params?.stationId;
  const passedLat: number | undefined = route?.params?.userLat;
  const passedLng: number | undefined = route?.params?.userLng;

  // UI / data state
  const [reviewsVisible, setReviewsVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isLiked, setIsLiked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [stationData, setStationData] = useState<any | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);

  const deduplicateItems = (itemList: any[]) => {
    const seenIds = new Set();
    return itemList.filter(item => {
      const id = String(item.id);
      if (seenIds.has(id)) return false;
      seenIds.add(id);
      return true;
    });
  };

  function toNumber(v: any): number { if (v == null) return 0; const n = Number(v); return Number.isFinite(n) ? n : 0; }

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      if (!stationId) {
        Alert.alert("No station selected", "Please select a station.", [
          { text: "OK", onPress: () => navigation.goBack() },
        ]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        let lat: number | undefined = passedLat;
        let lng: number | undefined = passedLng;

        if (lat === undefined || lng === undefined) {
          // 1. Try to get from LocationService (Selected Location)
          const storedLocation = locationService.getCurrentLocation();
          if (storedLocation) {
            console.log("Using stored location for store:", storedLocation);
            lat = storedLocation.lat;
            lng = storedLocation.lng;
          } else {
            // 2. Fallback to native location request
            try {
              const { status } = await Location.getForegroundPermissionsAsync();
              if (status === 'granted') {
                const loc = await Location.getLastKnownPositionAsync({}) || await Location.getCurrentPositionAsync({});
                if (loc) {
                  lat = loc.coords.latitude;
                  lng = loc.coords.longitude;
                }
              }
            } catch (e) { /* ignore */ }
          }
        }

        const resp: any = await storeService.get(stationId, lat, lng);

        if (!mounted) return;

        if (!resp) {
          setError("Station not found");
          return;
        }

        // Normalize info
        const name = resp.name ?? "";
        const address = resp.location?.address ?? "";
        const rating = resp.rating?.avg ?? 0;
        const reviewsCount = resp.rating?.count ?? (Array.isArray(resp.reviews) ? resp.reviews.length : 0);
        const distance = resp.distanceText || resp._distanceText || "N/A";
        const eta = formatDuration(resp.durationText || resp._durationText || "N/A");
        const isOpen = resp.isOpen !== false; // Default true if not specified

        let image = "";
        if (Array.isArray(resp.photos) && resp.photos.length > 0) image = resp.photos[0];
        else image = resp.imageUrl ?? resp.image ?? "";

        let coordinates: { lat: number; lng: number } | null = null;
        const coords = resp.location?.geo?.coordinates;
        if (Array.isArray(coords) && coords.length === 2) {
          coordinates = { lat: Number(coords[1]), lng: Number(coords[0]) };
        } else if (resp.location?.lat != null && resp.location?.lng != null) {
          coordinates = { lat: Number(resp.location.lat), lng: Number(resp.location.lng) };
        }

        setStationData({ name, address, rating, reviewsCount, distance, eta, image, coordinates, isOpen, raw: resp });

        // Items
        let combinedItems: any[] = [];
        try {
          const inv = await inventoryService.getByStore(stationId);
          const invProducts = (inv && inv.products) || inv || [];

          combinedItems = (Array.isArray(invProducts) ? invProducts : []).map((p: any, idx: number) => {
            const productObj = p.productId && typeof p.productId === "object" ? p.productId : null;
            const name = productObj?.name ?? p.name ?? "Unnamed Product";
            const category = productObj?.category ?? p.category ?? "other";
            const quantity = toNumber(p.quantity ?? p.qty ?? p.stock ?? 0);
            const images = Array.isArray(productObj?.images) ? productObj.images : productObj?.images ? [productObj.images] : [];

            const rawStatus = (p.status ?? "").toString().toUpperCase();
            const status = rawStatus.includes("OUT") ? "OUT_OF_STOCK" : rawStatus.includes("LOW") ? "LOW_STOCK" : "IN_STOCK";
            const statusLabel = status === "IN_STOCK" ? "In Stock" : status === "LOW_STOCK" ? "Low Stock" : "Out of Stock";

            const id = String(productObj?._id ?? p.productId ?? `${Date.now()}-${idx}`);

            return {
              id, name, category, image: images[0] ?? "", stock: quantity, status, statusLabel
            };
          });
        } catch (e) { console.log("Inventory fetch error", e); }

        setItems(deduplicateItems(combinedItems));

        // Reviews
        const nReviews = (() => {
          const rawRev = Array.isArray(resp.reviews) ? resp.reviews : resp.ratings ?? [];
          return (rawRev || []).map((r: any, idx: number) => ({
            id: String(r._id ?? `${Date.now()}-${idx}`),
            name: r.name ?? r.user?.name ?? "Anonymous",
            rating: toNumber(r.rating ?? r.stars ?? 5),
            comment: r.comment ?? r.text ?? "",
            date: r.createdAt
          }));
        })();
        setReviews(nReviews);

        // Check Favorite Status
        try {
          const favCheck = await favoriteService.check(stationId);
          setIsLiked(favCheck.isFavorite);
        } catch (e) { console.log('Fav check failed (likely guest)', e); }

      } catch (err: any) {
        console.error("StationProfile load error:", err);
        setError("Failed to load station data");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => { mounted = false; };
  }, [stationId, navigation]);

  const dynamicCategories = [
    { id: "all", name: "All" },
    ...Array.from(new Set(items.map((i) => i.category || "other"))).map(
      (cat) => ({
        id: cat,
        name: String(cat).charAt(0).toUpperCase() + String(cat).slice(1),
      })
    ),
  ];

  const filteredItems = items.filter((item) => {
    const matchesSearch = String(item.name ?? "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getStockColor = (status: string) => {
    if (status === "OUT_OF_STOCK") return "#EF4444";
    if (status === "LOW_STOCK") return "#F59E0B";
    return "#16A34A";
  };

  const openGoogleMaps = () => {
    const coords = stationData?.coordinates;
    const userLoc = locationService.getCurrentLocation(); // Fix 2: Get origin from stored logic

    if (!coords) { Alert.alert("Location not available"); return; }

    // If we have user location, use in-app navigation
    if (userLoc) {
      (navigation as any).navigate('navigation-screen', {
        origin: { lat: userLoc.lat, lng: userLoc.lng },
        destination: { lat: coords.lat, lng: coords.lng, name: stationData?.name }
      });
      return;
    }

    // Fallback if no user location (should rarely happen with fix above): External Map
    const url = `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`;
    Linking.openURL(url);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out ${stationData?.name} on Find App! ${stationData?.address}`,
      });
    } catch (error: any) { console.log(error.message); }
  };

  // --- RENDERERS ---

  const handleLike = async () => {
    try {
      // Optimistic update
      setIsLiked(prev => !prev);
      await favoriteService.toggle(stationId!);
    } catch (error: any) {
      console.log('Toggle favorite failed', error);
      // Revert on failure
      setIsLiked(prev => !prev);
    }
  };

  const renderHeader = () => (
    <>
      {/* 1. PURPLE GRADIENT TOP */}
      <LinearGradient
        colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.navBar}>
          <TouchableOpacity 
            style={styles.navButton} 
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <View style={styles.navButtonCircle}>
              <Ionicons name="arrow-back" size={20} color="#7C3AED" />
            </View>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.navButton} 
            onPress={handleLike}
            activeOpacity={0.7}
          >
            <View style={styles.navButtonCircle}>
              <Ionicons 
                name={isLiked ? "heart" : "heart-outline"} 
                size={20} 
                color={isLiked ? "#EF4444" : "#7C3AED"} 
              />
            </View>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* 2. HEADER CARD */}
      <View style={styles.headerContainer}>
        {/* Name & Address */}
        <View style={styles.headerTopSection}>
          <View style={styles.titleRow}>
            <View style={styles.storeIconContainer}>
              <Store size={20} color="#7C3AED" />
            </View>
            <View style={styles.titleContainer}>
              <Text style={styles.stationTitle}>{stationData?.name}</Text>
              <View style={styles.badgeRow}>
                {stationData?.isOpen ? (
                  <View style={styles.statusBadgeOpen}>
                    <View style={styles.statusDotOpen} />
                    <Text style={styles.statusTextOpen}>Open Now</Text>
                  </View>
                ) : (
                  <View style={styles.statusBadgeClosed}>
                    <View style={styles.statusDotClosed} />
                    <Text style={styles.statusTextClosed}>Closed</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
          <View style={styles.addressRow}>
            <MapPin size={14} color="#64748B" />
            <Text style={styles.stationAddress}>
              {stationData?.address || "Address unavailable"}
            </Text>
          </View>
        </View>

        {/* Metrics Row */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <View style={styles.metricIconContainer}>
              <MapPin size={16} color="#7C3AED" strokeWidth={2.5} />
            </View>
            <View style={styles.metricContent}>
              <Text style={styles.metricValue}>{stationData?.distance || "—"}</Text>
              <Text style={styles.metricLabel}>Distance</Text>
            </View>
          </View>
          <View style={styles.metricCard}>
            <View style={[styles.metricIconContainer, styles.metricIconContainerBlue]}>
              <Clock size={16} color="#06B6D4" strokeWidth={2.5} />
            </View>
            <View style={styles.metricContent}>
              <Text style={styles.metricValue}>{stationData?.eta || "—"}</Text>
              <Text style={styles.metricLabel}>Duration</Text>
            </View>
          </View>
          <View style={styles.metricCard}>
            <View style={[styles.metricIconContainer, styles.metricIconContainerYellow]}>
              <LucideStar size={16} color="#FBBF24" fill="#FBBF24" strokeWidth={2.5} />
            </View>
            <View style={styles.metricContent}>
              <Text style={styles.metricValue}>{stationData?.rating?.toFixed(1) || "New"}</Text>
              <Text style={styles.metricLabel}>Rating</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={styles.actionBtn} 
            onPress={openGoogleMaps}
            activeOpacity={0.7}
          >
            <View style={styles.actionIconContainer}>
              <Navigation size={18} color="#7C3AED" strokeWidth={2.5} />
            </View>
            <Text style={styles.actionBtnText}>Get Directions</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionBtnSecondary} 
            onPress={handleShare}
            activeOpacity={0.7}
          >
            <View style={styles.actionIconContainerSecondary}>
              <ShareIcon size={18} color="#64748B" strokeWidth={2.5} />
            </View>
            <Text style={styles.actionBtnTextSecondary}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 3. SEARCH & FILTERS */}
      <View style={styles.searchContainer}>
        <View style={styles.searchHeaderRow}>
          <View style={styles.searchBar}>
            <SearchIcon size={20} color="#7C3AED" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Ionicons name="close-circle" size={20} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.viewToggleContainer}>
            <TouchableOpacity
              style={[styles.viewToggleBtn, viewMode === 'grid' && styles.viewToggleBtnActive]}
              onPress={() => setViewMode('grid')}
              activeOpacity={0.7}
            >
              <LayoutGrid size={18} color={viewMode === 'grid' ? '#FFFFFF' : '#7C3AED'} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.viewToggleBtn, viewMode === 'list' && styles.viewToggleBtnActive]}
              onPress={() => setViewMode('list')}
              activeOpacity={0.7}
            >
              <List size={18} color={viewMode === 'list' ? '#FFFFFF' : '#7C3AED'} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.tabScroll}
        >
          {dynamicCategories?.map((cat, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.tabItem, selectedCategory === cat.id && styles.tabItemSelected]}
              onPress={() => setSelectedCategory(cat.id)}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, selectedCategory === cat.id && styles.tabTextSelected]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleContainer}>
          <View style={styles.sectionIconContainer}>
            <Package size={20} color="#7C3AED" />
          </View>
          <Text style={styles.sectionTitle}>Products</Text>
        </View>
        <View style={styles.productCountBadge}>
          <Text style={styles.productCountText}>{filteredItems.length}</Text>
        </View>
      </View>
    </>
  );

  const renderProduct = ({ item }: { item: any }) => {
    const statusColor = getStockColor(item.status);
    const statusBgColor = item.status === "OUT_OF_STOCK" ? "#FEE2E2" : item.status === "LOW_STOCK" ? "#FEF3C7" : "#DCFCE7";
    
    return (
      <TouchableOpacity
        style={styles.productCard}
        onPress={() => (navigation as any).navigate("product-details", { productId: item.id, stationId })}
        activeOpacity={0.8}
      >
        <View style={styles.prodImageContainer}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.prodImage} />
          ) : (
            <View style={styles.prodImagePlaceholder}>
              <View style={styles.prodImagePlaceholderBg}>
                <Package size={36} color="#CBD5E1" strokeWidth={1.5} />
              </View>
            </View>
          )}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.1)']}
            style={styles.prodImageOverlay}
          />
          <View style={[styles.stockBadgeAbsolute, { backgroundColor: statusBgColor }]}>
            <View style={[styles.stockDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.stockLabelAbsolute, { color: statusColor }]}>{item.statusLabel}</Text>
          </View>
        </View>
        <View style={styles.prodContent}>
          <Text style={styles.prodTitle} numberOfLines={2}>{item.name}</Text>
          {item.stock > 0 && (
            <View style={styles.stockInfo}>
              <Text style={styles.stockQuantity}>{item.stock} available</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderProductList = ({ item }: { item: any }) => {
    const statusColor = getStockColor(item.status);
    const statusBgColor = item.status === "OUT_OF_STOCK" ? "#FEE2E2" : item.status === "LOW_STOCK" ? "#FEF3C7" : "#DCFCE7";
    
    return (
      <TouchableOpacity
        style={styles.productListCard}
        onPress={() => (navigation as any).navigate("product-details", { productId: item.id, stationId })}
        activeOpacity={0.8}
      >
        <View style={styles.prodListImageContainer}>
          {item.image ? (
            <>
              <Image source={{ uri: item.image }} style={styles.prodListImage} />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.1)']}
                style={styles.prodListImageOverlay}
              />
            </>
          ) : (
            <View style={styles.prodListImagePlaceholder}>
              <View style={styles.prodListImagePlaceholderBg}>
                <Package size={28} color="#CBD5E1" strokeWidth={1.5} />
              </View>
            </View>
          )}
        </View>
        <View style={styles.prodListContent}>
          <Text style={styles.prodListTitle} numberOfLines={2}>{item.name}</Text>
          <View style={styles.prodListMeta}>
            <View style={[styles.stockBadgeInline, { backgroundColor: statusBgColor }]}>
              <View style={[styles.stockDot, { backgroundColor: statusColor }]} />
              <Text style={[styles.stockLabelInline, { color: statusColor }]}>{item.statusLabel}</Text>
            </View>
            {item.stock > 0 && (
              <Text style={styles.stockQuantityInline}>{item.stock} available</Text>
            )}
          </View>
        </View>
        <View style={styles.prodListArrow}>
          <View style={styles.arrowContainer}>
            <Ionicons name="chevron-forward" size={20} color="#7C3AED" />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Skeleton Loader Component
  const SkeletonLoader = () => {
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

    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        
        {/* Header Skeleton */}
        <LinearGradient
          colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.navBar}>
            <ShimmerView style={styles.navButtonCircle} />
            <ShimmerView style={styles.navButtonCircle} />
          </View>
        </LinearGradient>

        {/* Header Card Skeleton */}
        <View style={styles.headerContainer}>
          <View style={styles.headerTopSection}>
            <View style={styles.titleRow}>
              <ShimmerView style={styles.storeIconContainer} />
              <View style={{ flex: 1 }}>
                <ShimmerView style={{ height: 24, width: '70%', borderRadius: 6, marginBottom: 8 }} />
                <ShimmerView style={{ height: 16, width: '50%', borderRadius: 6, marginBottom: 12 }} />
                <ShimmerView style={{ height: 20, width: 80, borderRadius: 10 }} />
              </View>
            </View>
            <ShimmerView style={{ height: 14, width: '90%', borderRadius: 4, marginTop: 8 }} />
          </View>

          {/* Metrics Skeleton */}
          <View style={styles.metricsRow}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={styles.metricCard}>
                <ShimmerView style={styles.metricIconContainer} />
                <View style={{ marginTop: 8 }}>
                  <ShimmerView style={{ height: 16, width: 50, borderRadius: 4, marginBottom: 4 }} />
                  <ShimmerView style={{ height: 11, width: 60, borderRadius: 4 }} />
                </View>
              </View>
            ))}
          </View>

          {/* Actions Skeleton */}
          <View style={styles.actionRow}>
            <ShimmerView style={{ flex: 1, height: 48, borderRadius: 14 }} />
            <ShimmerView style={{ flex: 1, height: 48, borderRadius: 14 }} />
          </View>
        </View>

        {/* Search Section Skeleton */}
        <View style={styles.searchContainer}>
          <View style={styles.searchHeaderRow}>
            <ShimmerView style={{ flex: 1, height: 56, borderRadius: 16 }} />
            <ShimmerView style={{ width: 100, height: 56, borderRadius: 16 }} />
          </View>
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            {[1, 2, 3, 4].map((i) => (
              <ShimmerView key={i} style={{ height: 36, width: 80, borderRadius: 20, marginRight: 10 }} />
            ))}
          </View>
        </View>

        {/* Products Section Skeleton */}
        <View style={styles.sectionHeader}>
          <ShimmerView style={{ height: 22, width: 120, borderRadius: 6 }} />
          <ShimmerView style={{ height: 28, width: 40, borderRadius: 16 }} />
        </View>

        {/* Product Cards Skeleton */}
        <View style={{ paddingHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {[1, 2, 3, 4].map((i) => {
            const CARD_WIDTH = (width - 48 - 12) / 2;
            return (
              <View key={i} style={[styles.productCard, { width: CARD_WIDTH }]}>
                <ShimmerView style={styles.prodImageContainer} />
                <View style={styles.prodContent}>
                  <ShimmerView style={{ height: 16, width: '90%', borderRadius: 4, marginBottom: 8 }} />
                  <ShimmerView style={{ height: 12, width: '60%', borderRadius: 4 }} />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  if (loading) {
    return <SkeletonLoader />;
  }

  if (error) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Store size={48} color="#94A3B8" />
        <Text style={{ fontSize: 18, fontWeight: '600', color: '#1E293B', marginTop: 16 }}>Store Not Found</Text>
        <Text style={{ fontSize: 14, color: '#64748B', marginTop: 8, textAlign: 'center', paddingHorizontal: 40 }}>
          The store you are looking for does not exist or has been removed.
        </Text>
        <TouchableOpacity
          style={{ marginTop: 24, paddingVertical: 12, paddingHorizontal: 24, backgroundColor: '#7C3AED', borderRadius: 8 }}
          onPress={() => navigation.goBack()}
        >
          <Text style={{ color: 'white', fontWeight: '600' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <FlatList
        key={viewMode}
        data={filteredItems}
        renderItem={viewMode === 'grid' ? renderProduct : renderProductList}
        keyExtractor={item => item.id}
        numColumns={viewMode === 'grid' ? 2 : 1}
        columnWrapperStyle={viewMode === 'grid' ? { justifyContent: 'space-between', paddingHorizontal: 20 } : null}
        contentContainerStyle={styles.productsGrid}
        ListHeaderComponent={renderHeader()}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Package size={48} color="#CBD5E1" />
            <Text style={styles.emptyStateText}>No products found</Text>
            <Text style={styles.emptyStateSubtext}>
              {searchQuery ? 'Try a different search term' : 'This store has no products available'}
            </Text>
          </View>
        }
      />

      {/* Reviews Modal */}
      <Modal visible={reviewsVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setReviewsVisible(false)} />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reviews</Text>
              <TouchableOpacity onPress={() => setReviewsVisible(false)}><Ionicons name="close" size={24} color="#1E293B" /></TouchableOpacity>
            </View>
            <FlatList
              data={reviews}
              renderItem={({ item }) => (
                <View style={styles.reviewCard}>
                  <View style={styles.reviewerRow}>
                    <View style={styles.reviewerAvatar}>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#64748B' }}>{item.name.charAt(0)}</Text>
                    </View>
                    <View>
                      <Text style={{ fontWeight: '600', color: '#1E293B' }}>{item.name}</Text>
                      <View style={{ flexDirection: 'row', gap: 2 }}>
                        {[1, 2, 3, 4, 5].map(s => <Ionicons key={s} name={s <= Math.round(item.rating) ? "star" : "star-outline"} size={12} color="#F59E0B" />)}
                      </View>
                    </View>
                  </View>
                  <Text style={styles.reviewText}>{item.comment}</Text>
                </View>
              )}
              keyExtractor={item => item.id}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default StationProfile;
