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
  Keyboard,
  Pressable,
  StyleSheet,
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
  Sparkles,
  ShoppingBasket,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import * as Location from "expo-location";
import { styles } from "./styles";
import { LocationModal } from "./LocationModal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { categoryService, storeService, locationService, adCampaignService, notificationService, session } from "../../services";
import { formatDuration } from "../../utils/formatters";
import { filterCategoriesForUser, filterStationsForUser } from "../../services/ageRestriction";
import { ICategory } from "@adipeli/shared-types/src/category";
import { StationSuggestion } from "../../services/search";
import { Image, type ImageStyle } from "react-native";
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

const DASHBOARD_WEEK_DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
type OpeningHoursEntry = { day: string; isClosed?: boolean; is24hr?: boolean; open?: string; close?: string };

function getDashboardTodayEntry(openingHours: OpeningHoursEntry[] | undefined): OpeningHoursEntry | undefined {
  if (!Array.isArray(openingHours) || openingHours.length === 0) return undefined;
  const today = DASHBOARD_WEEK_DAYS[new Date().getDay()];
  return openingHours.find((e) => String(e.day).toLowerCase().trim() === today);
}

function computeOpenNow(openingHours: OpeningHoursEntry[] | undefined): boolean {
  const entry = getDashboardTodayEntry(openingHours);
  if (!entry) return false;
  if (entry.isClosed === true) return false;
  if (entry.is24hr === true) return true;
  const open = entry.open;
  const close = entry.close;
  if (!open || !close) return false;
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = open.split(":").map(Number);
  const [ch, cm] = close.split(":").map(Number);
  const openMins = (oh || 0) * 60 + (om || 0);
  const closeMins = (ch || 0) * 60 + (cm || 0);
  if (closeMins > openMins) return currentMins >= openMins && currentMins < closeMins;
  return currentMins >= openMins || currentMins < closeMins;
}

function isGasStationStation(station: StationSuggestion): boolean {
  const cats = (station as any).categories || ((station as any).category ? [(station as any).category] : []);
  const normalized = (c: string) => String(c).toLowerCase().replace(/_/g, " ").trim();
  return cats.some((c: string) => {
    const n = normalized(c);
    return n === "gas station" || n === "gas" || n === "fuel" || n === "petrol" || n.includes("gas station");
  });
}

/** Parse raw digit input into gas price string. Max 1 int + 2 frac (same as cart-sync). */
function parseGasPriceFromDigits(input: string): string {
  const digits = input.replace(/\D/g, "").slice(0, 3);
  if (!digits) return "";
  if (digits.length <= 1) return digits;
  const intPart = digits.slice(0, 1);
  const fracPart = digits.slice(1).slice(0, 2);
  return `${intPart}.${fracPart}`;
}

