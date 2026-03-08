import React, { useState, useRef, useEffect, memo, useMemo } from "react";
import {
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Animated,
  Easing,
  Platform,
  UIManager,
  Alert,
  DeviceEventEmitter,
  RefreshControl,
  Linking,
  TextInput,
  ActivityIndicator,
  Modal,
} from "react-native";
import Constants from "expo-constants";

const { width } = Dimensions.get("window");
import { LinearGradient } from "expo-linear-gradient";
import {
  Search as SearchIcon,
  MapPin,
  User,
  Star,
  Clock,
  ArrowRight,
  Grid,
  Utensils,
  Smartphone,
  Phone,
  Shirt,
  Home,
  Coffee,
  Navigation,
  ChevronDown,
  // New imports for API icons
  AArrowDown,
  Cigarette,
  BriefcaseMedical,
  Wine,
  Zap, // For BellElectric
  Package,
  Leaf, // For Vegan
  X, // New import
  Map, // For View on Map
  Store, // For empty state
  FilterX, // For filtered empty state
  Fuel, // Gas station price
  Bell, // For notification button in header
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import * as Location from "expo-location";
import { styles } from "./styles";
import { LocationModal } from "./LocationModal";
import { categoryService, storeService, locationService, adCampaignService, session } from "../../services";
import { formatDuration } from "../../utils/formatters";
import { filterCategoriesForUser, filterStationsForUser } from "../../services/ageRestriction";
import { ICategory } from "@adipeli/shared-types/src/category";
import { StationSuggestion } from "../../services/search";
import { Image } from "react-native";
import { resolveImageUrl } from "../../services/utils";

// Enable LayoutAnimation on Android
if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// AD_BANNERS removed, fetched dynamically

// Google AdMob banner unit IDs (Android & iOS). Falls back to hard-coded values if env is not set.
const ANDROID_BANNER_AD_UNIT_ID = "ca-app-pub-2475311890585694/9463609080"

const IOS_BANNER_AD_UNIT_ID = "ca-app-pub-2475311890585694/3374152965"

const BANNER_AD_UNIT_ID =
  Platform.OS === "ios" ? IOS_BANNER_AD_UNIT_ID : ANDROID_BANNER_AD_UNIT_ID;

/** Renders AdMob banner only in dev/production builds; skips in Expo Go (no native module). */
function AdMobBannerSlot() {
  const [AdContent, setAdContent] = useState<React.ReactNode>(null);

  useEffect(() => {
    if (Constants.appOwnership === "expo") return;
    import("react-native-google-mobile-ads")
      .then((mod) => {
        const { BannerAd, BannerAdSize } = mod;
        setAdContent(
          <BannerAd
            unitId={BANNER_AD_UNIT_ID}
            size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
            requestOptions={{ requestNonPersonalizedAdsOnly: true }}
          />
        );
      })
      .catch((err) => {
        console.warn("AdMob banner load failed", err);
      });
  }, []);

  if (!AdContent) return null;
  return (
    <View style={styles.adMobWrapper}>
      <Text style={styles.adMobLabel}>Sponsored</Text>
      {AdContent}
    </View>
  );
}

// Banner image – Everyday Essentials (local asset)
const HARDCODED_BANNER_IMAGE = require("../../assets/banner-everyday.png");
const HARDCODED_BANNER_SLIDES = 2;

function HardcodedBanner() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const bannerWidth = width - 40;
  const bannerSpacing = 16;
  const snapInterval = bannerWidth + bannerSpacing;

  // Animated values for smooth pill-dot transitions
  const dotAnims = useRef(
    Array.from({ length: HARDCODED_BANNER_SLIDES }, (_, i) => new Animated.Value(i === 0 ? 1 : 0))
  ).current;

  useEffect(() => {
    dotAnims.forEach((anim, i) => {
      Animated.spring(anim, {
        toValue: i === currentIndex ? 1 : 0,
        useNativeDriver: false,
        tension: 140,
        friction: 8,
      }).start();
    });
  }, [currentIndex]);

  const onScroll = (e: any) => {
    const x = e.nativeEvent.contentOffset.x;
    const index = Math.round(x / snapInterval);
    if (index >= 0 && index < HARDCODED_BANNER_SLIDES) setCurrentIndex(index);
  };

  const goToSlide = (i: number) => {
    scrollRef.current?.scrollTo({ x: i * snapInterval, animated: true });
    setCurrentIndex(i);
  };

  return (
    <View style={styles.hardcodedBannerWrapper}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.hardcodedBannerScroll}
        contentContainerStyle={styles.hardcodedBannerContent}
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToInterval={snapInterval}
        decelerationRate="fast"
        snapToAlignment="start"
      >
        {Array.from({ length: HARDCODED_BANNER_SLIDES }).map((_, i) => (
          <View key={i} style={styles.hardcodedBannerCard}>
            <Image
              source={HARDCODED_BANNER_IMAGE}
              style={styles.hardcodedBannerImage}
              resizeMode="contain"
            />
          </View>
        ))}
      </ScrollView>

      {/* Animated pill dots */}
      <View style={styles.hardcodedBannerIndicators}>
        {dotAnims.map((anim, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => goToSlide(i)}
            activeOpacity={0.7}
            style={{ padding: 6 }}
          >
            <Animated.View
              style={[
                styles.hardcodedBannerDot,
                {
                  width: anim.interpolate({ inputRange: [0, 1], outputRange: [7, 22] }),
                  backgroundColor: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["#CBD5E1", "#166534"],
                  }),
                  opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }),
                },
              ]}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// Map API icon strings to components
const ICON_MAP: Record<string, any> = {
  "AArrowDown": AArrowDown,
  "Coffee": Coffee,
  "Cigarette": Cigarette,
  "BriefcaseMedical": BriefcaseMedical,
  "Wine": Wine,
  "BellElectric": Zap,
  "Package": Package,
  "Vegan": Leaf, // Mapping 'Vegan' to Leaf
  "Smartphone": Smartphone,
  "Shirt": Shirt,
  "Home": Home,
  "Utensils": Utensils,
  // Fallbacks/Extras
  "Food": Utensils,
  "Tech": Smartphone,
  "Fashion": Shirt,
};

const getGreeting = () => {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good Morning';
  if (h >= 12 && h < 17) return 'Good Afternoon';
  if (h >= 17 && h < 21) return 'Good Evening';
  return 'Good Night';
};

