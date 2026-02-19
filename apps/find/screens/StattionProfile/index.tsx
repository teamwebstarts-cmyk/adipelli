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
import { Header } from "../../components/Header";
import StandaloneBottomBar from "../../components/StandaloneBottomBar";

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
import { storeService, inventoryService, favoriteService, locationService, reviewService } from "../../services";
import { session } from "../../services/sessionManager";
import { formatDuration } from "../../utils/formatters";
import { resolveImageUrl, calculateStockStatus } from "../../services/utils";

const StationProfile: React.FC = () => {
  const navigation = useNavigation();
  const route: any = useRoute();
  const stationId: string | undefined = route?.params?.stationId;
  const passedLat: number | undefined = route?.params?.userLat;
  const passedLng: number | undefined = route?.params?.userLng;

  // UI / data state
  const [reviewsVisible, setReviewsVisible] = useState(false);
  const [writeReviewVisible, setWriteReviewVisible] = useState(false);
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [existingReviewId, setExistingReviewId] = useState<string | null>(null);
  const [loadingExistingReview, setLoadingExistingReview] = useState(false);
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isLiked, setIsLiked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [stationData, setStationData] = useState<any | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [hasMoreReviews, setHasMoreReviews] = useState(true);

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

            // Extract image URL properly (handle string or object)
            let imageUrl = images[0] ?? productObj?.image ?? p.image ?? "";
            if (imageUrl && typeof imageUrl === "object") {
              imageUrl = imageUrl.url ?? "";
            }
            if (typeof imageUrl !== "string") {
              imageUrl = "";
            }

            // Use shared utility function for consistent stock status calculation
            const thresholdLow = Number(p.thresholdLow ?? 5);
            // Always calculate from quantity, ignore status field for consistency
            const stockInfo = calculateStockStatus(quantity, thresholdLow, null);

            const id = String(productObj?._id ?? p.productId ?? `${Date.now()}-${idx}`);

            return {
              id, name, category, image: imageUrl, stock: quantity, status: stockInfo.status, statusLabel: stockInfo.label, stockInfo, thresholdLow
            };
          });
        } catch (e) { console.log("Inventory fetch error", e); }

        setItems(deduplicateItems(combinedItems));

        // Load reviews from review service
        try {
          const reviewResponse = await reviewService.getByStore(stationId, { page: 1, limit: 50 });
          const formattedReviews = reviewResponse.reviews.map((r: any) => ({
            id: String(r._id),
            name: r.user?.name || r.user?.email?.split('@')[0] || "Anonymous",
            rating: toNumber(r.rating),
            comment: r.comment || "",
            date: r.createdAt
          }));
          setReviews(formattedReviews);
        } catch (e) {
          console.log("Review fetch error", e);
          // Fallback to empty array if reviews can't be loaded
          setReviews([]);
        }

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

  // Fetch user profile
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const user = await session.getUser();
        setUserProfile(user);
      } catch (e) {
        console.log('Failed to fetch user profile', e);
      }
    };
    fetchUserProfile();
  }, []);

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

  const loadExistingReview = async () => {
    if (!stationId) return;

    setLoadingExistingReview(true);
    try {
      const existingReview = await reviewService.getByUserAndStore(stationId);
      if (existingReview) {
        setExistingReviewId(String(existingReview._id));
        setSelectedRating(existingReview.rating);
        setReviewText(existingReview.comment || "");
      } else {
        setExistingReviewId(null);
        setSelectedRating(0);
        setReviewText("");
      }
    } catch (error) {
      console.error("Failed to load existing review:", error);
      setExistingReviewId(null);
      setSelectedRating(0);
      setReviewText("");
    } finally {
      setLoadingExistingReview(false);
    }
  };

  const handleOpenWriteReview = async () => {
    setWriteReviewVisible(true);
    await loadExistingReview();
  };

  const handleSubmitReview = async () => {
    if (!selectedRating || selectedRating === 0) {
      Alert.alert("Rating Required", "Please select a rating before submitting your review.");
      return;
    }

    if (!stationId) {
      Alert.alert("Error", "Store ID is missing.");
      return;
    }

    setSubmittingReview(true);
    try {
      if (existingReviewId) {
        // Update existing review
        await reviewService.update(existingReviewId, selectedRating, reviewText);
        Alert.alert("Success", "Your review has been updated!", [
          {
            text: "OK",
            onPress: async () => {
              setWriteReviewVisible(false);
              // Refresh reviews and store data
              await loadReviews();
              await loadStoreData();
            }
          }
        ]);
      } else {
        // Create new review
        await reviewService.create(stationId, selectedRating, reviewText);
        Alert.alert("Success", "Your review has been submitted!", [
          {
            text: "OK",
            onPress: async () => {
              setWriteReviewVisible(false);
              setSelectedRating(0);
              setReviewText("");
              setExistingReviewId(null);
              // Refresh reviews and store data
              await loadReviews();
              await loadStoreData();
            }
          }
        ]);
      }
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to submit review. Please try again.";
      Alert.alert("Error", errorMessage);
      console.error("Submit review error:", error);
    } finally {
      setSubmittingReview(false);
    }
  };

  const loadReviews = async () => {
    if (!stationId) return;

    try {
      const response = await reviewService.getByStore(stationId, { page: 1, limit: 50 });
      const formattedReviews = response.reviews.map((r: any) => ({
        id: String(r._id),
        name: r.user?.name || r.user?.email?.split('@')[0] || "Anonymous",
        rating: r.rating,
        comment: r.comment || "",
        date: r.createdAt
      }));
      setReviews(formattedReviews);
    } catch (error) {
      console.error("Failed to load reviews:", error);
    }
  };

  const loadStoreData = async () => {
    if (!stationId) return;

    try {
      let lat: number | undefined = passedLat;
      let lng: number | undefined = passedLng;

      if (lat === undefined || lng === undefined) {
        const storedLocation = locationService.getCurrentLocation();
        if (storedLocation) {
          lat = storedLocation.lat;
          lng = storedLocation.lng;
        }
      }

      const resp: any = await storeService.get(stationId, lat, lng);
      if (resp) {
        const rating = resp.rating?.avg ?? 0;
        const reviewsCount = resp.rating?.count ?? 0;
        setStationData((prev: any) => ({
          ...prev,
          rating,
          reviewsCount
        }));
      }
    } catch (error) {
      console.error("Failed to refresh store data:", error);
    }
  };

  const getInitials = (name?: string, email?: string): string => {
    if (name) {
      const nameParts = name.trim().split(' ');
      if (nameParts.length >= 2) {
        return (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase();
      } else if (nameParts.length === 1) {
        return nameParts[0].substring(0, 2).toUpperCase();
      }
    }
    if (email) {
      const emailPart = email.split('@')[0];
      return emailPart.substring(0, 2).toUpperCase();
    }
    return 'U';
  };

  const getAvatarColor = (initials: string): string => {
    const colors = [
      '#7C3AED', '#EF4444', '#10B981', '#F59E0B', '#3B82F6',
      '#8B5CF6', '#EC4899', '#14B8A6', '#F97316', '#6366F1'
    ];
    const index = initials.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const renderHeader = () => (
    <>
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
          <TouchableOpacity
            style={styles.metricCard}
            onPress={() => setReviewsVisible(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.metricIconContainer, styles.metricIconContainerYellow]}>
              <LucideStar size={16} color="#FBBF24" fill="#FBBF24" strokeWidth={2.5} />
            </View>
            <View style={styles.metricContent}>
              <Text style={styles.metricValue}>{stationData?.rating?.toFixed(1) || "New"}</Text>
              <Text style={styles.metricLabel}>Rating</Text>
            </View>
          </TouchableOpacity>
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

        {items.length > 0 && (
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
        )}
      </View>

      {items.length > 0 && (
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
      )}
    </>
  );

  const renderProduct = ({ item }: { item: any }) => {
    // Use stockInfo if available, otherwise calculate it with the correct threshold
    const threshold = item.thresholdLow ?? 5;
    const stockInfo = item.stockInfo || calculateStockStatus(item.stock ?? 0, threshold, item.status);

    // Resolve and validate image URL
    const imageUrl = item.image ? (resolveImageUrl(item.image) || item.image) : null;
    const isValidImageUrl = imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('file'));
    const isEmojiOrText = imageUrl && !isValidImageUrl;

    return (
      <TouchableOpacity
        style={styles.productCard}
        onPress={() => (navigation as any).navigate("product-details", {
          productId: item.id,
          stationId,
          stockCount: item.stock,
          thresholdLow: item.thresholdLow ?? 5,
          stockStatus: item.status,
        })}
        activeOpacity={0.8}
      >
        <View style={styles.prodImageContainer}>
          {isValidImageUrl ? (
            <Image 
              source={{ uri: imageUrl }} 
              style={styles.prodImage}
              resizeMode="contain"
            />
          ) : isEmojiOrText ? (
            <View style={styles.prodImagePlaceholder}>
              <Text style={{ fontSize: 32 }}>{imageUrl}</Text>
            </View>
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
          <View style={[styles.stockBadgeAbsolute, { backgroundColor: stockInfo.bgColor }]}>
            <View style={[styles.stockDot, { backgroundColor: stockInfo.color }]} />
            <Text style={[styles.stockLabelAbsolute, { color: stockInfo.color }]}>{stockInfo.label}</Text>
          </View>
        </View>
        <View style={styles.prodContent}>
          <Text style={styles.prodTitle} numberOfLines={2}>{item.name}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderProductList = ({ item }: { item: any }) => {
    // Use stockInfo if available, otherwise calculate it with the correct threshold
    const threshold = item.thresholdLow ?? 5;
    const stockInfo = item.stockInfo || calculateStockStatus(item.stock ?? 0, threshold, item.status);

    // Resolve and validate image URL
    const imageUrl = item.image ? (resolveImageUrl(item.image) || item.image) : null;
    const isValidImageUrl = imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('file'));
    const isEmojiOrText = imageUrl && !isValidImageUrl;

    return (
      <TouchableOpacity
        style={styles.productListCard}
        onPress={() => (navigation as any).navigate("product-details", {
          productId: item.id,
          stationId,
          stockCount: item.stock,
          thresholdLow: item.thresholdLow ?? 5,
          stockStatus: item.status,
        })}
        activeOpacity={0.8}
      >
        <View style={styles.prodListImageContainer}>
          {isValidImageUrl ? (
            <>
              <Image 
                source={{ uri: imageUrl }} 
                style={styles.prodListImage}
                resizeMode="contain"
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.1)']}
                style={styles.prodListImageOverlay}
              />
            </>
          ) : isEmojiOrText ? (
            <View style={styles.prodListImagePlaceholder}>
              <Text style={{ fontSize: 28 }}>{imageUrl}</Text>
            </View>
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
            <View style={[styles.stockBadgeInline, { backgroundColor: stockInfo.bgColor }]}>
              <View style={[styles.stockDot, { backgroundColor: stockInfo.color }]} />
              <Text style={[styles.stockLabelInline, { color: stockInfo.color }]}>{stockInfo.label}</Text>
            </View>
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
        <Header title="Store Details" icon={Store} />
        <SkeletonLoader showHeader={false} />
      </View>
    );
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
      {/* Fixed Header */}
      <Header
        title={stationData?.name || "Store Details"}
        icon={Store}
        rightElement={
          <TouchableOpacity
            style={styles.headerLikeButton}
            onPress={handleLike}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isLiked ? "heart" : "heart-outline"}
              size={22}
              color={isLiked ? "#EF4444" : "#FFFFFF"}
            />
          </TouchableOpacity>
        }
      />
      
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
            <LinearGradient
              colors={['#F5F3FF', '#EDE9FE', '#DDD6FE']}
              style={styles.emptyIconBg}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.emptyIconGlow} />
              <Package size={56} color="#7C3AED" strokeWidth={2} />
            </LinearGradient>
            <Text style={styles.emptyStateText}>
              {searchQuery ? 'No Products Found' : 'No Products Available'}
            </Text>
            <Text style={styles.emptyStateSubtext}>
              {searchQuery 
                ? 'Try searching with different keywords or browse other categories' 
                : 'This store doesn\'t have any products listed yet. Check back later!'}
            </Text>
          </View>
        }
      />

      {/* Reviews Modal */}
      <Modal visible={reviewsVisible} animationType="slide" transparent onRequestClose={() => setReviewsVisible(false)}>
        <View style={styles.modalContainer}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setReviewsVisible(false)} activeOpacity={1} />
          <View style={styles.modalContent}>
            {/* Handle Bar */}
            <View style={styles.modalHandle} />

            {/* Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <View style={styles.modalTitleIconContainer}>
                  <LucideStar size={24} color="#7C3AED" fill="#7C3AED" strokeWidth={2} />
                </View>
                <View style={styles.modalTitleTextContainer}>
                  <Text style={styles.modalTitle}>Customer Reviews</Text>
                  <View style={styles.modalRatingRow}>
                    <View style={styles.modalRatingStars}>
                      {[1, 2, 3, 4, 5].map((star) => {
                        const rating = stationData?.rating || 0;
                        const filled = star <= Math.floor(rating);
                        return (
                          <LucideStar
                            key={star}
                            size={14}
                            color={filled ? "#FBBF24" : "#E2E8F0"}
                            fill={filled ? "#FBBF24" : "none"}
                            strokeWidth={2}
                          />
                        );
                      })}
                    </View>
                    <Text style={styles.modalRatingValue}>
                      {stationData?.rating?.toFixed(1) || "0.0"}
                    </Text>
                    <Text style={styles.modalSubtitle}>
                      • {reviews.length || stationData?.reviewsCount || 0} {reviews.length === 1 ? 'review' : 'reviews'}
                    </Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setReviewsVisible(false)}
                style={styles.modalCloseButton}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Reviews List */}
            <FlatList
              data={reviews}
              renderItem={({ item }) => {
                const initials = getInitials(item.name, '');
                const avatarColor = getAvatarColor(initials);
                const formattedDate = item.date ? new Date(item.date).toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric', 
                  year: 'numeric' 
                }) : '';

                return (
                  <View style={styles.reviewCard}>
                    <View style={styles.reviewCardHeader}>
                      <View style={styles.reviewerRow}>
                        <LinearGradient
                          colors={[avatarColor, avatarColor + 'DD']}
                          style={styles.reviewerAvatar}
                        >
                          <Text style={styles.reviewerAvatarText}>
                            {initials}
                          </Text>
                        </LinearGradient>
                        <View style={styles.reviewerInfo}>
                          <Text style={styles.reviewerName}>{item.name}</Text>
                          {formattedDate ? (
                            <View style={styles.reviewDateContainer}>
                              <Ionicons name="time-outline" size={12} color="#94A3B8" />
                              <Text style={styles.reviewDate}>{formattedDate}</Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                      <View style={styles.reviewerStarsContainer}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <LucideStar
                            key={s}
                            size={18}
                            color={s <= item.rating ? "#FBBF24" : "#E2E8F0"}
                            fill={s <= item.rating ? "#FBBF24" : "none"}
                            strokeWidth={2.5}
                          />
                        ))}
                      </View>
                    </View>
                    {item.comment ? (
                      <View style={styles.reviewTextContainer}>
                        <Text style={styles.reviewText}>{item.comment}</Text>
                      </View>
                    ) : (
                      <Text style={styles.reviewTextEmpty}>No review text provided</Text>
                    )}
                  </View>
                );
              }}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.reviewsListContent}
              showsVerticalScrollIndicator={false}
              onEndReached={() => {
                if (hasMoreReviews && !loadingMoreReviews) {
                  // For now, we'll use all reviews. In the future, this can be extended for pagination
                  setHasMoreReviews(false);
                }
              }}
              onEndReachedThreshold={0.5}
              ListFooterComponent={
                loadingMoreReviews ? (
                  <View style={styles.loadingMoreContainer}>
                    <ActivityIndicator size="small" color="#7C3AED" />
                  </View>
                ) : null
              }
              ListEmptyComponent={
                <View style={styles.emptyReviewsContainer}>
                  <LucideStar size={48} color="#CBD5E1" />
                  <Text style={styles.emptyReviewsText}>No reviews yet</Text>
                  <Text style={styles.emptyReviewsSubtext}>Be the first to review this store!</Text>
                </View>
              }
            />

            {/* Write Review Button */}
            <TouchableOpacity
              style={styles.writeReviewButton}
              onPress={handleOpenWriteReview}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#7C3AED', '#8B5CF6', '#A78BFA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.writeReviewButtonGradient}
              >
                <View style={styles.writeReviewButtonIcon}>
                  <Ionicons name="create" size={22} color="#FFFFFF" />
                </View>
                <Text style={styles.writeReviewButtonText}>Write a Review</Text>
                <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Write Review Modal */}
      <Modal
        visible={writeReviewVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setWriteReviewVisible(false);
          setSelectedRating(0);
          setReviewText("");
          setExistingReviewId(null);
        }}
      >
        <View style={styles.writeReviewModalContainer}>
          <TouchableOpacity
            style={{ flex: 1 }}
            onPress={() => {
              setWriteReviewVisible(false);
              setSelectedRating(0);
              setReviewText("");
              setExistingReviewId(null);
            }}
            activeOpacity={1}
          />
          <View style={styles.writeReviewModalContent}>
            {/* Handle Bar */}
            <View style={styles.modalHandle} />

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.writeReviewScrollContent}
            >
              {/* Compact Header with Store and User */}
              <View style={styles.writeReviewHeader}>
                <View style={styles.writeReviewHeaderLeft}>
                  <View style={styles.writeReviewStoreIconContainer}>
                    <Store size={20} color="#7C3AED" />
                  </View>
                  <View style={styles.writeReviewStoreInfo}>
                    <Text style={styles.writeReviewStoreName}>
                      {stationData?.name || "Store"}
                    </Text>
                  </View>
                </View>
                {!loadingExistingReview && (
                  <View style={styles.writeReviewUserCompact}>
                    <LinearGradient
                      colors={[
                        getAvatarColor(getInitials(userProfile?.name, userProfile?.email)),
                        getAvatarColor(getInitials(userProfile?.name, userProfile?.email)) + 'DD'
                      ]}
                      style={styles.writeReviewAvatarCompact}
                    >
                      <Text style={styles.writeReviewAvatarTextCompact}>
                        {getInitials(userProfile?.name, userProfile?.email)}
                      </Text>
                    </LinearGradient>
                  </View>
                )}
              </View>

              {/* Loading Indicator */}
              {loadingExistingReview && (
                <View style={styles.writeReviewLoadingContainer}>
                  <ActivityIndicator size="large" color="#7C3AED" />
                  <Text style={styles.writeReviewLoadingText}>Loading your review...</Text>
                </View>
              )}

              {!loadingExistingReview && (
                <>
                  {/* Compact Star Rating Section */}
                  <View style={styles.writeReviewRatingSection}>
                    <View style={styles.writeReviewRatingHeader}>
                      <Text style={styles.writeReviewRatingLabel}>
                        {selectedRating > 0 
                          ? selectedRating === 5 ? "Excellent!" 
                          : selectedRating === 4 ? "Great!" 
                          : selectedRating === 3 ? "Good" 
                          : selectedRating === 2 ? "Fair" 
                          : "Poor"
                          : "Rate your experience"}
                      </Text>
                      {selectedRating > 0 && (
                        <View style={styles.writeReviewRatingBadge}>
                          <Text style={styles.writeReviewRatingBadgeText}>{selectedRating}/5</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.writeReviewStarsContainer}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <TouchableOpacity
                          key={star}
                          onPress={() => setSelectedRating(star)}
                          activeOpacity={0.7}
                          style={styles.writeReviewStarButton}
                        >
                          <LucideStar
                            size={36}
                            color={star <= selectedRating ? "#FBBF24" : "#E2E8F0"}
                            fill={star <= selectedRating ? "#FBBF24" : "none"}
                            strokeWidth={2.5}
                          />
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {/* Compact Review Text Input */}
                  <View style={styles.writeReviewInputSection}>
                    <View style={styles.writeReviewInputHeader}>
                      <Text style={styles.writeReviewInputLabel}>Your Review</Text>
                      <Text style={styles.writeReviewInputCharCount}>
                        {reviewText.length}
                      </Text>
                    </View>
                    <View style={styles.writeReviewInputContainer}>
                      <TextInput
                        style={styles.writeReviewInput}
                        placeholder="Share your experience with others..."
                        placeholderTextColor="#94A3B8"
                        value={reviewText}
                        onChangeText={setReviewText}
                        multiline
                        numberOfLines={6}
                        textAlignVertical="top"
                      />
                    </View>
                  </View>
                </>
              )}

            </ScrollView>

            {/* Action Buttons */}
            {!loadingExistingReview && (
              <View style={styles.writeReviewActions}>
                <TouchableOpacity
                  style={styles.writeReviewCancelButton}
                  onPress={() => {
                    setWriteReviewVisible(false);
                    setSelectedRating(0);
                    setReviewText("");
                    setExistingReviewId(null);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.writeReviewCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.writeReviewPostButton,
                    (!selectedRating || selectedRating === 0) && styles.writeReviewPostButtonDisabled
                  ]}
                  onPress={handleSubmitReview}
                  disabled={!selectedRating || selectedRating === 0 || submittingReview}
                  activeOpacity={0.8}
                >
                  {submittingReview ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.writeReviewPostText}>
                      {existingReviewId ? "Update Review" : "Post Review"}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
      
      {/* Bottom Navigation Bar */}
      <StandaloneBottomBar />
    </View>
  );
};

export default StationProfile;
