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
  Platform
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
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
      {/* 1. PURPLE GRADIENT TOP (Status 7.1) */}
      <LinearGradient
        colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.navBar}>
          <TouchableOpacity style={styles.navButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.navButton} onPress={handleLike}>
            <Ionicons name={isLiked ? "heart" : "heart-outline"} size={24} color={isLiked ? "#EF4444" : "#FFFFFF"} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* 2. REFERENCE CARD HEADER (Status 7.1) */}
      <View style={styles.headerContainer}>
        {/* Name & Address */}
        <View style={styles.headerTopSection}>
          <Text style={styles.stationTitle}>{stationData?.name}</Text>
          <Text style={styles.stationAddress}>
            {stationData?.address || "Address unavailable"}
          </Text>
          {/* Open/Closed Badge */}
          <View style={{ flexDirection: 'row' }}>
            {stationData?.isOpen ? (
              <View style={[styles.statusBadgeOpen, { borderRadius: 100 }]}>
                <Text style={styles.statusTextOpen}>Open Now</Text>
              </View>
            ) : (
              <View style={[styles.statusBadgeClosed, { borderRadius: 100 }]}>
                <Text style={styles.statusTextClosed}>Closed</Text>
              </View>
            )}
          </View>
        </View>

        {/* Metrics Row */}
        <View style={styles.metricsRow}>
          <View style={styles.metricItem}>
            <MapPin size={14} color="#7C3AED" strokeWidth={2.5} />
            <Text style={styles.metricText}>{stationData?.distance || "—"}</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <Clock size={14} color="#06B6D4" strokeWidth={2.5} />
            <Text style={styles.metricText}>{stationData?.eta || "—"}</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricItem}>
            <LucideStar size={14} color="#FBBF24" fill="#FBBF24" strokeWidth={2.5} />
            <Text style={styles.metricText}>{stationData?.rating?.toFixed(1) || "New"}</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={openGoogleMaps}>
            <Navigation size={18} color="#7C3AED" strokeWidth={2.5} />
            <Text style={styles.actionBtnText}>Directions</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 3. SEARCH & FILTERS */}
      <View style={styles.searchContainer}>
        <View style={styles.searchHeaderRow}>
          <View style={styles.searchBar}>
            <SearchIcon size={20} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <TouchableOpacity
            style={[styles.viewToggleBtn, viewMode === 'grid' && styles.viewToggleBtnActive]}
            onPress={() => setViewMode('grid')}
          >
            <LayoutGrid size={20} color={viewMode === 'grid' ? '#7C3AED' : '#94A3B8'} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.viewToggleBtn, viewMode === 'list' && styles.viewToggleBtnActive]}
            onPress={() => setViewMode('list')}
          >
            <List size={20} color={viewMode === 'list' ? '#7C3AED' : '#94A3B8'} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>

        {dynamicCategories?.map((cat, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.tabItem, selectedCategory === cat.id && styles.tabItemSelected]}
            onPress={() => setSelectedCategory(cat.id)}
          >
            <Text style={[styles.tabText, selectedCategory === cat.id && styles.tabTextSelected]}>
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.sectionTitle}>Products ({filteredItems.length})</Text>
    </>
  );

  const renderProduct = ({ item }: { item: any }) => {
    const statusColor = getStockColor(item.status);
    return (
      <TouchableOpacity
        style={styles.productCard}
        onPress={() => (navigation as any).navigate("product-details", { productId: item.id, stationId })}
      >
        <View style={styles.prodImageContainer}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.prodImage} />
          ) : (
            <Package size={32} color="#CBD5E1" />
          )}
        </View>
        <Text style={styles.prodTitle} numberOfLines={2}>{item.name}</Text>
        <View style={styles.prodMeta}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={[styles.stockDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.stockLabel, { color: statusColor }]}>{item.statusLabel}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderProductList = ({ item }: { item: any }) => {
    const statusColor = getStockColor(item.status);
    return (
      <TouchableOpacity
        style={styles.productListCard}
        onPress={() => (navigation as any).navigate("product-details", { productId: item.id, stationId })}
      >
        <View style={styles.prodListImageContainer}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.prodImage} />
          ) : (
            <Package size={24} color="#CBD5E1" />
          )}
        </View>
        <View style={styles.prodListContent}>
          <Text style={styles.prodListTitle} numberOfLines={2}>{item.name}</Text>
          <View style={styles.prodMeta}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[styles.stockDot, { backgroundColor: statusColor }]} />
              <Text style={[styles.stockLabel, { color: statusColor }]}>{item.statusLabel}</Text>
            </View>
          </View>
        </View>
        <View style={{ marginLeft: 8 }}>
          <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (<View style={styles.loadingContainer}><ActivityIndicator size="large" color="#7C3AED" /></View>);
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
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <Text style={{ color: '#94A3B8' }}>No products found.</Text>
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