function isGasStationStation(station: StationSuggestion): boolean {
  const cats = (station as any).categories || ((station as any).category ? [(station as any).category] : []);
  return cats.some((c: string) => String(c).toLowerCase().replace(/_/g, " ") === "gas station");
}

// Defined outside the parent so React never treats it as a new component type on re-render
const StationCard = memo(({ station, navigation, onRefreshStations }: { station: StationSuggestion; navigation: any; onRefreshStations?: () => void }) => {
  const prices = (station as any).effectiveGasStationPrices;
  const fmt = (v: number | null | undefined) =>
    (v != null && Number.isFinite(v)) ? Number(v).toFixed(2) : "";
  const [showGasModal, setShowGasModal] = useState(false);
  const [editRegularCash, setEditRegularCash] = useState(() => fmt(prices?.regularCash));
  const [editMidgradeCash, setEditMidgradeCash] = useState(() => fmt(prices?.midgradeCash));
  const [editDieselCash, setEditDieselCash] = useState(() => fmt(prices?.dieselCash));
  const [submittingPrice, setSubmittingPrice] = useState(false);
  const unitLabel = (station as any).gasStationPriceUnit === "GALLON" ? "gal" : "L";

  React.useEffect(() => {
    const p = (station as any).effectiveGasStationPrices;
    setEditRegularCash(fmt(p?.regularCash));
    setEditMidgradeCash(fmt(p?.midgradeCash));
    setEditDieselCash(fmt(p?.dieselCash));
  }, [(station as any).effectiveGasStationPrices]);

  const handleUpdateGasPrices = async () => {
    const r = parseFloat(editRegularCash);
    const m = parseFloat(editMidgradeCash);
    const d = parseFloat(editDieselCash);
    const hasAny = (Number.isFinite(r) && r >= 0) || (Number.isFinite(m) && m >= 0) || (Number.isFinite(d) && d >= 0);
    if (!hasAny) return;
    setSubmittingPrice(true);
    try {
      const bestPrice = (Number.isFinite(r) && r >= 0) ? r : (Number.isFinite(m) && m >= 0) ? m : d;
      await storeService.reportGasStationPrice(station.id, {
        price: bestPrice,
        ...(Number.isFinite(r) && r >= 0 && { regularCash: r }),
        ...(Number.isFinite(m) && m >= 0 && { midgradeCash: m }),
        ...(Number.isFinite(d) && d >= 0 && { dieselCash: d }),
      });
      setShowGasModal(false);
      onRefreshStations?.();
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.message || err?.message || "Failed to update prices.");
    } finally {
      setSubmittingPrice(false);
    }
  };

  const isGas = isGasStationStation(station);

  const gasStationFallback = station.gasStationPrice != null && !isNaN(Number(station.gasStationPrice)) ? Number(station.gasStationPrice) : null;
  // Determine the display price for the card (regular > midgrade > diesel > aggregated fallback)
  const displayPrice = isGas
    ? (prices?.regularCash ?? prices?.midgradeCash ?? prices?.dieselCash ?? gasStationFallback)
    : gasStationFallback;

  const hasGasPrice = displayPrice != null;

  return (
    <>
      <TouchableOpacity
        style={styles.stationCard}
        activeOpacity={0.95}
        onPress={() => navigation.navigate("station-profile", { stationId: station.id })}
      >
        {/* Top Section: Icon | Info | Actions */}
        <View style={styles.cardHeader}>
          {/* Left Icon Box with Status Dot Overlay */}
          <View style={styles.iconBoxContainer}>
            <View style={[styles.iconBox, station.image && { padding: 0, overflow: 'hidden' }]}>
              {(() => {
                const imageUrl = station.image ? resolveImageUrl(station.image) : null;
                const isValidImageUrl = imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('file'));
                return isValidImageUrl ? (
                  <Image source={{ uri: imageUrl }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                ) : (
                  <MapPin size={28} color="#166534" strokeWidth={2.5} />
                );
              })()}
            </View>
            <View style={[styles.statusDotOverlay, { backgroundColor: station.openNow ? "#10B981" : "#EF4444" }]} />
          </View>

          {/* Middle Info */}
          <View style={styles.cardInfo}>
            <View style={styles.cardTitleRow}>
              <Text style={styles.cardTitle} numberOfLines={1}>{station.name}</Text>
            </View>
            <View style={styles.badgeRow}>
              {(() => {
                const maxCategories = 2;
                const categoriesToShow = station.categories && station.categories.length > 0
                  ? station.categories.slice(0, maxCategories)
                  : station.category ? [station.category] : [];
                const remainingCount = station.categories && station.categories.length > maxCategories
                  ? station.categories.length - maxCategories : 0;
                return (
                  <>
                    {categoriesToShow.map((cat, index) => (
                      <View key={index} style={styles.categoryBadge}>
                        <Text style={styles.categoryText} numberOfLines={1}>{cat}</Text>
                      </View>
                    ))}
                    {remainingCount > 0 && (
                      <View style={styles.categoryBadgeMore}>
                        <Text style={styles.categoryTextMore}>+{remainingCount}</Text>
                      </View>
                    )}
                  </>
                );
              })()}
            </View>
          </View>

          {/* Right Actions */}
          <View style={styles.cardActions}>
            <TouchableOpacity
              style={styles.actionBtnNav}
              onPress={async (e) => {
                e.stopPropagation();
                if (station.location?.geo?.coordinates) {
                  const [lng, lat] = station.location.geo.coordinates;
                  const userLoc = locationService.getCurrentLocation();
                  if (userLoc) {
                    navigation.navigate("navigation-screen", {
                      origin: { lat: userLoc.lat, lng: userLoc.lng, isCurrentLocation: true },
                      destination: { lat: lat, lng: lng, name: station.name }
                    });
                  } else {
                    try {
                      const { status } = await Location.requestForegroundPermissionsAsync();
                      if (status === 'granted') {
                        const location = await Location.getCurrentPositionAsync({});
                        navigation.navigate("navigation-screen", {
                          origin: { lat: location.coords.latitude, lng: location.coords.longitude, isCurrentLocation: true },
                          destination: { lat: lat, lng: lng, name: station.name }
                        });
                      } else {
                        Alert.alert("Location Permission", "Please enable location permissions to get directions");
                      }
                    } catch (error) {
                      console.error("Failed to get current location:", error);
                      Alert.alert("Error", "Unable to get your current location");
                    }
                  }
                }
              }}
            >
              <Navigation size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom Metrics */}
        <View style={styles.metricsContainer}>
          {(isGas || hasGasPrice) ? (
            <>
              <TouchableOpacity
                style={styles.metricCol}
                activeOpacity={isGas ? 0.7 : 1}
                onPress={(e) => {
                  if (isGas) {
                    e.stopPropagation();
                    setShowGasModal(true);
                  }
                }}
              >
                <View style={[styles.metricIconBoxDistance, { backgroundColor: "#DCFCE7", borderColor: "rgba(22, 101, 52, 0.22)" }]}>
                  <Fuel size={15} color="#166534" />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.metricValue} numberOfLines={1}>
                    {displayPrice != null ? `$${Number(displayPrice).toFixed(2)}` : "—"}
                  </Text>
                  <Text style={styles.metricLabel} numberOfLines={1}>
                    {isGas
                      ? (prices?.regularCash != null ? `Regular / ${unitLabel}` : `Gas / ${unitLabel}`)
                      : (station.gasStationPriceUnit === "GALLON" ? "per gal" : "per L")}
                  </Text>
                </View>
                {isGas && (
                  <Text style={{ fontSize: 14, color: "#94A3B8", marginLeft: 2 }}>›</Text>
                )}
              </TouchableOpacity>
              <View style={styles.vertLine} />
            </>
          ) : null}

          <View style={styles.metricCol}>
            <View style={styles.metricIconBoxDuration}>
              <Clock size={15} color="#06B6D4" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.metricValue} numberOfLines={1}>{station.time || "–"}</Text>
              <Text style={styles.metricLabel} numberOfLines={1}>Drive</Text>
            </View>
          </View>

          <View style={styles.vertLine} />

          <View style={styles.metricCol}>
            <View style={styles.metricIconBoxRating}>
              <Star size={15} color="#F59E0B" fill="#F59E0B" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.metricValue} numberOfLines={1}>
                {station.rating ? station.rating : "–"}
              </Text>
              <Text style={styles.metricLabel} numberOfLines={1}>
                {station.reviews ? `${station.reviews} reviews` : "No reviews"}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {/* Gas Price Modal */}
      {isGas && (
        <Modal
          visible={showGasModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowGasModal(false)}
        >
          <TouchableOpacity
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}
            activeOpacity={1}
            onPress={() => setShowGasModal(false)}
          >
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
              <View style={{ backgroundColor: "#FFFFFF", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 36 }}>
                {/* Handle bar */}
                <View style={{ width: 40, height: 4, backgroundColor: "#E2E8F0", borderRadius: 2, alignSelf: "center", marginBottom: 20 }} />

                {/* Header */}
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: "#DCFCE7", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                    <Fuel size={18} color="#166534" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: "800", color: "#0F172A", letterSpacing: -0.3 }} numberOfLines={1}>{station.name}</Text>
                    <Text style={{ fontSize: 12, color: "#64748B", fontWeight: "500", marginTop: 1 }}>Cash price per {unitLabel} — tap to edit</Text>
                  </View>
                  <TouchableOpacity onPress={() => setShowGasModal(false)} style={{ padding: 4 }}>
                    <X size={20} color="#94A3B8" />
                  </TouchableOpacity>
                </View>

                {/* Divider */}
                <View style={{ height: 1, backgroundColor: "#F1F5F9", marginBottom: 20 }} />

                {/* Price Inputs */}
                {[
                  { label: "Regular", value: editRegularCash, setter: setEditRegularCash, color: "#166534", bg: "#DCFCE7" },
                  { label: "Midgrade", value: editMidgradeCash, setter: setEditMidgradeCash, color: "#D97706", bg: "#FEF3C7" },
                  { label: "Diesel", value: editDieselCash, setter: setEditDieselCash, color: "#1D4ED8", bg: "#DBEAFE" },
                ].map(({ label, value, setter, color, bg }) => (
                  <View key={label} style={{ flexDirection: "row", alignItems: "center", marginBottom: 14 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: bg, alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                      <Text style={{ fontSize: 11, fontWeight: "800", color }}>{label.slice(0, 1)}</Text>
                    </View>
                    <Text style={{ flex: 1, fontSize: 14, fontWeight: "600", color: "#374151" }}>{label}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", borderWidth: 1.5, borderColor: "#E2E8F0", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, minWidth: 90, backgroundColor: "#F8FAFC" }}>
                      <Text style={{ fontSize: 13, color: "#94A3B8", marginRight: 2 }}>$</Text>
                      <TextInput
                        style={{ fontSize: 15, fontWeight: "700", color: "#0F172A", minWidth: 60, padding: 0 }}
                        value={value}
                        onChangeText={setter}
                        placeholder="—"
                        placeholderTextColor="#CBD5E1"
                        keyboardType="decimal-pad"
                      />
                      <Text style={{ fontSize: 11, color: "#94A3B8", marginLeft: 2 }}>/{unitLabel}</Text>
                    </View>
                  </View>
                ))}

                {/* Update Button */}
                <TouchableOpacity
                  onPress={handleUpdateGasPrices}
                  disabled={submittingPrice}
                  style={{ backgroundColor: "#166534", borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 6, shadowColor: "#166534", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 }}
                  activeOpacity={0.85}
                >
                  {submittingPrice
                    ? <ActivityIndicator size="small" color="#FFF" />
                    : <Text style={{ fontSize: 15, fontWeight: "800", color: "#FFF", letterSpacing: 0.2 }}>Update Prices</Text>
                  }
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      )}
    </>
  );
});

