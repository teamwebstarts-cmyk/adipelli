// StationProfile.tsx
import React, { useEffect, useState } from "react";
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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { styles } from "./styles";

// Adjust import paths if your project structure differs:
import {storeService} from "../../services";

const StationProfile: React.FC = () => {
  const navigation = useNavigation();
  const route: any = useRoute();
  const stationId: string | undefined = route?.params?.stationId;

  // UI / data state
  const [mapVisible, setMapVisible] = useState(false);
  const [reviewsVisible, setReviewsVisible] = useState(false);
  const [selectedTab, setSelectedTab] = useState<"available" | "lowStock" | "unavailable">("available");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [stationData, setStationData] = useState<any | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);

  // normalizeStore (maps backend IStore -> UI model)
  const normalizeStore = (resp: any, fallbackId?: string) => {
    if (!resp) return null;
    const id = resp._id ?? fallbackId ?? "";
    const name = resp.name ?? "";
    const category = resp.category ?? "";
    const description = resp.description ?? "";
    const address = resp.location?.address ?? "";
    const zip = resp.location?.zip ?? "";

    let coordinates: { lat: number; lng: number } | null = null;
    const coords = resp.location?.geo?.coordinates;
    if (Array.isArray(coords) && coords.length === 2) {
      const [lng, lat] = coords;
      coordinates = { lat: Number(lat), lng: Number(lng) };
    } else if (resp.location?.lat != null && resp.location?.lng != null) {
      coordinates = { lat: Number(resp.location.lat), lng: Number(resp.location.lng) };
    }

    let image = "";
    if (Array.isArray(resp.photos) && resp.photos.length > 0) {
      const first = resp.photos[0];
      if (typeof first === "string" && first.startsWith("http")) image = first;
      else image = "";
    } else {
      image = resp.imageUrl ?? resp.image ?? "";
    }

    const rating = resp.rating?.avg ?? 0;
    const reviewsCount = resp.rating?.count ?? (Array.isArray(resp.reviews) ? resp.reviews.length : 0);

    const metadata = resp.metadata ?? {};
    let distance = "";
    let eta = "";
    if (metadata) {
      if (typeof metadata.get === "function") {
        distance = metadata.get("distance") ?? "";
        eta = metadata.get("eta") ?? "";
      } else if (typeof metadata === "object") {
        distance = metadata.distance ?? metadata.distanceText ?? "";
        eta = metadata.eta ?? "";
      }
    }
    distance = distance || resp.distanceText || resp.distance || "";
    eta = eta || resp.eta || "";

    const verified = Boolean(resp.verified);
    const status = resp.status ?? "";

    return {
      id,
      name,
      category,
      description,
      address,
      zip,
      coordinates,
      image,
      rating,
      reviewsCount,
      distance,
      eta,
      verified,
      status,
      raw: resp,
    };
  };

  const categorizeItems = (flatItems: any[]) => {
    const available: any[] = [];
    const lowStock: any[] = [];
    const unavailable: any[] = [];

    (flatItems || []).forEach((it) => {
      const stock = Number(it.stock ?? it.qty ?? it.quantity ?? 0);
      if (stock === 0) unavailable.push(it);
      else if (stock < 5) lowStock.push(it);
      else available.push(it);
    });

    return { available, lowStock, unavailable };
  };

  // ../../services/normalizers.ts
// TypeScript normalizers for items & reviews returned by backend.

 type RawItem = Record<string, any>;
 type NormalizedItem = {
  id: string;
  name: string;
  price: string;
  priceValue?: number;
  mrp?: string;
  stock: number;
  category: string;
  sku?: string;
  barcode?: string;
  unit?: string;
  icon?: string;
  image?: string;
  available: boolean;
  raw: RawItem;
};

 type RawReview = Record<string, any>;
 type NormalizedReview = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  date?: string;
  createdAt?: string;
  avatar?: string;
  raw: RawReview;
};