// Defined outside the parent so React never treats it as a new component type on re-render
const StationCard = memo(({ station, navigation, onRefreshStations }: { station: StationSuggestion; navigation: any; onRefreshStations?: () => void }) => {
  const prices = (station as any).effectiveGasStationPrices;
  const fmt = (v: number | null | undefined) =>
    (v != null && Number.isFinite(v)) ? Number(v).toFixed(2) : "";
  const [showGasModal, setShowGasModal] = useState(false);
  const [editRegularCash, setEditRegularCash] = useState(() => fmt(prices?.regularCash));
  const [editRegularCredit, setEditRegularCredit] = useState(() => fmt(prices?.regularCredit));
  const [editMidgradeCash, setEditMidgradeCash] = useState(() => fmt(prices?.midgradeCash));
  const [editMidgradeCredit, setEditMidgradeCredit] = useState(() => fmt(prices?.midgradeCredit));
  const [editDieselCash, setEditDieselCash] = useState(() => fmt(prices?.dieselCash));
  const [editDieselCredit, setEditDieselCredit] = useState(() => fmt(prices?.dieselCredit));
  const [submittingPrice, setSubmittingPrice] = useState(false);
  const [gasPriceKeyboardInset, setGasPriceKeyboardInset] = useState(0);
  const insets = useSafeAreaInsets();
  const unitLabel = (station as any).gasStationPriceUnit === "GALLON" ? "gal" : "L";

  React.useEffect(() => {
    const p = (station as any).effectiveGasStationPrices;
    setEditRegularCash(fmt(p?.regularCash));
    setEditRegularCredit(fmt(p?.regularCredit));
    setEditMidgradeCash(fmt(p?.midgradeCash));
    setEditMidgradeCredit(fmt(p?.midgradeCredit));
    setEditDieselCash(fmt(p?.dieselCash));
    setEditDieselCredit(fmt(p?.dieselCredit));
  }, [(station as any).effectiveGasStationPrices]);

  React.useEffect(() => {
    if (!showGasModal) {
      setGasPriceKeyboardInset(0);
      return;
    }
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const onShow = Keyboard.addListener(showEvent, (e) => {
      setGasPriceKeyboardInset(e.endCoordinates.height);
    });
    const onHide = Keyboard.addListener(hideEvent, () => {
      setGasPriceKeyboardInset(0);
    });
    return () => {
      onShow.remove();
      onHide.remove();
    };
  }, [showGasModal]);

  const handleUpdateGasPrices = async () => {
    const toNum = (s: string) => { const n = parseFloat((s ?? "").trim()); return Number.isFinite(n) && n >= 0 ? n : undefined; };
    const r = toNum(editRegularCash);
    const rc = toNum(editRegularCredit);
    const m = toNum(editMidgradeCash);
    const mc = toNum(editMidgradeCredit);
    const d = toNum(editDieselCash);
    const dc = toNum(editDieselCredit);
    const hasAny = r != null || rc != null || m != null || mc != null || d != null || dc != null;
    if (!hasAny) return;
    setSubmittingPrice(true);
    try {
      const bestPrice = r ?? rc ?? m ?? mc ?? d ?? dc ?? 0;
      await storeService.reportGasStationPrice(station.id, {
        price: bestPrice,
        ...(r != null && { regularCash: r }),
        ...(rc != null && { regularCredit: rc }),
        ...(m != null && { midgradeCash: m }),
        ...(mc != null && { midgradeCredit: mc }),
        ...(d != null && { dieselCash: d }),
        ...(dc != null && { dieselCredit: dc }),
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
  const effectiveSingle = (station as any).effectiveGasStationPrice != null && !isNaN(Number((station as any).effectiveGasStationPrice)) ? Number((station as any).effectiveGasStationPrice) : null;
  // Determine the display price for the card (regular > midgrade > diesel > effective > fallback)
  const displayPrice = isGas
    ? (prices?.regularCash ?? prices?.midgradeCash ?? prices?.dieselCash ?? prices?.regularCredit ?? effectiveSingle ?? gasStationFallback)
    : (effectiveSingle ?? gasStationFallback);

  return (
    <>
      <TouchableOpacity
        style={styles.stationCard}
        activeOpacity={0.93}
        onPress={() => navigation.navigate("station-profile", { stationId: station.id })}
      >
        {/* Diagonal offer ribbon – top-right corner for streak partners */}
        {(station as any).isStreakPartner ? (
          <View style={styles.offerRibbonWrap} pointerEvents="none">
            <LinearGradient
              colors={["#1C1917", "#422006", "#B45309", "#D97706"]}
              locations={[0, 0.35, 0.72, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.offerRibbon}
            >
              <View style={styles.offerRibbonInner}>
                <Coffee size={12} color="#FEF3C7" strokeWidth={2.5} />
                <Text style={styles.offerRibbonText} numberOfLines={1}>
                  FREE COFFEE
                </Text>
              </View>
            </LinearGradient>
          </View>
        ) : null}

        {/* Card Header: Icon | Info | Navigate CTA */}
        <View style={styles.cardHeader}>
          {/* Store logo / icon with live status dot */}
          <View style={styles.iconBoxContainer}>
            <View style={[styles.iconBox, station.image && { padding: 0, overflow: 'hidden' }]}>
              {(() => {
                const imageUrl = station.image ? resolveImageUrl(station.image) : null;
                const isValidImageUrl = imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('file'));
                return isValidImageUrl ? (
                  <Image source={{ uri: imageUrl }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                ) : (
                  <MapPin size={26} color="#166534" strokeWidth={2.5} />
                );
              })()}
            </View>
            <View style={[styles.statusDotOverlay, { backgroundColor: station.openNow ? "#10B981" : "#EF4444" }]} />
          </View>

          {/* Store name, status, categories, address */}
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
            {station.address ? (
              <Text style={styles.cardAddressText} numberOfLines={1}>
                {typeof station.address === "string"
                  ? station.address
                  : [station.address?.street, station.address?.streetAddress, (station.address as any)?.address, station.address?.city, station.address?.zip].filter(Boolean).join(", ")}
              </Text>
            ) : null}
          </View>

          {/* Gas price badge — right side of header */}
          {displayPrice != null && (
            <TouchableOpacity
              style={styles.cardGasPriceBadge}
              activeOpacity={isGas ? 0.75 : 1}
              onPress={(e) => {
                if (isGas) {
                  e.stopPropagation();
                  setShowGasModal(true);
                }
              }}
            >
              <Text style={styles.cardGasPriceValue}>${Number(displayPrice).toFixed(2)}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                <Text style={styles.cardGasPriceUnit}>Reg/{unitLabel}</Text>
                {isGas && <ChevronDown size={10} color="#94A3B8" strokeWidth={2.5} />}
              </View>
            </TouchableOpacity>
          )}

        </View>

        {/* Bottom Metrics strip: Distance | Drive | Rating */}
        <View style={styles.metricsContainer}>
          <View style={styles.metricCol}>
            <View style={styles.metricIconBoxDistance}>
              <MapPin size={14} color="#6366F1" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.metricValue} numberOfLines={1}>{station.distance || "–"}</Text>
              <Text style={styles.metricLabel} numberOfLines={1}>Distance</Text>
            </View>
          </View>

          <View style={styles.vertLine} />

          <View style={styles.metricCol}>
            <View style={styles.metricIconBoxDuration}>
              <Clock size={14} color="#06B6D4" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.metricValue} numberOfLines={1}>{station.time || "–"}</Text>
              <Text style={styles.metricLabel} numberOfLines={1}>Drive</Text>
            </View>
          </View>

          <View style={styles.vertLine} />

          <View style={styles.metricCol}>
            <View style={styles.metricIconBoxRating}>
              <Star size={14} color="#F59E0B" fill="#F59E0B" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.metricValue} numberOfLines={1}>
                {station.rating ? station.rating : "–"}
              </Text>
              <Text style={styles.metricLabel} numberOfLines={1}>
                {station.reviews ? `${station.reviews}` : "No reviews"}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>

      {/* Gas price — same bottom sheet + keyboard behavior as StationProfile */}
      {isGas && (
        <Modal
          visible={showGasModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowGasModal(false)}
          statusBarTranslucent
        >
          <View style={styles.gasPriceSheetRoot}>
            <Pressable
              style={styles.gasPriceSheetBackdrop}
              onPress={() => setShowGasModal(false)}
              accessibilityLabel="Dismiss fuel prices"
            />
            <View style={[styles.gasPriceSheetKav, { marginBottom: gasPriceKeyboardInset }]}>
              <View style={styles.gasPriceSheetCard}>
                <View style={styles.gasPriceSheetCardInner}>
                  <View style={styles.hoursSheetGrabber} />
                  <View style={styles.gasPriceSheetHeader}>
                    <View style={styles.gasPriceSheetHeaderLeft}>
                      <View style={styles.hoursSheetIconCircle}>
                        <Fuel size={22} color="#166534" strokeWidth={2.2} />
                      </View>
                      <View style={styles.gasPriceSheetHeaderText}>
                        <Text style={styles.gasPriceSheetTitle}>Fuel prices</Text>
                        <Text style={styles.gasPriceSheetSubtitle} numberOfLines={2}>
                          {station.name}
                        </Text>
                        <Text style={styles.gasPriceSheetMeta}>Cash & credit · per {unitLabel}</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.hoursSheetCloseBtn}
                      onPress={() => setShowGasModal(false)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      accessibilityLabel="Close"
                    >
                      <X size={20} color="#64748B" strokeWidth={2.2} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.gasPriceSheetHeaderDivider} />
                  <ScrollView
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="interactive"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={[
                      styles.gasPriceSheetScrollContent,
                      {
                        paddingBottom:
                          16 +
                          Math.max(insets.bottom, Platform.OS === "android" ? 12 : 0) +
                          (gasPriceKeyboardInset > 0 ? 8 : 0),
                      },
                    ]}
                  >
                    {[
                      { label: "Regular", cash: editRegularCash, setCash: setEditRegularCash, credit: editRegularCredit, setCredit: setEditRegularCredit, color: "#166534", bg: "#DCFCE7" },
                      { label: "Midgrade", cash: editMidgradeCash, setCash: setEditMidgradeCash, credit: editMidgradeCredit, setCredit: setEditMidgradeCredit, color: "#D97706", bg: "#FEF3C7" },
                      { label: "Diesel", cash: editDieselCash, setCash: setEditDieselCash, credit: editDieselCredit, setCredit: setEditDieselCredit, color: "#1D4ED8", bg: "#DBEAFE" },
                    ].map(({ label, cash, setCash, credit, setCredit, color, bg }) => (
                      <View key={label} style={styles.gasPriceSheetGradeBlock}>
                        <View style={styles.gasPriceSheetGradeHeader}>
                          <View style={[styles.gasPriceSheetGradeLetter, { backgroundColor: bg }]}>
                            <Text style={[styles.gasPriceSheetGradeLetterText, { color }]}>{label.slice(0, 1)}</Text>
                          </View>
                          <Text style={styles.gasPriceSheetGradeLabel}>{label}</Text>
                        </View>
                        <View style={styles.gasPriceSheetInputRow}>
                          <View style={styles.gasPriceSheetFieldCol}>
                            <Text style={styles.gasPriceSheetFieldCaption}>Cash</Text>
                            <View style={styles.gasPriceInputWrapper}>
                              <Text style={styles.gasPriceCurrency}>$</Text>
                              <TextInput
                                style={styles.gasPriceInputRtl}
                                placeholder="0.00"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="number-pad"
                                value={cash}
                                onChangeText={(text) => setCash(parseGasPriceFromDigits(text))}
                                autoCorrect={false}
                                maxLength={4}
                              />
                              <Text style={styles.gasPriceTrailingNine}>⁹</Text>
                            </View>
                          </View>
                          <View style={styles.gasPriceSheetFieldCol}>
                            <Text style={styles.gasPriceSheetFieldCaption}>Credit</Text>
                            <View style={styles.gasPriceInputWrapper}>
                              <Text style={styles.gasPriceCurrency}>$</Text>
                              <TextInput
                                style={styles.gasPriceInputRtl}
                                placeholder="0.00"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="number-pad"
                                value={credit}
                                onChangeText={(text) => setCredit(parseGasPriceFromDigits(text))}
                                autoCorrect={false}
                                maxLength={4}
                              />
                              <Text style={styles.gasPriceTrailingNine}>⁹</Text>
                            </View>
                          </View>
                        </View>
                      </View>
                    ))}
                    <TouchableOpacity
                      onPress={handleUpdateGasPrices}
                      disabled={submittingPrice}
                      style={[styles.gasPriceSheetSubmitBtn, submittingPrice && styles.gasPriceSheetSubmitBtnDisabled]}
                      activeOpacity={0.88}
                    >
                      {submittingPrice ? (
                        <ActivityIndicator size="small" color="#FFF" />
                      ) : (
                        <Text style={styles.gasPriceSheetSubmitText}>Update prices</Text>
                      )}
                    </TouchableOpacity>
                  </ScrollView>
                </View>
              </View>
            </View>
          </View>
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

  // --- Dynamic Ad Banners (from API; image + optional click-through link) ---
  useEffect(() => {
    const fetchBanners = async () => {
      try {
        const raw = await adCampaignService.getActive({ audience: "customers", adminOnly: true });
        const campaigns = Array.isArray(raw) ? raw : (raw as any)?.data ?? [];
        if (!campaigns.length) {
          setAdBanners([]);
          return;
        }
        const current = locationService.getCurrentLocation();
        const address = current?.address || locationName;
        const hasLocation = address && address !== "Select Location" && address !== "Unknown Address";
        const locationTokens = hasLocation
          ? address.split(",").map((s: string) => s.trim()).filter(Boolean)
          : [];
        const matchingCampaigns = campaigns.filter((c: any) => {
          const campaignRegions = c.target?.regions || [];
          const regionsHasAll = campaignRegions.some((reg: string) =>
            typeof reg === "string" && reg.toUpperCase() === "ALL"
          );
          if (campaignRegions.length === 0 || regionsHasAll) return true;
          if (!hasLocation || locationTokens.length === 0) return false;
          return campaignRegions.some((reg: string) => {
            if (typeof reg !== "string") return false;
            const regLower = reg.toLowerCase();
            return locationTokens.some((token: string) => {
              const t = token.toLowerCase();
              return regLower === t || regLower.includes(t) || t.includes(regLower);
            });
          });
        });
        // Only show campaigns with a banner image (new format: upload image + optional link)
        const withImage = matchingCampaigns.filter((c: any) => c.bannerConfig?.backgroundImage);
        const mapped = withImage.map((c: any) => {
          const cfg = c.bannerConfig || {};
          const link = (cfg as { bannerLink?: string }).bannerLink || cfg.buttonLink;
          return {
            id: c._id,
            imageUrl: cfg.backgroundImage,
            link: typeof link === "string" && (link.startsWith("http://") || link.startsWith("https://")) ? link : undefined,
            title: cfg.title || c.name,
            description: cfg.description || "",
            color: cfg.backgroundColor || "#dcfce7",
            textColor: cfg.titleColor || "#5B21B6",
            accentColor: cfg.buttonColor || "#ea580c",
            config: cfg,
          };
        });
        setAdBanners(mapped);
      } catch (e) {
        console.warn("Failed to fetch ad banners", e);
        setAdBanners([]);
      }
    };
    fetchBanners();
  }, [coordinates?.lat, coordinates?.lng, locationName]);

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

          const mapped: StationSuggestion[] = nearby.map(s => {
            const raw = s as any;
            const apiPrices = raw.effectiveGasStationPrices;
            const buildPricesFromRaw = () => ({
              regularCash: raw.gasStationPriceRegularCash ?? raw.gasStationPrice,
              regularCredit: raw.gasStationPriceRegularCredit,
              midgradeCash: raw.gasStationPriceMidgradeCash,
              midgradeCredit: raw.gasStationPriceMidgradeCredit,
              dieselCash: raw.gasStationPriceDieselCash,
              dieselCredit: raw.gasStationPriceDieselCredit,
            });
            const hasApiPrices = apiPrices && (
              apiPrices.regularCash != null || apiPrices.regularCredit != null ||
              apiPrices.midgradeCash != null || apiPrices.dieselCash != null
            );
            const effectivePrices = hasApiPrices ? apiPrices : buildPricesFromRaw();
            const gasPrice = raw.effectiveGasStationPrice ?? raw.gasStationPrice;

            return {
              id: s._id,
              name: s.name,
              location: s.location,
              distance: s._distanceText || "Nearby",
              time: formatDuration(s._durationText),
              rating: typeof s.rating === 'object' && s.rating?.avg ? s.rating.avg : (typeof s.rating === 'number' ? s.rating : 0),
              reviews: typeof s.rating === 'object' && s.rating?.count ? s.rating.count : 0,
              openNow: computeOpenNow((s as any).openingHours) ?? (s.status === "active"),
              address: s.location?.address || (s as any).address,
              category: s.category,
              description: s.description,
              verified: s.verified,
              status: s.status,
              categoryId: raw.categoryId || s.category,
              categories: s.categories || [],
              image: (Array.isArray(raw.photos) && raw.photos.length > 0 ? raw.photos[0] : (raw.imageUrl || raw.image)),
              gasStationPrice: gasPrice,
              gasStationPriceUnit: raw.gasStationPriceUnit === "GALLON" ? "GALLON" : "LTR",
              effectiveGasStationPrice: raw.effectiveGasStationPrice,
              effectiveGasStationPrices: effectivePrices,
              isStreakPartner: !!raw.isStreakPartner,
            };
          });
          setStations(mapped);
          try {
            const user = await session.getUser();
            if (user?._id) {
              let tz: string | undefined = (user as { timezone?: string }).timezone;
              if (!tz) {
                try {
                  tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                } catch {
                  /* ignore */
                }
              }
              const syncRes = await notificationService.syncSmartNearby({
                lat: coordinates.lat,
                lng: coordinates.lng,
                radius: 100000,
                limit: 20,
                timezone: tz,
              });
              if (syncRes?.created) {
                DeviceEventEmitter.emit("notification_updated");
              }
            }
          } catch {
            /* smart nearby is best-effort */
          }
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
            const imageUrl = banner.imageUrl ? (banner.imageUrl.startsWith("http") ? banner.imageUrl : resolveImageUrl(banner.imageUrl) || banner.imageUrl) : null;
            const cardContent = (
              <View style={[styles.adBannerOuter, { width: bannerWidth }]}>
                {imageUrl ? (
                  <Image
                    source={{ uri: imageUrl }}
                    style={[styles.adBanner as ImageStyle, styles.adBannerImageOnly as ImageStyle]}
                    resizeMode="cover"
                  />
                ) : (
                  (() => {
                    const gradientEnd = darkenHex(banner.color, 0.14);
                    return (
                      <LinearGradient
                        colors={[banner.color, gradientEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.adBanner}
                      >
                        <View style={styles.adContent}>
                          <View style={styles.adTextContainer}>
                            <Text style={[styles.adTitle, { color: banner.textColor }]} numberOfLines={2} ellipsizeMode="tail">{banner.title}</Text>
                            {banner.description ? <Text style={[styles.adDescription, { color: banner.textColor }]} numberOfLines={2} ellipsizeMode="tail">{banner.description}</Text> : null}
                          </View>
                          <TouchableOpacity
                            style={[styles.adButton, { backgroundColor: banner.accentColor }]}
                            activeOpacity={0.88}
                            onPress={() => { const url = banner.config?.buttonLink; if (url && typeof url === "string" && (url.startsWith("http://") || url.startsWith("https://"))) Linking.openURL(url).catch(() => {}); }}
                          >
                            <View style={styles.adButtonTextWrap}>
                              <Text style={[styles.adButtonText, { color: getButtonLabelColor(banner.accentColor, banner.config?.buttonTextColor) }]}>{banner.config?.buttonText ?? "Shop Now"}</Text>
                            </View>
                            <ArrowRight size={16} color={getButtonLabelColor(banner.accentColor, banner.config?.buttonTextColor)} />
                          </TouchableOpacity>
                        </View>
                        <View style={styles.adDecoration} pointerEvents="none">
                          <View style={[styles.glassCircleSmall, { backgroundColor: banner.accentColor }]} />
                          <View style={[styles.glassCircleLarge, { backgroundColor: banner.accentColor }]} />
                          <View style={[styles.glassCircleAccent, { backgroundColor: banner.textColor }]} />
                          <View style={[styles.glassCircleTiny, { backgroundColor: banner.textColor }]} />
                        </View>
                      </LinearGradient>
                    );
                  })()
                )}
              </View>
            );
            if (banner.link) {
              return (
                <TouchableOpacity key={banner.id} activeOpacity={0.9} onPress={() => Linking.openURL(banner.link).catch(() => {})} style={{ width: bannerWidth, marginRight: 16 }}>
                  {cardContent}
                </TouchableOpacity>
              );
            }
            return <View key={banner.id} style={{ width: bannerWidth, marginRight: 16 }}>{cardContent}</View>;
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
        </View>

        {/* Bottom Metrics Section - 4 columns: Gas | Distance | Time | Rating */}
        <View style={styles.metricsContainer}>
          {/* Gas Column */}
          <View style={styles.metricCol}>
            <View style={[styles.metricIconBoxGas, styles.skeletonMetricIcon]}>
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
                <Animated.View style={[styles.shimmerOverlay, { transform: [{ translateX: shimmerTranslateX }], opacity: shimmerOpacity }]} />
              </View>
              <View style={styles.skeletonLineContainer}>
                <View style={[styles.skeletonLine, styles.skeletonMetricLabel]} />
                <Animated.View style={[styles.shimmerOverlay, { transform: [{ translateX: shimmerTranslateX }], opacity: shimmerOpacity }]} />
              </View>
            </View>
          </View>

          <View style={styles.vertLine} />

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
                    openNow: computeOpenNow((s as any).openingHours) ?? (s.status === "active"),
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
                    isStreakPartner: !!(s as any).isStreakPartner,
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
        {/* Dynamic ad banners from API (image + optional link); no blank placeholder when none */}
        {adBanners.length > 0 && <AdBanner />}

        <TouchableOpacity
          style={[
            styles.dealsHubEntryCard,
            !(typeof coordinates?.lat === "number" && typeof coordinates?.lng === "number") && styles.dealsHubEntryCardDisabled,
          ]}
          activeOpacity={0.95}
          disabled={!(typeof coordinates?.lat === "number" && typeof coordinates?.lng === "number")}
          onPress={() =>
            navigation.navigate("deals-hub", {
              lat: coordinates?.lat,
              lng: coordinates?.lng,
              locationName,
            })
          }
        >
          <LinearGradient
            colors={typeof coordinates?.lat === "number" && typeof coordinates?.lng === "number" ? ["#064E3B", "#166534", "#22C55E"] : ["#94A3B8", "#64748B", "#475569"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.dealsHubEntryGradient}
          >
            <View style={styles.dealsHubEntryGlow1} />
            <View style={styles.dealsHubEntryGlow2} />

            <View style={styles.dealsHubEntryHeader}>
              <View style={styles.dealsHubEntryIconWrap}>
                <Sparkles size={22} color="#FFFFFF" strokeWidth={2.2} />
              </View>
              <View style={styles.dealsHubEntryTitleWrap}>
                <Text style={styles.dealsHubEntryTitle}>Deals Near You</Text>
                <Text style={styles.dealsHubEntrySubtitle}>
                  Store discovery, personalized offers, and a smart basket in one place.
                </Text>
              </View>
              <ArrowRight size={20} color="#FFFFFF" strokeWidth={2.4} />
            </View>

            <View style={styles.dealsHubEntryFeatures}>
              <View style={styles.dealsHubFeaturePill}>
                <Store size={14} color="#166534" strokeWidth={2.2} />
                <Text style={styles.dealsHubFeaturePillText}>Store Discovery</Text>
              </View>
              <View style={styles.dealsHubFeaturePill}>
                <Sparkles size={14} color="#166534" strokeWidth={2.2} />
                <Text style={styles.dealsHubFeaturePillText}>For You</Text>
              </View>
              <View style={styles.dealsHubFeaturePill}>
                <ShoppingBasket size={14} color="#166534" strokeWidth={2.2} />
                <Text style={styles.dealsHubFeaturePillText}>Smart Basket</Text>
              </View>
            </View>

            <Text style={styles.dealsHubEntryFooter}>
              {typeof coordinates?.lat === "number" && typeof coordinates?.lng === "number"
                ? "Open nearby deals ranked by savings and your own purchase history."
                : "Enable location to unlock nearby deal discovery."}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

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
            <TouchableOpacity style={styles.seeAllButton} onPress={() => {
              const loc = coordinates || locationService.getCurrentLocation();
              // Pass displayedStations as initialStores so map shows markers immediately
              const initialStores = (displayedStations as any[])
                .map((s: any) => {
                  const coords = s.location?.geo?.coordinates ?? s.location?.coordinates ?? [];
                  const lat = Number(coords[1]);
                  const lng = Number(coords[0]);
                  if (!lat || !lng || isNaN(lat) || isNaN(lng)) return null;
                  return {
                    id: String(s.id ?? s._id),
                    name: s.name ?? s._name ?? 'Store',
                    latitude: lat,
                    longitude: lng,
                    address: s.address ?? s.location?.address,
                    distance: s.distance ?? s._distanceText ?? 'Nearby',
                    rating:
                      typeof s.rating === 'number'
                        ? { avg: s.rating, count: s.reviews ?? 0 }
                        : (typeof s.rating?.avg === 'number' ? { avg: s.rating.avg, count: s.rating.count ?? 0 } : undefined),
                    category: s.category ?? s.categoryId,
                  };
                })
                .filter(Boolean);
              navigation.navigate("map-location", {
                mode: 'stores',
                ...(loc && { latitude: loc.lat, longitude: loc.lng }),
                ...(initialStores.length > 0 && { initialStores }),
              });
            }}>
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
              return (filteredStations as StationSuggestion[]).map((station) => (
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