export default function CustomerHomeScreen() {
  const navigation = useNavigation<any>();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  // Dynamic Data State
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [user, setUser] = useState<any>(null);
  const [adBanners, setAdBanners] = useState<any[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const [stations, setStations] = useState<StationSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStationLoading, setIsStationLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);
  const fetchStationsRef = useRef<() => Promise<void>>(null);

  // Animation values for professional loader
  const rotateAnim = useRef(new Animated.Value(0)).current;
  // Removed unused state vars: showSearchResults, filteredProducts, selectedSearchType

  // Search State
  const [searchHistory, setSearchHistory] = useState<any[]>([]);


  // Location State
  const [locationName, setLocationName] = useState("Select Location");
  const [locationLabel, setLocationLabel] = useState("Start Here");
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);

  // Animation values
  const scrollY = useRef(new Animated.Value(0)).current;

  // --- Load user for age-based filtering ---
  useEffect(() => {
    let mounted = true;
    session.getUser().then((u) => {
      if (mounted) setUser(u);
    });
    return () => { mounted = false; };
  }, []);

  // --- Load unread notification count for header ---
  useEffect(() => {
    const loadUnreadNotificationCount = async () => {
      try {
        if (!user?._id) {
          setUnreadNotificationCount(0);
          return;
        }
        const { notificationService } = await import('../../services');
        const { count } = await notificationService.getUnreadCount(user._id, 'inapp');
        setUnreadNotificationCount(count ?? 0);
      } catch (_) {
        setUnreadNotificationCount(0);
      }
    };
    
    const timer = setTimeout(loadUnreadNotificationCount, 400);
    return () => clearTimeout(timer);
  }, [user]);

  // --- Fetch Categories ---
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        // Fetch STORE categories specifically
        const cats = await categoryService.find({ type: 'store' });
        setCategories(cats || []);
      } catch (err) {
        console.error("Failed to fetch categories:", err);
      }
    };
    fetchCategories();
  }, []);

  // For minors: hide age-restricted categories and stations (alcohol, cigarettes, vape, smoke shop, etc.)
  const displayedCategories = useMemo(() => filterCategoriesForUser(categories, user), [categories, user]);
  const displayedStations = useMemo(() => filterStationsForUser(stations, user), [stations, user]);

  // --- 1. Subscribe to Location Changes ---
  useEffect(() => {
    // Initial fetch if needed, but mostly rely on subscription
    const unsubscribe = locationService.subscribe((addr) => {
      if (addr) {
        setLocationName(addr.address || "Unknown Address");
        setLocationLabel(addr.label || addr.type || "Current Location");
        setCoordinates({ lat: addr.lat, lng: addr.lng });
      }
    });
    return unsubscribe;
  }, []);

  // Force sync on focus to ensure updates from other screens are caught
  useEffect(() => {
    const updateLocation = () => {
      const current = locationService.getCurrentLocation();
      if (current) {
        setLocationName(current.address || "Unknown Address");
        setLocationLabel(current.label || current.type || "Current Location");
        setCoordinates({ lat: current.lat, lng: current.lng });
      }
    };

    const unsubscribe = navigation.addListener('focus', updateLocation);
    // Add event emitter backup for robust updates
    const subscription = DeviceEventEmitter.addListener('location_updated', updateLocation);

    return () => {
      unsubscribe();
      subscription.remove();
    };
  }, [navigation]);

  // --- Dynamic Ad Banners (commented out: using hardcoded banner below) ---
  // useEffect(() => {
  //   const fetchBanners = async () => {
  //     try {
  //       const raw = await adCampaignService.getActive({ audience: "customers" });
  //       const campaigns = Array.isArray(raw) ? raw : (raw as any)?.data ?? [];
  //       if (!campaigns.length) {
  //         setAdBanners([]);
  //         return;
  //       }
  //       const current = locationService.getCurrentLocation();
  //       const address = current?.address || locationName;
  //       const hasLocation = address && address !== "Select Location" && address !== "Unknown Address";
  //       const locationTokens = hasLocation
  //         ? address.split(",").map((s: string) => s.trim()).filter(Boolean)
  //         : [];
  //       const matchingCampaigns = campaigns.filter((c: any) => {
  //         const campaignRegions = c.target?.regions || [];
  //         const regionsHasAll = campaignRegions.some((reg: string) =>
  //           typeof reg === "string" && reg.toUpperCase() === "ALL"
  //         );
  //         if (campaignRegions.length === 0 || regionsHasAll) return true;
  //         if (!hasLocation || locationTokens.length === 0) return false;
  //         return campaignRegions.some((reg: string) => {
  //           if (typeof reg !== "string") return false;
  //           const regLower = reg.toLowerCase();
  //           return locationTokens.some((token: string) => {
  //             const t = token.toLowerCase();
  //             return regLower === t || regLower.includes(t) || t.includes(regLower);
  //           });
  //         });
  //       });
  //       const mapped = matchingCampaigns.map((c: any) => ({
  //         id: c._id,
  //         title: c.bannerConfig?.title || c.name,
  //         description: c.bannerConfig?.description || "",
  //         subDescription: c.bannerConfig?.longDescription || "",
  //         color: c.bannerConfig?.backgroundColor || "#dcfce7",
  //         textColor: c.bannerConfig?.titleColor || "#5B21B6",
  //         accentColor: c.bannerConfig?.buttonColor || "#ea580c",
  //         config: c.bannerConfig,
  //       }));
  //       setAdBanners(mapped);
  //     } catch (e) {
  //       console.warn("Failed to fetch ad banners", e);
  //       setAdBanners([]);
  //     }
  //   };
  //   fetchBanners();
  // }, [coordinates?.lat, coordinates?.lng, locationName]);

  // --- 2. Initial Location logic (Fallback if no saved location) ---
  // --- 2. Initial Location logic (Priority: Last Selected -> Last Known -> Current) ---
  useEffect(() => {
    (async () => {
      // If we already have a location from service, skip
      if (locationService.getCurrentLocation()) return;

      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission denied", "Allow location access to find nearby stores.");
        return;
      }

      // 1. Try to get LAST SELECTED location from backend (Persistence)
      try {
        const recents = await locationService.getRecentLocations();
        if (recents && recents.length > 0) {
          // Use the most recent one (index 0)
          const lastSelected = recents[0];
          locationService.setCurrentLocation(lastSelected);
          // The subscription above will update the UI, so we can stop here
          return;
        }
      } catch (e) {
        console.warn("Failed to load recent location", e);
      }

      // 2. Fallback: Fast GPS (Last Known)
      let location = await Location.getLastKnownPositionAsync({});

      if (!location) {
        // 3. Fallback: Fresh GPS
        location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      }

      if (location) {
        // Reverse Geocode
        const reverse = await Location.reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude
        });

        let addressName = "Current Location";
        if (reverse && reverse.length > 0) {
          const r = reverse[0];
          addressName = [r.street, r.district, r.city, r.region].filter(Boolean).join(", ");
        }

        const initialAddr = {
          id: "curr",
          type: "Other" as any,
          label: "Current Location",
          address: addressName,
          lat: location.coords.latitude,
          lng: location.coords.longitude
        };

        locationService.setCurrentLocation(initialAddr);
      }
    })();
  }, []);

  // --- 3. Fetch Nearby Stations (Static, ignores search query) ---
  const fetchingStationsRef = useRef(false);
  const lastCoordinatesRef = useRef<string | null>(null);
  const fetchTimeoutRef = useRef<any | null>(null);

  // Only fetch when coordinates change (or initial load). Use pull-to-refresh to refresh manually.
  useEffect(() => {
    if (!coordinates) return;

    // Clear any pending fetch
    if (fetchTimeoutRef.current) {
      clearTimeout(fetchTimeoutRef.current);
    }

    // Create a stable key from coordinates to prevent unnecessary re-fetches
    const coordKey = `${coordinates.lat.toFixed(6)}_${coordinates.lng.toFixed(6)}`;

    // Skip if already fetching or same coordinates (avoid refetch on every navigation/focus)
    if (fetchingStationsRef.current || lastCoordinatesRef.current === coordKey) {
      return;
    }

    // Debounce the fetch to prevent rapid successive calls
    fetchTimeoutRef.current = setTimeout(async () => {
      if (fetchingStationsRef.current || lastCoordinatesRef.current === coordKey) {
        return;
      }

      const fetchStations = async () => {
        fetchingStationsRef.current = true;
        lastCoordinatesRef.current = coordKey;
        setIsStationLoading(true);

        try {
          const nearby = await storeService.getNearestStores({
            lat: coordinates.lat,
            lng: coordinates.lng,
            radius: 100000,
            limit: 20
          });

          const mapped: StationSuggestion[] = nearby.map(s => ({
            id: s._id,
            name: s.name,
            location: s.location,
            distance: s._distanceText || "Nearby",
            time: formatDuration(s._durationText),
            rating: typeof s.rating === 'object' && s.rating?.avg ? s.rating.avg : (typeof s.rating === 'number' ? s.rating : 0),
            reviews: typeof s.rating === 'object' && s.rating?.count ? s.rating.count : 0,
            openNow: s.status === "active",
            address: s.location?.address || (s as any).address,
            category: s.category,
            description: s.description,
            verified: s.verified,
            status: s.status,
            categoryId: (s as any).categoryId || s.category,
            categories: s.categories || [],
            image: (Array.isArray((s as any).photos) && (s as any).photos.length > 0 ? (s as any).photos[0] : ((s as any).imageUrl || (s as any).image)),
            gasStationPrice: (s as any).effectiveGasStationPrice ?? (s as any).gasStationPrice,
            gasStationPriceUnit: (s as any).gasStationPriceUnit === "GALLON" ? "GALLON" : "LTR",
            effectiveGasStationPrices: (s as any).effectiveGasStationPrices,
          }));
          setStations(mapped);
        } catch (err: any) {
          // Only log non-network errors to avoid spam
          const isNetworkError = err?.message === "Network Error" || err?.code === "ERR_NETWORK";
          if (!isNetworkError) {
            console.error("Failed to fetch stations:", err);
          }
          // Reset lastCoordinatesRef on error so it can retry on next location change
          // But only if it's not a network error (network errors should retry)
          if (!isNetworkError) {
            lastCoordinatesRef.current = null;
          }
        } finally {
          setIsStationLoading(false);
          setIsLoading(false);
          setHasInitiallyLoaded(true);
          fetchingStationsRef.current = false;
        }
      };
      fetchStationsRef.current = fetchStations;

      await fetchStations();
    }, 500); // 500ms debounce

    return () => {
      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
      }
    };
  }, [coordinates?.lat, coordinates?.lng]);


  // Helper to update location state
  const handleLocationUpdate = (lat: number, lng: number, name: string) => {
    setCoordinates({ lat, lng });
    setLocationName(name);
  };

  const handleLocationSelect = async (selection: string | any) => {
    // If string "Current Location"
    if (selection === "Current Location") {
      setIsLoading(true);
      try {
        const loc = await Location.getCurrentPositionAsync({});
        const place = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude
        });
        let city = "Current Location";
        if (place && place.length > 0) {
          city = `${place[0].city}, ${place[0].isoCountryCode}`;
        }
        handleLocationUpdate(loc.coords.latitude, loc.coords.longitude, city);
      } catch (e) {
        Alert.alert("Error", "Could not fetch current location");
      }
      setIsLoading(false);
    }
    // If it's a string from modal (City Name)
    else if (typeof selection === 'string') {
      try {
        setIsLoading(true);
        const geocoded = await Location.geocodeAsync(selection);
        if (geocoded && geocoded.length > 0) {
          handleLocationUpdate(geocoded[0].latitude, geocoded[0].longitude, selection);
        } else {
          // Just set name if geocode fails
          setLocationName(selection);
        }
      } catch (e) {
        console.warn("Geocoding failed", e);
        setLocationName(selection);
      }
      setIsLoading(false);
    }
  };

  // Button text/icon color: use campaign's buttonTextColor, or contrast with button background so it's always visible
  const getButtonLabelColor = (accentColor: string, configButtonTextColor?: string) => {
    if (configButtonTextColor) return configButtonTextColor;
    const hex = (accentColor || "").replace(/^#/, "");
    if (hex.length !== 6 && hex.length !== 3) return "#FFFFFF";
    const r = hex.length === 6 ? parseInt(hex.slice(0, 2), 16) : parseInt(hex[0] + hex[0], 16);
    const g = hex.length === 6 ? parseInt(hex.slice(2, 4), 16) : parseInt(hex[1] + hex[1], 16);
    const b = hex.length === 6 ? parseInt(hex.slice(4, 6), 16) : parseInt(hex[2] + hex[2], 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? "#1E293B" : "#FFFFFF";
  };

  // Darken hex color by a factor (0–1) for gradient end
  const darkenHex = (hex: string, factor: number) => {
    const h = (hex || "").replace(/^#/, "");
    if (h.length !== 6 && h.length !== 3) return hex;
    const r = h.length === 6 ? parseInt(h.slice(0, 2), 16) : parseInt(h[0] + h[0], 16);
    const g = h.length === 6 ? parseInt(h.slice(2, 4), 16) : parseInt(h[1] + h[1], 16);
    const b = h.length === 6 ? parseInt(h.slice(4, 6), 16) : parseInt(h[2] + h[2], 16);
    const dr = Math.max(0, Math.round(r * (1 - factor)));
    const dg = Math.max(0, Math.round(g * (1 - factor)));
    const db = Math.max(0, Math.round(b * (1 - factor)));
    return `#${dr.toString(16).padStart(2, "0")}${dg.toString(16).padStart(2, "0")}${db.toString(16).padStart(2, "0")}`;
  };

  const AdBanner = () => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const scrollViewRef = useRef<ScrollView>(null);

    const bannerWidth = width - 40;
    const bannerSpacing = 16;
    const snapInterval = bannerWidth + bannerSpacing;

    const handleScroll = (event: any) => {
      const contentOffsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(contentOffsetX / snapInterval);
      setCurrentIndex(index);
    };

    return (
      <View style={styles.bannerWrapper}>
        <ScrollView
          ref={scrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.bannerContainer}
          contentContainerStyle={styles.bannerContent}
          pagingEnabled
          onScroll={handleScroll}
          scrollEventThrottle={16}
          snapToInterval={snapInterval}
          decelerationRate="fast"
        >
          {adBanners.map((banner) => {
            const gradientEnd = darkenHex(banner.color, 0.14);
            return (
              <View key={banner.id} style={styles.adBannerOuter}>
                <LinearGradient
                  colors={[banner.color, gradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.adBanner}
                >
                  <View style={styles.adContent}>
                    <View style={styles.adTextContainer}>
                      <Text
                        style={[styles.adTitle, { color: banner.textColor }]}
                        numberOfLines={2}
                        ellipsizeMode="tail"
                      >
                        {banner.title}
                      </Text>
                      {banner.description ? (
                        <Text
                          style={[styles.adDescription, { color: banner.textColor }]}
                          numberOfLines={2}
                          ellipsizeMode="tail"
                        >
                          {banner.description}
                        </Text>
                      ) : null}
                    </View>

                    <TouchableOpacity
                      style={[styles.adButton, { backgroundColor: banner.accentColor }]}
                      activeOpacity={0.88}
                      onPress={() => {
                        const url = banner.config?.buttonLink;
                        if (url && typeof url === "string" && (url.startsWith("http://") || url.startsWith("https://"))) {
                          Linking.openURL(url).catch(() => {});
                        }
                      }}
                    >
                      <View style={styles.adButtonTextWrap}>
                        <Text
                          style={[
                            styles.adButtonText,
                            { color: getButtonLabelColor(banner.accentColor, banner.config?.buttonTextColor) },
                          ]}
                        >
                          {banner.config?.buttonText ?? "Shop Now"}
                        </Text>
                      </View>
                      <ArrowRight
                        size={16}
                        color={getButtonLabelColor(banner.accentColor, banner.config?.buttonTextColor)}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Decorative glass orbs */}
                  <View style={styles.adDecoration} pointerEvents="none">
                    <View style={[styles.glassCircleSmall, { backgroundColor: banner.accentColor }]} />
                    <View style={[styles.glassCircleLarge, { backgroundColor: banner.accentColor }]} />
                    <View style={[styles.glassCircleAccent, { backgroundColor: banner.textColor }]} />
                    <View style={[styles.glassCircleTiny, { backgroundColor: banner.textColor }]} />
                  </View>
                </LinearGradient>
              </View>
            );
          })}
        </ScrollView>

        {/* Page indicators */}
        {adBanners.length > 1 && (
          <View style={styles.bannerIndicators}>
            {adBanners.map((_, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => {
                  scrollViewRef.current?.scrollTo({
                    x: index * (bannerWidth + bannerSpacing),
                    animated: true,
                  });
                }}
                activeOpacity={0.7}
                style={styles.bannerDotTouchable}
              >
                <View
                  style={[
                    styles.bannerDot,
                    currentIndex === index && styles.bannerDotActive,
                  ]}
                />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  };

  // Helper: map string to Lucide Icon
  const getCategoryIcon = (iconName: string) => {
    if (!iconName) return Grid;

    // 1. Direct match in map
    if (ICON_MAP[iconName]) return ICON_MAP[iconName];

    // 2. Case-insensitive match?
    // No, let's just stick to string name logic as fallback
    const lower = iconName.toLowerCase();
    if (lower.includes('food')) return Utensils;
    if (lower.includes('tech')) return Smartphone;
    if (lower.includes('fashion') || lower.includes('cloth')) return Shirt;
    if (lower.includes('home')) return Home;
    if (lower.includes('cafe') || lower.includes('coffee')) return Coffee;
    return Grid;
  };

  const CategoryPill = ({ item, isSelected, onPress }: any) => {
    // Dynamic Icon
    let IconComponent = Grid;

    // Check if item.icon is valid string in our map
    if (item.icon && typeof item.icon === 'string' && ICON_MAP[item.icon]) {
      IconComponent = ICON_MAP[item.icon];
    }
    // Or if it was already a component (legacy check)
    else if (item.icon && typeof item.icon !== 'string') {
      IconComponent = item.icon;
    }
    else {
      // Fallback
      IconComponent = getCategoryIcon(item.name);
    }

    return (
      <TouchableOpacity
        style={[
          styles.categoryPill,
          isSelected && styles.categoryPillSelected,
        ]}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <IconComponent
          size={20}
          color={isSelected ? "#FFFFFF" : "#64748B"}
          strokeWidth={2}
        />
        <Text
          style={[
            styles.categoryPillText,
            isSelected && { color: "#FFFFFF" }
          ]}
        >
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  };

  // Animated Category Filter Pill Component
  const AnimatedCategoryFilterPill = memo(({ category, isSelected, onPress, getCategoryIcon, ICON_MAP }: any) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const IconComponent = category.icon && typeof category.icon === 'string' && ICON_MAP[category.icon]
      ? ICON_MAP[category.icon]
      : getCategoryIcon(category.name);

    const handlePress = () => {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
      onPress();
    };

    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={[
            styles.categoryFilterPill,
            isSelected && styles.categoryFilterPillSelected,
          ]}
          onPress={handlePress}
          activeOpacity={0.8}
        >
          <IconComponent
            size={18}
            color={isSelected ? "#FFFFFF" : "#64748B"}
            strokeWidth={2}
          />
          <Text
            style={[
              styles.categoryFilterText,
              isSelected && { color: "#FFFFFF" }
            ]}
          >
            {category.name}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    );
  });

  // Animated All Filter Pill Component
  const AnimatedAllFilterPill = memo(({ isSelected, onPress }: any) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handlePress = () => {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
      onPress();
    };

    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          style={[
            styles.categoryFilterPill,
            styles.categoryFilterPillAll,
            isSelected && styles.categoryFilterPillSelected,
          ]}
          onPress={handlePress}
          activeOpacity={0.8}
        >
          <Grid size={18} color={isSelected ? "#FFFFFF" : "#64748B"} strokeWidth={2} />
          <Text
            style={[
              styles.categoryFilterText,
              isSelected && { color: "#FFFFFF" }
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
      </Animated.View>
    );
  });

  // Professional Skeleton Loader Component - Matches exact StationCard layout
  const SkeletonCard = () => {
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

    // Smooth shimmer effect with gradient-like animation
    const shimmerTranslateX = shimmerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [-200, 200],
    });

    const shimmerOpacity = shimmerAnim.interpolate({
      inputRange: [0, 0.3, 0.5, 0.7, 1],
      outputRange: [0.3, 0.6, 0.9, 0.6, 0.3],
    });

    return (
      <View style={styles.stationCard}>
        {/* Top Section: Icon | Info | Actions - Exact match */}
        <View style={styles.cardHeader}>
          {/* Left Icon Box - 60x60 */}
          <View style={[styles.iconBox, styles.skeletonBox]}>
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

          {/* Middle Info */}
          <View style={styles.cardInfo}>
            {/* Title Row */}
            <View style={styles.cardTitleRow}>
              <View style={styles.skeletonLineContainer}>
                <View style={[styles.skeletonLine, styles.skeletonTitle]} />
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
            </View>

            {/* Badge Row */}
            <View style={styles.badgeRow}>
              <View style={[styles.skeletonBadge, styles.skeletonCategoryBadge]}>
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
              <View style={[styles.skeletonBadge, styles.skeletonOpenBadge]}>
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
            </View>
          </View>

          {/* Right Actions - Navigation Button */}
          <View style={styles.cardActions}>
            <View style={[styles.actionBtnNav, styles.skeletonButton]}>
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
          </View>
        </View>

        {/* Bottom Metrics Section - Exact match with 3 columns */}
        <View style={styles.metricsContainer}>
          {/* Distance Column */}
          <View style={styles.metricCol}>
            <View style={[styles.metricIconBoxDistance, styles.skeletonMetricIcon]}>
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
            <View>
              <View style={styles.skeletonLineContainer}>
                <View style={[styles.skeletonLine, styles.skeletonMetricValue]} />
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
              <View style={styles.skeletonLineContainer}>
                <View style={[styles.skeletonLine, styles.skeletonMetricLabel]} />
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
            </View>
          </View>

          <View style={styles.vertLine} />

          {/* Duration Column */}
          <View style={styles.metricCol}>
            <View style={[styles.metricIconBoxDuration, styles.skeletonMetricIcon]}>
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
            <View>
              <View style={styles.skeletonLineContainer}>
                <View style={[styles.skeletonLine, styles.skeletonMetricValue]} />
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
              <View style={styles.skeletonLineContainer}>
                <View style={[styles.skeletonLine, styles.skeletonMetricLabel]} />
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
            </View>
          </View>

          <View style={styles.vertLine} />

          {/* Rating Column */}
          <View style={styles.metricCol}>
            <View style={[styles.metricIconBoxRating, styles.skeletonMetricIcon]}>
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
            <View>
              <View style={styles.skeletonLineContainer}>
                <View style={[styles.skeletonLine, styles.skeletonMetricValue]} />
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
              <View style={styles.skeletonLineContainer}>
                <View style={[styles.skeletonLine, styles.skeletonMetricLabel]} />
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
            </View>
          </View>
        </View>
      </View>
    );
  };

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Show skeleton loader instead of spinner
  // if (!hasInitiallyLoaded || (isLoading && stations.length === 0)) {
  //   return (
  //     <View style={styles.initialLoadingContainer}>
  //       <StatusBar barStyle="light-content" backgroundColor="#FFFFFF" />
  //       <View style={styles.loadingCard}>
  //         <Animated.View 
  //           style={[
  //             styles.loaderContainer,
  //             { transform: [{ rotate }] }
  //           ]}
  //         >
  //           <View style={styles.loaderCircle} />
  //         </Animated.View>
  //         <Text style={styles.loadingText}>Loading</Text>
  //       </View>
  //     </View>
  //   );
  // }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      {/* No overlay - skeleton loaders show in place */}

      {/* Header - personalized */}
      <View style={[styles.header, { backgroundColor: '#166534' }]}>
        {/* Decorative background circles */}
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }} pointerEvents="none">
          <View style={styles.headerDecorCircle1} />
          <View style={styles.headerDecorCircle2} />
        </View>

        {/* Top row: greeting + notification */}
        <View style={styles.headerTopRow}>
          <View style={styles.headerGreetingBlock}>
            <Text style={styles.greetingName} numberOfLines={1}>
              {getGreeting()}{user?.name ? `, ${user.name.split(' ')[0]}` : '!'}
            </Text>
            <Text style={styles.greetingLabel}>Discover stores around you</Text>
          </View>
          <TouchableOpacity
            style={styles.notificationButton}
            onPress={() => (navigation as any).navigate("alerts")}
          >
            <Bell size={20} color="#FFFFFF" strokeWidth={2} />
            {unreadNotificationCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Bottom row: location selector pill */}
        <TouchableOpacity
          style={styles.locationSelector}
          onPress={() => navigation.navigate("location-select")}
        >
          <View style={styles.locationIconBg}>
            <MapPin size={20} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.locationLabel}>{locationLabel}</Text>
            <Text style={styles.locationValue} numberOfLines={1}>
              {locationName}
            </Text>
          </View>
          <ChevronDown size={16} color="rgba(255,255,255,0.7)" />
        </TouchableOpacity>
      </View>

      {/* Search Bar - Fixed at top */}
      <View style={styles.searchWrapper}>
        <TouchableOpacity
          style={styles.searchBar}
          activeOpacity={0.95}
          onPress={() => navigation.navigate("search-screen")}
        >
          <SearchIcon size={22} color="#166534" />
          <Text style={styles.searchPlaceholder}>Search for store, products...</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              // Refresh stores
              if (coordinates) {
                setIsStationLoading(true);
                try {
                  const nearby = await storeService.getNearestStores({
                    lat: coordinates.lat,
                    lng: coordinates.lng,
                    radius: 100000,
                    limit: 20
                  });

                  const mapped: StationSuggestion[] = nearby.map(s => ({
                    id: s._id,
                    name: s.name,
                    location: s.location,
                    distance: s._distanceText || "Nearby",
                    time: formatDuration(s._durationText),
                    rating: typeof s.rating === 'object' && s.rating?.avg ? s.rating.avg : (typeof s.rating === 'number' ? s.rating : 0),
                    reviews: typeof s.rating === 'object' && s.rating?.count ? s.rating.count : 0,
                    openNow: s.status === "active",
                    address: s.location?.address || (s as any).address,
                    category: s.category,
                    description: s.description,
                    verified: s.verified,
                    status: s.status,
                    categoryId: (s as any).categoryId || s.category,
                    categories: s.categories || [],
                    image: (Array.isArray((s as any).photos) && (s as any).photos.length > 0 ? (s as any).photos[0] : ((s as any).imageUrl || (s as any).image)),
                    gasStationPrice: (s as any).effectiveGasStationPrice ?? (s as any).gasStationPrice,
                    gasStationPriceUnit: (s as any).gasStationPriceUnit === "GALLON" ? "GALLON" : "LTR",
                    effectiveGasStationPrices: (s as any).effectiveGasStationPrices,
                  }));
                  setStations(mapped);
                } catch (err) {
                  console.error("Failed to refresh stations:", err);
                } finally {
                  setIsStationLoading(false);
                }
              }
              setRefreshing(false);
            }}
            colors={["#166534"]}
            tintColor="#166534"
            progressBackgroundColor="#FFFFFF"
          />
        }
      >
        {/* Hardcoded banner carousel (2 slides, proper resolution) */}
        <HardcodedBanner />

        {/* Nearby Stores Section */}
        <View style={styles.stationsGrid}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleContainer}>
              <Text style={styles.sectionTitle}>Nearby Stores</Text>
              {(() => {
                const filteredStations = selectedCategories.length > 0
                  ? displayedStations.filter(station => {
                    const stationCategoryId = (station as any).categoryId;
                    return selectedCategories.some(catId => {
                      const catName = displayedCategories.find(c => c._id === catId)?.name;
                      return (
                        stationCategoryId === catId ||
                        station.category === catName ||
                        (station.categories && catName && station.categories.includes(catName))
                      );
                    });
                  })
                  : displayedStations;
                return selectedCategories.length > 0 && filteredStations.length > 0 ? (
                  <View style={styles.storeCountBadge}>
                    <Text style={styles.storeCountText}>{filteredStations.length}</Text>
                  </View>
                ) : null;
              })()}
            </View>
            <TouchableOpacity style={styles.seeAllButton} onPress={() => navigation.navigate("map-location", { mode: 'stores' })}>
              <Text style={styles.seeAllText}>View on Map</Text>
              <Map size={16} color="#166534" />
            </TouchableOpacity>
          </View>

          {/* Category Filter */}
          {displayedCategories.length > 0 && (
            <View style={styles.categoryFilterContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryFilterScroll}
                bounces={false}
              >
                {/* All Option */}
                <AnimatedAllFilterPill
                  isSelected={selectedCategories.length === 0}
                  onPress={() => setSelectedCategories([])}
                />

                {displayedCategories.map((category) => {
                  if (!category._id) return null;
                  const isSelected = selectedCategories.includes(category._id);
                  return (
                    <AnimatedCategoryFilterPill
                      key={category._id}
                      category={category}
                      isSelected={isSelected}
                      onPress={() => {
                        if (!category._id) return;
                        if (isSelected) {
                          setSelectedCategories(selectedCategories.filter(id => id !== category._id));
                        } else {
                          setSelectedCategories([...selectedCategories, category._id]);
                        }
                      }}
                      getCategoryIcon={getCategoryIcon}
                      ICON_MAP={ICON_MAP}
                    />
                  );
                })}
                {selectedCategories.length > 0 && (
                  <TouchableOpacity
                    style={styles.clearFilterButton}
                    onPress={() => setSelectedCategories([])}
                    activeOpacity={0.8}
                  >
                    <X size={16} color="#166534" />
                    <Text style={styles.clearFilterText}>Clear</Text>
                    <View style={styles.filterBadge}>
                      <Text style={styles.filterBadgeText}>{selectedCategories.length}</Text>
                    </View>
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>
          )}

          {isStationLoading ? (
            // Show skeleton loaders while loading
            [1, 2, 3].map((i) => <SkeletonCard key={i} />)
          ) : (() => {
            // Filter stations based on selected categories
            const filteredStations = selectedCategories.length > 0
              ? displayedStations.filter(station => {
                const stationCategoryId = (station as any).categoryId;
                return selectedCategories.some(catId => {
                  const catName = displayedCategories.find(c => c._id === catId)?.name;
                  return (
                    stationCategoryId === catId ||
                    station.category === catName ||
                    (station.categories && catName && station.categories.includes(catName))
                  );
                });
              })
              : displayedStations;

            if (filteredStations.length > 0) {
              return filteredStations.map((station) => (
                <StationCard key={station.id} station={station} navigation={navigation} onRefreshStations={() => fetchStationsRef.current?.()} />
              ));
            } else if (displayedStations.length > 0) {
              return (
                <View style={styles.emptyState}>
                  <View style={styles.emptyStateIconContainer}>
                    <FilterX size={64} color="#166534" strokeWidth={1.5} />
                  </View>
                  <Text style={styles.emptyStateTitle}>No matches found</Text>
                  <Text style={styles.emptyStateText}>
                    Try adjusting your category filters to see more stores.
                  </Text>
                  <TouchableOpacity
                    style={styles.emptyStateButton}
                    onPress={() => setSelectedCategories([])}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.emptyStateButtonText}>Clear Filters</Text>
                  </TouchableOpacity>
                </View>
              );
            } else {
              return (
                <View style={styles.emptyState}>
                  <View style={styles.emptyStateIconContainer}>
                    <Store size={64} color="#166534" strokeWidth={1.5} />
                  </View>
                  <Text style={styles.emptyStateTitle}>No stores nearby</Text>
                  <Text style={styles.emptyStateText}>
                    We couldn't find any stores in your area. Try changing your location or check back later.
                  </Text>
                  <TouchableOpacity
                    style={styles.emptyStateButton}
                    onPress={() => navigation.navigate("location-select")}
                    activeOpacity={0.8}
                  >
                    <MapPin size={18} color="#FFFFFF" />
                    <Text style={styles.emptyStateButtonText}>Change Location</Text>
                  </TouchableOpacity>
                </View>
              );
            }
          })()}
        </View>
      </ScrollView>

      {/* Google AdMob Banner at bottom (only in dev/prod builds; hidden in Expo Go) */}
      <AdMobBannerSlot />

      <LocationModal
        isVisible={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onSelect={handleLocationSelect}
      />
    </View>
  );
}