function toNumber(v: any): number {
  if (v == null) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function formatCurrency(val: any, currencySymbol = "₹"): string {
  if (val == null || val === "") return `${currencySymbol}0`;
  if (typeof val === "string") {
    // if it already contains digits / currency, return as-is
    if (/[0-9]/.test(val)) return val;
  }
  const n = Number(val);
  if (Number.isFinite(n)) {
    const rounded = Math.round(n * 100) / 100;
    return `${currencySymbol}${rounded}`;
  }
  return String(val ?? "");
}

function extractImageFromItem(it: any, cdnUrl?: string): string {
  if (!it) return "";
  if (typeof it.image === "string" && it.image) return it.image;
  if (typeof it.imageUrl === "string" && it.imageUrl) return it.imageUrl;
  if (Array.isArray(it.images) && it.images.length > 0) {
    const first = it.images[0];
    if (typeof first === "string") return first;
    if (first && typeof first.url === "string") return first.url;
  }
  const candidateId = it.imageId ?? (Array.isArray(it.imageIds) ? it.imageIds[0] : undefined);
  if (candidateId && cdnUrl) {
    return `${cdnUrl.replace(/\/$/, "")}/files/${candidateId}`;
  }
  return "";
}

/**
 * normalizeItems
 * - resp: full store response or direct items array
 * - opts:
 *    - itemsPath?: string[]  -> keys to try for items
 *    - cdnUrl?: string       -> convert image IDs -> URL
 */
 function normalizeItems(
  resp: any,
  opts?: { itemsPath?: string[]; cdnUrl?: string }
): NormalizedItem[] {
  const itemsPaths = opts?.itemsPath ?? ["items", "products", "catalog", "inventory", "itemsList"];
  let rawItems: any[] = [];

  if (Array.isArray(resp)) rawItems = resp;
  else if (resp && typeof resp === "object") {
    for (const p of itemsPaths) {
      if (Array.isArray(resp[p])) {
        rawItems = resp[p];
        break;
      }
    }
    if (rawItems.length === 0 && Array.isArray(resp.data)) rawItems = resp.data;
  }

  if (!Array.isArray(rawItems)) rawItems = [];

  return rawItems.map((raw: RawItem, idx: number): NormalizedItem => {
    const id = String(raw._id ?? raw.id ?? raw.productId ?? raw.sku ?? `${Date.now()}-${idx}`);
    const name = raw.name ?? raw.title ?? raw.label ?? "Unnamed product";

    const priceRaw = raw.price ?? raw.sellingPrice ?? raw.salePrice ?? raw.cost ?? raw.amount;
    const mrpRaw = raw.mrp ?? raw.listPrice ?? raw.retailPrice;
    const priceValue = toNumber(priceRaw);
    const price = formatCurrency(priceRaw);
    const mrp = mrpRaw != null ? formatCurrency(mrpRaw) : undefined;

    const stock = toNumber(raw.stock ?? raw.qty ?? raw.quantity ?? raw.inventory ?? raw.availableQty ?? raw.count);

    const category = raw.category ?? raw.categoryId ?? raw.group ?? "other";
    const sku = raw.sku ?? raw.code ?? undefined;
    const barcode = raw.barcode ?? raw.upc ?? undefined;
    const unit = raw.unit ?? raw.measure ?? raw.size ?? undefined;
    const icon = raw.icon ?? raw.emoji ?? "📦";
    const image = extractImageFromItem(raw, opts?.cdnUrl);
    const available = stock > 0;

    return {
      id,
      name,
      price,
      priceValue: Number.isFinite(priceValue) ? priceValue : undefined,
      mrp,
      stock,
      category,
      sku,
      barcode,
      unit,
      icon,
      image,
      available,
      raw,
    };
  });
}

/**
 * normalizeReviews
 * - resp: full store response or direct reviews array
 * - opts: reviewsPath?, defaultAvatar?, nameFallback?
 */
 function normalizeReviews(
  resp: any,
  opts?: { reviewsPath?: string[]; defaultAvatar?: string; nameFallback?: string }
): NormalizedReview[] {
  const reviewsPaths = opts?.reviewsPath ?? ["reviews", "feedback", "ratings", "comments"];
  const defaultAvatar = opts?.defaultAvatar ?? "👤";
  const nameFallback = opts?.nameFallback ?? "Anonymous";

  let rawReviews: any[] = [];
  if (Array.isArray(resp)) rawReviews = resp;
  else if (resp && typeof resp === "object") {
    for (const p of reviewsPaths) {
      if (Array.isArray(resp[p])) {
        rawReviews = resp[p];
        break;
      }
    }
    if (rawReviews.length === 0 && Array.isArray(resp.data)) rawReviews = resp.data;
  }

  if (!Array.isArray(rawReviews)) rawReviews = [];

  const fmtDate = (v: any) => {
    if (!v) return undefined;
    try {
      if (typeof v === "string" && /\d{4}-\d{2}-\d{2}/.test(v)) return v;
      const d = new Date(v);
      if (!isNaN(d.getTime())) return d.toISOString();
    } catch {}
    return undefined;
  };

  return rawReviews.map((r: RawReview, idx: number): NormalizedReview => {
    const id = String(r._id ?? r.id ?? r.reviewId ?? `${Date.now()}-${idx}`);

    const name =
      r.name ??
      r.fullName ??
      r.user?.name ??
      r.userName ??
      r.author?.name ??
      r.reviewer ??
      nameFallback;

    const ratingRaw = r.rating ?? r.stars ?? r.score ?? r.ratingValue;
    const rating = Math.max(0, Math.min(5, toNumber(ratingRaw)));

    const comment = (r.comment ?? r.text ?? r.body ?? r.review ?? "").toString();

    const createdAt = r.createdAt ?? r.date ?? r.timestamp ?? r.time;
    const dateIso = fmtDate(createdAt);

    let avatar = "";
    if (typeof r.avatar === "string" && r.avatar) avatar = r.avatar;
    else if (typeof r.avatarUrl === "string" && r.avatarUrl) avatar = r.avatarUrl;
    else if (r.user?.avatar) avatar = r.user.avatar;
    else if (r.author?.avatar) avatar = r.author.avatar;
    else if (r.avatarEmoji) avatar = r.avatarEmoji;
    else {
      const parts = String(name).trim().split(/\s+/);
      if (parts.length >= 2 && parts[0] && parts[1]) avatar = `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      else avatar = defaultAvatar;
    }

    return {
      id,
      name,
      rating,
      comment,
      date: dateIso,
      createdAt: createdAt ? String(createdAt) : undefined,
      avatar,
      raw: r,
    };
  });
}


  useEffect(() => {
    let mounted = true;

    const load = async () => {
      if (!stationId) {
        Alert.alert("No station selected", "Please select a station.", [{ text: "OK", onPress: () => navigation.goBack() }]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const resp = await storeService.get(stationId);
        if (!mounted) return;

        if (!resp) {
          setError("Station not found");
          setStationData(null);
          setItems([]);
          setReviews([]);
          return;
        }

        const normalized = normalizeStore(resp, stationId);
        setStationData({
          name: normalized?.name ?? "",
          address: normalized?.address ?? "",
          rating: normalized?.rating ?? 0,
          reviewsCount: normalized?.reviewsCount ?? 0,
          distance: normalized?.distance ?? "",
          eta: normalized?.eta ?? "",
          image: normalized?.image ?? "",
          coordinates: normalized?.coordinates ?? null,
          raw: normalized?.raw,
        });

        const nItems = normalizeItems(resp, { cdnUrl: "" });
        setItems(nItems);

        const nReviews = normalizeReviews(resp);
        setReviews(nReviews);
      } catch (err) {
        console.error("StationProfile load error:", err);
        setError("Failed to load station data");
        setStationData(null);
        setItems([]);
        setReviews([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [stationId, navigation]);

  const grouped = categorizeItems(items);
  const dynamicCategories = [
    { id: "all", name: "All", icon: "apps" },
    ...Array.from(new Set(items.map((i) => i.category || "other"))).map((cat) => ({
      id: cat,
      name: String(cat).charAt(0).toUpperCase() + String(cat).slice(1),
      icon: "apps",
    })),
  ];

  const filteredItems = (grouped[selectedTab] ?? []).filter((item) => {
    const matchesSearch = String(item.name ?? "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const renderStars = (rating: number) => (
    <View style={styles.starsContainer}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Ionicons key={star} name={star <= Math.round(rating) ? "star" : "star-outline"} size={16} color="#FFB800" />
      ))}
    </View>
  );

  const getStockColor = (stock: number) => {
    if (stock === 0) return "#FF4444";
    if (stock < 5) return "#FFA726";
    return "#4CAF50";
  };

  const getStockStatus = (stock: number) => {
    if (stock === 0) return "Out of Stock";
    if (stock < 5) return `Only ${stock} left`;
    return "In Stock";
  };

  const openGoogleMaps = () => {
    const coords = stationData?.coordinates;
    if (!coords) {
      Alert.alert("Location not available", "Coordinates not present for this station.");
      return;
    }

    const lat = coords.lat ?? coords.latitude ?? (Array.isArray(coords) ? coords[1] : undefined);
    const lng = coords.lng ?? coords.longitude ?? (Array.isArray(coords) ? coords[0] : undefined);

    if (lat == null || lng == null) {
      Alert.alert("Location not available", "Coordinates not present for this station.");
      return;
    }

    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    Linking.openURL(url);
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.itemCard}>
      <View style={styles.itemIconContainer}>
        <Text style={styles.itemIcon}>{item.icon ?? "📦"}</Text>
      </View>
      <View style={styles.itemDetails}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemPrice}>{item.price}</Text>
      </View>
      <View style={[styles.stockBadge, { backgroundColor: getStockColor(item.stock) + "20" }]}>
        <View style={[styles.stockDot, { backgroundColor: getStockColor(item.stock) }]} />
        <Text style={[styles.stockText, { color: getStockColor(item.stock) }]}>{getStockStatus(item.stock)}</Text>
      </View>
    </View>
  );

  const renderReview = ({ item }: { item: any }) => (
    <View style={styles.reviewModalCard}>
      <View style={styles.reviewHeader}>
        <View style={styles.reviewerInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarEmoji}>{item.avatar ?? "👤"}</Text>
          </View>
          <View style={styles.reviewerDetails}>
            <Text style={styles.reviewerName}>{item.name}</Text>
            <Text style={styles.reviewDate}>{item.date}</Text>
          </View>
        </View>
        {renderStars(item.rating)}
      </View>
      <Text style={styles.reviewComment}>{item.comment}</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {error ? (
        <View style={{ padding: 8, backgroundColor: "#FFEAEA" }}>
          <Text style={{ color: "#D32F2F" }}>{error}</Text>
        </View>
      ) : null}

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.headerContainer}>
          {stationData?.image ? <Image source={{ uri: stationData.image }} style={styles.headerImage} /> : <View style={[styles.headerImage, { backgroundColor: "#eee", justifyContent: "center", alignItems: "center" }]}><Ionicons name="location" size={60} color="#8B5CF6" /></View>}
          <LinearGradient colors={["rgba(0,0,0,0.3)", "rgba(0,0,0,0.7)"]} style={styles.headerGradient} />
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color="#fff" /></TouchableOpacity>
              <TouchableOpacity style={styles.headerButton}><Ionicons name="heart" size={24} color="#FF4D67" /></TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Station Info Card */}
        <View style={styles.stationCard}>
          <View style={styles.stationHeader}>
            <View style={styles.stationTitleRow}>
              <Text style={styles.stationName}>{stationData?.name ?? ""}</Text>
              <View style={styles.openBadge}><View style={styles.openDot} /><Text style={styles.openText}>Open</Text></View>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}><Ionicons name="star" size={18} color="#FFB800" /><Text style={styles.statText}>{stationData?.rating ?? 0}</Text><Text style={styles.statSubtext}>({stationData?.reviewsCount ?? 0})</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}><Ionicons name="location" size={18} color="#8B5CF6" /><Text style={styles.statText}>{stationData?.distance ?? ""}</Text><Text style={styles.statSubtext}>away</Text></View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}><Ionicons name="time-outline" size={18} color="#4CAF50" /><Text style={styles.statText}>{stationData?.eta ?? ""}</Text><Text style={styles.statSubtext}>drive</Text></View>
          </View>

          <TouchableOpacity style={styles.addressRow} onPress={() => setMapVisible(true)}><Ionicons name="location-outline" size={20} color="#8B5CF6" /><Text style={styles.addressText}>{stationData?.address ?? ""}</Text><Ionicons name="chevron-forward" size={20} color="#999" /></TouchableOpacity>

          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.directionButton} onPress={openGoogleMaps}><LinearGradient colors={["#8B5CF6", "#7C3AED"]} style={styles.gradientButton}><Ionicons name="navigate" size={20} color="#fff" /><Text style={styles.directionText}>Directions</Text></LinearGradient></TouchableOpacity>
            <TouchableOpacity style={styles.reviewsButton} onPress={() => setReviewsVisible(true)}><View style={styles.reviewsButtonContent}><Ionicons name="star" size={20} color="#8B5CF6" /><Text style={styles.reviewsButtonText}>Reviews</Text></View></TouchableOpacity>
          </View>
        </View>

        {/* Items Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Items Available</Text><Text style={styles.itemCount}>{filteredItems.length} items</Text></View>

          {/* Search Bar */}
          <View style={styles.searchContainer}><Ionicons name="search" size={20} color="#999" /><TextInput style={styles.searchInput} placeholder="Search products..." placeholderTextColor="#999" value={searchQuery} onChangeText={setSearchQuery} />{searchQuery.length > 0 && <TouchableOpacity onPress={() => setSearchQuery("")}><Ionicons name="close-circle" size={20} color="#999" /></TouchableOpacity>}</View>

          {/* Category Filter */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            {dynamicCategories.map((cat) => (
              <TouchableOpacity key={cat.id} style={[styles.categoryChip, selectedCategory === cat.id && styles.categoryChipActive]} onPress={() => setSelectedCategory(cat.id)}>
                <Ionicons name={cat.icon as any} size={16} color={selectedCategory === cat.id ? "#fff" : "#8B5CF6"} />
                <Text style={[styles.categoryText, selectedCategory === cat.id && styles.categoryTextActive]}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Stock Tabs */}
          <View style={styles.tabContainer}>
            {[
              { key: "available", label: "Available", count: (grouped.available ?? []).length },
              { key: "lowStock", label: "Low Stock", count: (grouped.lowStock ?? []).length },
              { key: "unavailable", label: "Unavailable", count: (grouped.unavailable ?? []).length },
            ].map((tab) => (
              <TouchableOpacity key={tab.key} style={[styles.tab, selectedTab === tab.key && styles.activeTab]} onPress={() => setSelectedTab(tab.key as any)}>
                <Text style={[styles.tabText, selectedTab === tab.key && styles.activeTabText]}>{tab.label}</Text>
                <View style={[styles.countBadge, selectedTab === tab.key && styles.countBadgeActive]}><Text style={[styles.countText, selectedTab === tab.key && styles.countTextActive]}>{tab.count}</Text></View>
              </TouchableOpacity>
            ))}
          </View>

          <FlatList data={filteredItems} renderItem={renderItem} keyExtractor={(i) => String(i.id)} contentContainerStyle={styles.itemsList} ListEmptyComponent={<View style={styles.emptyState}><Ionicons name="cube-outline" size={48} color="#ccc" /><Text style={styles.emptyText}>No items found</Text></View>} scrollEnabled={false} />
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Map Modal */}
      <Modal visible={mapVisible} animationType="slide" transparent onRequestClose={() => setMapVisible(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setMapVisible(false)} />
          <View style={styles.mapModal}>
            <View style={styles.modalHandle} />
            <View style={styles.mapHeader}>
              <Text style={styles.mapTitle}>Location</Text>
              <TouchableOpacity onPress={() => setMapVisible(false)}><Ionicons name="close-circle" size={28} color="#999" /></TouchableOpacity>
            </View>
            <View style={styles.mapPlaceholder}><Ionicons name="location" size={60} color="#8B5CF6" /><Text style={styles.mapPlaceholderText}>{stationData?.name}</Text><Text style={styles.mapAddress}>{stationData?.address}</Text></View>
            <TouchableOpacity style={styles.openMapsButton} onPress={() => { setMapVisible(false); openGoogleMaps(); }}><LinearGradient colors={["#8B5CF6", "#7C3AED"]} style={styles.gradientButton}><Ionicons name="navigate" size={20} color="#fff" /><Text style={styles.openMapsText}>Open in Google Maps</Text></LinearGradient></TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Reviews Modal */}
      <Modal visible={reviewsVisible} animationType="slide" transparent onRequestClose={() => setReviewsVisible(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setReviewsVisible(false)} />
          <View style={styles.reviewsModal}>
            <View style={styles.modalHandle} />
            <View style={styles.reviewsModalHeader}>
              <View>
                <Text style={styles.reviewsModalTitle}>Customer Reviews</Text>
                <View style={styles.reviewsRatingRow}>
                  <Text style={styles.largeRating}>{stationData?.rating ?? 0}</Text>
                  <View style={styles.ratingDetails}>
                    {renderStars(Math.floor(stationData?.rating ?? 0))}
                    <Text style={styles.reviewsCount}>{stationData?.reviewsCount ?? 0} reviews</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity onPress={() => setReviewsVisible(false)}><Ionicons name="close-circle" size={28} color="#999" /></TouchableOpacity>
            </View>

            <FlatList data={reviews} renderItem={renderReview} keyExtractor={(r) => String(r.id)} contentContainerStyle={styles.reviewsModalList} showsVerticalScrollIndicator={false} />
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default StationProfile;
