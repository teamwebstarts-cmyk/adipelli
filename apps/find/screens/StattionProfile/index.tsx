import React, { useEffect, useState, useRef, useMemo } from "react";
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
  Dimensions,
  StyleSheet,
  KeyboardAvoidingView,
  Keyboard,
  Pressable,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import StandaloneBottomBar from "../../components/StandaloneBottomBar";

const { width } = Dimensions.get("window");
/** Matches `styles.headerContainer.paddingHorizontal` — used for store ads carousel width + auto-slide math. */
const STORE_PROFILE_GUTTER = 22;
const STORE_ADS_GAP = 12;
const STORE_ADS_AUTO_INTERVAL_MS = 5000;
const STORE_ADS_AUTO_PAUSE_AFTER_USER_MS = 12000;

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
  Share2,
  MessageCircle,
  Store,
  Search as SearchIcon,
  LayoutGrid,
  List,
  ChevronDown,
  ChevronRight,
  Pencil,
  Fuel,
  X,
  Sparkles,
  Tag,
  ExternalLink,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styles, STATION_PROFILE_PAGE_BG } from "./styles";
import { storeService, inventoryService, favoriteService, locationService, reviewService, adCampaignService, storeProductConfigService } from "../../services";
import { session } from "../../services/sessionManager";
import { formatDuration } from "../../utils/formatters";
import { resolveImageUrl, calculateStockStatus } from "../../services/utils";
import { filterProductsForUser } from "../../services/ageRestriction";
import { StationProfileScreenSkeleton } from "../../components/skeleton/FyngoScreenSkeletons";
import { SEARCH_BAR_LAYOUT } from "@/components/search/searchBarAssets";
import { getStorePlaceholder, getProductPlaceholder } from "../../utils/fallbackImages";
import { isCoffeeStreakPartnerStore } from "../../utils/coffeeStreakPartner";


/** Cheap category chip right after All + Limited Deal row (case / underscore insensitive). */
function orderStoreProductCategoriesAfterDeals(categories: string[]): string[] {
  const list = [...categories];
  const norm = (c: string) => String(c).trim().toLowerCase().replace(/_/g, " ");
  const i = list.findIndex((c) => norm(c) === "cheap");
  if (i <= 0) return list;
  const [cheap] = list.splice(i, 1);
  return [cheap, ...list];
}

const AnimatedIonicons = Animated.createAnimatedComponent(Ionicons);

const writeReviewOverlayWrapper = StyleSheet.create({
  root: { flex: 1, width: "100%" },
}).root;
const writeReviewOverlayBg = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.5)" },
}).root;
const coffeeStreakBanner = StyleSheet.create({
  touchWrap: {
    marginTop: 16,
    borderRadius: 18,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#166534",
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  gradient: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(22, 101, 52, 0.14)",
    paddingVertical: 16,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  iconWrap: {
    position: "relative",
    marginRight: 14,
  },
  iconGradient: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#14532D",
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.28,
        shadowRadius: 6,
      },
      android: { elevation: 3 },
    }),
  },
  rewardBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#F59E0B",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: "#FFFBEB",
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
  },
  kicker: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
    color: "#65A30D",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  title: {
    color: "#14532D",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.35,
  },
  subtitle: {
    marginTop: 5,
    color: "#166534",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
    opacity: 0.92,
  },
  ctaCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(22, 101, 52, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
});

// Opening hours: API uses lowercase day names and "HH:mm" 24h
const WEEK_DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
type OpeningHoursEntry = { day: string; isClosed?: boolean; is24hr?: boolean; open?: string; close?: string };

function formatTime24to12(hhmm: string): string {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const h12 = h % 12 || 12;
  const ampm = h < 12 ? "am" : "pm";
  return `${h12}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function getCurrentDayName(): (typeof WEEK_DAYS)[number] {
  return WEEK_DAYS[new Date().getDay()];
}

function getTodayEntry(openingHours: OpeningHoursEntry[] | undefined): OpeningHoursEntry | undefined {
  if (!Array.isArray(openingHours) || openingHours.length === 0) return undefined;
  const today = getCurrentDayName();
  return openingHours.find((e) => String(e.day).toLowerCase().trim() === today);
}

/** Convert "HH:mm" to minutes since midnight for comparison */
function hhmmToMinutes(hhmm: string): number {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return 0;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Compute if store is open NOW based on today's opening hours and current local time */
function computeIsOpenNow(entry: OpeningHoursEntry | undefined): boolean {
  if (!entry) return false;
  if (entry.isClosed === true) return false;
  if (entry.is24hr === true) return true;
  const open = entry.open;
  const close = entry.close;
  if (!open || !close) return false;
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const openMins = hhmmToMinutes(open);
  const closeMins = hhmmToMinutes(close);
  if (closeMins > openMins) {
    return currentMins >= openMins && currentMins < closeMins;
  }
  const isOvernight = closeMins <= openMins;
  if (isOvernight) {
    return currentMins >= openMins || currentMins < closeMins;
  }
  return currentMins >= openMins && currentMins < closeMins;
}

function getHoursStatusParts(entry: OpeningHoursEntry | undefined, isOpenNow: boolean): { status: string; detail: string; statusIsOpen: boolean } {
  if (!entry) return { status: "—", detail: "", statusIsOpen: false };
  if (entry.isClosed) return { status: "Closed", detail: "", statusIsOpen: false };
  if (entry.is24hr) return { status: "Open", detail: " · 24 hours", statusIsOpen: true };
  const openStr = entry.open ? formatTime24to12(entry.open) : "";
  const closeStr = entry.close ? formatTime24to12(entry.close) : "";
  if (isOpenNow) return { status: "Open", detail: closeStr ? ` · Closes ${closeStr}` : "", statusIsOpen: true };
  return { status: "Closed", detail: openStr ? ` · Opens ${openStr}` : "", statusIsOpen: false };
}

function getOrderedDaysForDropdown(): string[] {
  const today = getCurrentDayName();
  const todayIndex = WEEK_DAYS.indexOf(today);
  const ordered: string[] = [];
  for (let i = 0; i < 7; i++) ordered.push(WEEK_DAYS[(todayIndex + i) % 7]);
  return ordered;
}

function dayLabel(day: string): string {
  return day.charAt(0).toUpperCase() + day.slice(1);
}

function formatDayHours(entry: OpeningHoursEntry | undefined): string {
  if (!entry) return "—";
  if (entry.isClosed) return "Closed";
  if (entry.is24hr) return "Open 24 hours";
  const openStr = entry.open ? formatTime24to12(entry.open) : "";
  const closeStr = entry.close ? formatTime24to12(entry.close) : "";
  return [openStr, closeStr].filter(Boolean).join("–") || "—";
}

function isGasStationCategory(cat: string): boolean {
  return String(cat).toLowerCase().replace(/_/g, " ") === "gas station";
}

/** Format US gas price: dollar.cents + fixed ⁹ (9/10 cent). */
function formatGasPrice(amount: number | undefined | null): string {
  if (amount == null || !Number.isFinite(Number(amount))) return "$--- --⁹";
  return `$${Number(amount).toFixed(2)}⁹`;
}

/** Parse dollar.cents string to number; returns undefined if invalid. */
function parseDollarCents(s: string): number | undefined {
  const t = s.trim().replace(/^\$/, "");
  const n = parseFloat(t);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** Restrict input to dollar.cents (digits and one decimal, max 2 decimals). */
function restrictDollarCents(text: string): string {
  const noDollar = text.replace(/^\$/, "").trim();
  if (noDollar === "" || noDollar === ".") return noDollar;
  const match = noDollar.match(/^\d*\.?\d{0,2}/);
  return match ? match[0] : "";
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

function formatCategoryLabel(cat: string): string {
  return String(cat).trim().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

const StationProductGridItem = ({
  item,
  navigation,
  stationId,
}: {
  item: any;
  navigation: any;
  stationId: string;
}) => {
  const [imageError, setImageError] = useState(false);
  const imageUrl = item.image ? (resolveImageUrl(item.image) || item.image) : null;
  const isValidImageUrl = imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('file')) && !imageError;
  const isEmojiOrText = imageUrl && !isValidImageUrl && !imageError;
  const fallbackId = String(item.id ?? item.name ?? '');
  const productPlaceholder = getProductPlaceholder(fallbackId);

  const hasDeal = item.dealPrice != null && Number(item.dealPrice) > 0;

  return (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => {
        (navigation as any).navigate('normal-product-detail', {
          productId: item.id,
          storeId: stationId,
          productName: item.name,
          category: item.category,
          dealPrice: hasDeal ? item.dealPrice ?? null : null,
          originalPrice: item.price ?? null,
          dealDescription: item.dealDescription ?? item.productDescription ?? '',
          productDescription: item.productDescription ?? '',
          badgeLabel: 'Limited Deal',
        });
      }}
      activeOpacity={0.8}
    >
      <View style={styles.prodImageContainer}>
        {item.dealPrice != null && Number(item.dealPrice) > 0 ? (
          <View style={styles.liveDealBadge}>
            <Text style={styles.liveDealBadgeText}>Limited Deal</Text>
          </View>
        ) : null}
        {isValidImageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            onError={() => setImageError(true)}
            style={styles.prodImage}
            resizeMode="contain"
          />
        ) : (
          <View style={styles.prodImagePlaceholder}>
            {isEmojiOrText ? (
              <Text style={styles.prodEmojiText}>{imageUrl}</Text>
            ) : (
              <Image
                source={productPlaceholder}
                style={styles.prodImage}
                resizeMode="contain"
              />
            )}
          </View>
        )}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.05)']}
          style={styles.prodImageOverlay}
        />
      </View>

      <View style={styles.prodContent}>
        <Text style={styles.prodName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.prodCategory}>{item.category}</Text>
        <View style={styles.dealPriceWrap}>
          {item.dealPrice != null && Number(item.dealPrice) > 0 ? (
            <>
              <View style={styles.dealPriceRowInline}>
                <Text style={styles.prodDealPriceText}>${Number(item.dealPrice).toFixed(2)}</Text>
                {item.price != null && Number(item.price) > 0 ? (
                  <Text style={styles.prodOriginalPriceText}>${Number(item.price).toFixed(2)}</Text>
                ) : null}
              </View>
            </>
          ) : item.price != null && Number(item.price) > 0 ? (
            <Text style={styles.prodPriceText}>${Number(item.price).toFixed(2)}</Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const StationProductListItem = ({
  item,
  navigation,
  stationId,
}: {
  item: any;
  navigation: any;
  stationId: string;
}) => {
  const [imageError, setImageError] = useState(false);
  const imageUrl = item.image ? (resolveImageUrl(item.image) || item.image) : null;
  const isValidImageUrl = imageUrl && (imageUrl.startsWith('http') || imageUrl.startsWith('file')) && !imageError;
  const isEmojiOrText = imageUrl && !isValidImageUrl && !imageError;
  const fallbackId = String(item.id ?? item.name ?? '');
  const productPlaceholder = getProductPlaceholder(fallbackId);

  const hasDeal = item.dealPrice != null && Number(item.dealPrice) > 0;

  return (
    <View style={{ backgroundColor: STATION_PROFILE_PAGE_BG, paddingHorizontal: 22 }}>
      <TouchableOpacity
        style={styles.productListCard}
        onPress={() => {
          (navigation as any).navigate('normal-product-detail', {
            productId: item.id,
            storeId: stationId,
            productName: item.name,
            category: item.category,
            dealPrice: hasDeal ? item.dealPrice ?? null : null,
            originalPrice: item.price ?? null,
            dealDescription: item.dealDescription ?? item.productDescription ?? '',
            productDescription: item.productDescription ?? '',
            badgeLabel: 'Limited Deal',
          });
        }}
        activeOpacity={0.8}
      >
        <View style={styles.prodListImageContainer}>
          {item.dealPrice != null && Number(item.dealPrice) > 0 ? (
            <View style={styles.liveDealBadge}>
              <Text style={styles.liveDealBadgeText}>Limited Deal</Text>
            </View>
          ) : null}
          {isValidImageUrl ? (
            <>
              <Image
                source={{ uri: imageUrl }}
                onError={() => setImageError(true)}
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
              <Image
                source={productPlaceholder}
                style={styles.prodListImage}
                resizeMode="contain"
              />
            </View>
          )}
        </View>
        <View style={styles.prodListContent}>
          <Text style={styles.prodListTitle} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.prodListCategory}>{item.category}</Text>
          <View style={styles.dealPriceWrap}>
            {item.dealPrice != null && Number(item.dealPrice) > 0 ? (
              <>
                <View style={styles.dealPriceRowInline}>
                  <Text style={styles.prodListDealPrice}>${Number(item.dealPrice).toFixed(2)}</Text>
                  {item.price != null && Number(item.price) > 0 ? (
                    <Text style={styles.prodListOriginalPrice}>${Number(item.price).toFixed(2)}</Text>
                  ) : null}
                </View>
              </>
            ) : item.price != null && Number(item.price) > 0 ? (
              <Text style={styles.prodListPrice}>${Number(item.price).toFixed(2)}</Text>
            ) : null}
          </View>
        </View>
        <View style={styles.prodListArrow}>
          <View style={styles.arrowContainer}>
            <Ionicons name="chevron-forward" size={18} color="#166534" />
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const StationProfile: React.FC = () => {

  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route: any = useRoute();
  const stationId: string | undefined = route?.params?.stationId;
  const [headerImageError, setHeaderImageError] = useState(false);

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
  const [showDealsOnly, setShowDealsOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isLiked, setIsLiked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoursDropdownVisible, setHoursDropdownVisible] = useState(false);
  const [gasPriceEditVisible, setGasPriceEditVisible] = useState(false);
  const [reportPriceRegularCash, setReportPriceRegularCash] = useState("");
  const [reportPriceRegularCredit, setReportPriceRegularCredit] = useState("");
  const [reportPriceMidgradeCash, setReportPriceMidgradeCash] = useState("");
  const [reportPriceMidgradeCredit, setReportPriceMidgradeCredit] = useState("");
  const [reportPriceDieselCash, setReportPriceDieselCash] = useState("");
  const [reportPriceDieselCredit, setReportPriceDieselCredit] = useState("");
  const [submittingGasPrice, setSubmittingGasPrice] = useState(false);
  /** Bottom inset so the fuel sheet sits above the keyboard (KAV is unreliable in transparent bottom modals). */
  const [gasPriceKeyboardInset, setGasPriceKeyboardInset] = useState(0);

  const [stationData, setStationData] = useState<any | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const scrollY = useRef(new Animated.Value(0)).current;

  // Store-scoped ads (owner-created) for this station profile.
  const [storeAdItems, setStoreAdItems] = useState<Array<{ id: string; imageUrl: string; link?: string }>>([]);
  const [loadingStoreAds, setLoadingStoreAds] = useState(false);
  const [currentStoreAdIndex, setCurrentStoreAdIndex] = useState(0);
  const storeAdsScrollRef = useRef<ScrollView>(null);
  const storeAdsAutoPausedUntilRef = useRef(0);

  // Carousel cycle effect
  useEffect(() => {
    if (stationData?.images && stationData.images.length > 1) {
      const interval = setInterval(() => {
        // Simple fade out/in effect
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }).start(() => {
          setCurrentImageIndex(prev => (prev + 1) % stationData.images.length);
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }).start();
        });
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [stationData?.images, fadeAnim]);

  useEffect(() => {
    if (!gasPriceEditVisible) {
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
  }, [gasPriceEditVisible]);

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
      setLoadingProducts(true);
      setError(null);

      try {
        let lat: number | undefined = passedLat;
        let lng: number | undefined = passedLng;

        if (lat === undefined || lng === undefined) {
          const storedLocation = locationService.getCurrentLocation();
          if (storedLocation) {
            lat = storedLocation.lat;
            lng = storedLocation.lng;
          } else {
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

        // 1. Fetch store first – show main UI as soon as this resolves
        const resp: any = await storeService.get(stationId, lat, lng);

        if (!mounted) return;

        if (!resp) {
          setError("Station not found");
          setLoading(false);
          setLoadingProducts(false);
          return;
        }

        const name = resp.name ?? "";
        const address = resp.location?.address ?? "";
        const rating = resp.rating?.avg ?? 0;
        const reviewsCount = resp.rating?.count ?? (Array.isArray(resp.reviews) ? resp.reviews.length : 0);
        const distance = resp.distanceText || resp._distanceText || "N/A";
        const eta = formatDuration(resp.durationText || resp._durationText || "N/A");
        const openingHoursRaw = resp.openingHours as OpeningHoursEntry[] | undefined;
        const todayEntry = getTodayEntry(openingHoursRaw);
        const isOpen = computeIsOpenNow(todayEntry) ?? (resp.isOpen !== false);

        const images = Array.isArray(resp.photos) && resp.photos.length > 0
          ? resp.photos.map((p: any) => resolveImageUrl(p))
          : [resolveImageUrl(resp.imageUrl ?? resp.image ?? "")];

        let coordinates: { lat: number; lng: number } | null = null;
        const coords = resp.location?.geo?.coordinates;
        if (Array.isArray(coords) && coords.length === 2) {
          coordinates = { lat: Number(coords[1]), lng: Number(coords[0]) };
        } else if (resp.location?.lat != null && resp.location?.lng != null) {
          coordinates = { lat: Number(resp.location.lat), lng: Number(resp.location.lng) };
        }

        setStationData({
          name, address, rating, reviewsCount, distance, eta,
          image: images[0],
          images: images.filter(Boolean),
          coordinates, isOpen, raw: resp
        });
        setLoading(false);

        // 2. Load inventory, reviews, favorite in parallel (no blocking)
        const mapInvToItems = (inv: any): any[] => {
          const invProducts = (inv && inv.products) || inv || [];
          return (Array.isArray(invProducts) ? invProducts : []).map((p: any, idx: number) => {
            const productObj = p.productId && typeof p.productId === "object" ? p.productId : null;
            const pName = productObj?.name ?? p.name ?? "Unnamed Product";
            const category = productObj?.category ?? p.category ?? "other";
            const quantity = toNumber(p.quantity ?? p.qty ?? p.stock ?? 0);
            const pImages = Array.isArray(productObj?.images) ? productObj.images : productObj?.images ? [productObj.images] : [];
            let imageUrl = pImages[0] ?? productObj?.image ?? p.image ?? "";
            if (imageUrl && typeof imageUrl === "object") imageUrl = imageUrl.url ?? "";
            if (typeof imageUrl !== "string") imageUrl = "";
            const thresholdLow = Number(p.thresholdLow ?? 5);
            const stockInfo = calculateStockStatus(quantity, thresholdLow, null);
            const id = String(productObj?._id ?? p.productId ?? `${Date.now()}-${idx}`);
            return {
              id,
              name: pName,
              category,
              image: imageUrl,
              stock: quantity,
              status: stockInfo.status,
              statusLabel: stockInfo.label,
              stockInfo,
              thresholdLow,
              price: null,
              dealPrice: null,
              dealDescription: "",
              productDescription: "",
            };
          });
        };

        inventoryService.getByStore(stationId)
          .then(async (inv) => {
            if (!mounted) return;
            const combined = mapInvToItems(inv);
            const deduped = deduplicateItems(combined);

            const ids = deduped.map((item: any) => String(item.id));
            let byCfg: Record<string, any> = {};
            try {
              byCfg = await storeProductConfigService.getBatch(String(stationId), ids);
            } catch {
              byCfg = {};
            }
            const withStoreConfig = deduped.map((item: any) => {
              const cfg = byCfg[String(item.id)];
              if (!cfg) return item;
              return {
                ...item,
                price: cfg.productPrice ?? null,
                dealPrice: cfg.dealPrice ?? null,
                dealDescription: cfg.dealDescription ?? "",
                productDescription: cfg.productDescription ?? "",
              };
            });

            setItems(withStoreConfig);
          })
          .catch((e) => { if (mounted) setItems([]); })
          .finally(() => { if (mounted) setLoadingProducts(false); });

        reviewService.getByStore(stationId, { page: 1, limit: 50 })
          .then((reviewResponse) => {
            if (!mounted) return;
            const formattedReviews = reviewResponse.reviews.map((r: any) => ({
              id: String(r._id),
              name: r.user?.name || r.user?.email?.split('@')[0] || "Anonymous",
              rating: toNumber(r.rating),
              comment: r.comment || "",
              date: r.createdAt
            }));
            setReviews(formattedReviews);
          })
          .catch(() => { if (mounted) setReviews([]); });

        favoriteService.check(stationId)
          .then((favCheck) => { if (mounted) setIsLiked(favCheck.isFavorite); })
          .catch(() => { /* keep isLiked false */ });

      } catch (err: any) {
        console.error("StationProfile load error:", err);
        setError("Failed to load station data");
        if (mounted) {
          setLoading(false);
          setLoadingProducts(false);
        }
      }
    };

    load();
    return () => { mounted = false; };
  }, [stationId, navigation]);

  // --- Store Ads Carousel (owner-created, storeId-scoped) ---
  useEffect(() => {
    let mounted = true;
    const loadStoreAds = async () => {
      if (!stationId) return;
      setLoadingStoreAds(true);
      try {
        const campaigns = await adCampaignService.getActive({
          audience: "customers",
          storeId: stationId,
        });

        const mapped: Array<{ id: string; imageUrl: string; link?: string }> = [];
        const list = Array.isArray(campaigns) ? campaigns : [];

        for (const c of list as any[]) {
          const cfg = c.bannerConfig as { backgroundImage?: string; bannerLink?: string; buttonLink?: string } | undefined;
          const link = cfg?.bannerLink || cfg?.buttonLink;

          const creatives = Array.isArray(c.creatives) ? (c.creatives as string[]).filter(Boolean) : [];
          const fallbackImage = cfg?.backgroundImage;
          const images = creatives.length > 0 ? creatives : (fallbackImage ? [fallbackImage] : []);

          images.forEach((imageUrl, idx) => {
            mapped.push({
              id: `${c._id}:${idx}`,
              imageUrl,
              link:
                typeof link === "string" && (link.startsWith("http://") || link.startsWith("https://"))
                  ? link
                  : undefined,
            });
          });
        }

        if (mounted) setStoreAdItems(mapped);
      } catch (e) {
        if (mounted) setStoreAdItems([]);
      } finally {
        if (mounted) setLoadingStoreAds(false);
      }
    };

    loadStoreAds();
    return () => {
      mounted = false;
    };
  }, [stationId]);

  /** When ads load or change, reset carousel position. */
  useEffect(() => {
    setCurrentStoreAdIndex(0);
    const t = requestAnimationFrame(() => {
      storeAdsScrollRef.current?.scrollTo({ x: 0, animated: false });
    });
    return () => cancelAnimationFrame(t);
  }, [storeAdItems, width]);

  /** Auto-advance store deals carousel (pauses briefly after user swipes). */
  useEffect(() => {
    if (storeAdItems.length <= 1) return;
    const snapInterval = width - STORE_PROFILE_GUTTER * 2 + STORE_ADS_GAP;
    const tick = () => {
      if (Date.now() < storeAdsAutoPausedUntilRef.current) return;
      setCurrentStoreAdIndex((prev) => {
        const next = (prev + 1) % storeAdItems.length;
        storeAdsScrollRef.current?.scrollTo({ x: next * snapInterval, animated: true });
        return next;
      });
    };
    const id = setInterval(tick, STORE_ADS_AUTO_INTERVAL_MS);
    return () => clearInterval(id);
  }, [storeAdItems.length, width]);

  const hasFuelPrices = useMemo(() => {
    const raw = stationData?.raw;
    if (!raw) return false;
    const cats = raw?.categories || (raw?.category ? [raw.category] : []);
    const isGasStation = Array.isArray(cats) ? cats.some(isGasStationCategory) : false;
    if (!isGasStation) return false;

    const prices = raw?.effectiveGasStationPrices;
    const fallback = raw?.effectiveGasStationPrice ?? raw?.gasStationPrice;

    const regularCash = prices?.regularCash ?? (fallback != null ? Number(fallback) : undefined);
    const midgradeCash = prices?.midgradeCash;
    const dieselCash = prices?.dieselCash;

    const any =
      [regularCash, midgradeCash, dieselCash].some(
        (v) => v != null && Number.isFinite(Number(v))
      );

    return any;
  }, [stationData]);

  const renderStoreAdsCarousel = (opts?: { embeddedInFuel?: boolean }) => {
    if (!storeAdItems.length) return null;

    const s: any = styles;
    const adCardWidth = width - STORE_PROFILE_GUTTER * 2;
    const snapInterval = adCardWidth + STORE_ADS_GAP;

    return (
      <View
        style={[
          s.storeAdsSection,
          opts?.embeddedInFuel ? s.storeAdsSectionEmbedded : null,
        ]}
      >
        <View style={s.storeAdsSectionHeader}>
          <View style={s.storeAdsSectionIconWrap}>
            <LinearGradient
              colors={["#166534", "#15803D"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.storeAdsSectionIconGradient}
            >
              <Tag size={17} color="#FFFFFF" strokeWidth={2.2} />
            </LinearGradient>
          </View>
          <View style={s.storeAdsSectionHeaderText}>
            <Text style={s.storeAdsSectionTitle}>Store deals</Text>
            <Text style={s.storeAdsSectionSubtitle}>Offers from this store</Text>
          </View>
        </View>

        <View style={s.storeAdsCarouselWrapper}>
          <ScrollView
            ref={storeAdsScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={snapInterval}
            snapToAlignment="start"
            decelerationRate="fast"
            onScrollBeginDrag={() => {
              storeAdsAutoPausedUntilRef.current = Date.now() + STORE_ADS_AUTO_PAUSE_AFTER_USER_MS;
            }}
            onMomentumScrollEnd={(e) => {
              const x = e.nativeEvent.contentOffset.x;
              const idx = Math.round(x / snapInterval);
              setCurrentStoreAdIndex(Math.max(0, Math.min(storeAdItems.length - 1, idx)));
            }}
            contentContainerStyle={s.storeAdsCarouselContent}
          >
            {storeAdItems.map((ad, idx) => (
              <View
                key={ad.id}
                style={[
                  s.storeAdsCardOuter,
                  { width: adCardWidth, marginRight: idx === storeAdItems.length - 1 ? 0 : STORE_ADS_GAP },
                ]}
              >
                {ad.link ? (
                  <TouchableOpacity
                    activeOpacity={0.92}
                    onPress={() => Linking.openURL(ad.link!).catch(() => { })}
                    style={s.storeAdsTouchable}
                  >
                    <Image source={{ uri: ad.imageUrl }} style={s.storeAdsImage} resizeMode="cover" />
                    <LinearGradient
                      colors={["transparent", "rgba(15,23,42,0.5)"]}
                      style={s.storeAdsImageFade}
                      pointerEvents="none"
                    />
                    <View style={s.storeAdsOpenPill} pointerEvents="none">
                      <ExternalLink size={13} color="#FFFFFF" strokeWidth={2.4} />
                      <Text style={s.storeAdsOpenPillText}>Open link</Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <View style={s.storeAdsImageOnly}>
                    <Image source={{ uri: ad.imageUrl }} style={s.storeAdsImage} resizeMode="cover" />
                    <LinearGradient
                      colors={["transparent", "rgba(15,23,42,0.38)"]}
                      style={s.storeAdsImageFade}
                      pointerEvents="none"
                    />
                    <View style={s.storeAdsStaticBadge} pointerEvents="none">
                      <Sparkles size={12} color="#FFFFFF" strokeWidth={2.2} />
                      <Text style={s.storeAdsStaticBadgeText}>In-store</Text>
                    </View>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>

          {storeAdItems.length > 1 && (
            <View style={s.storeAdsDotsContainer}>
              {storeAdItems.map((_, i) => (
                <View
                  key={i}
                  style={[
                    s.storeAdsDot,
                    i === currentStoreAdIndex && s.storeAdsDotActive,
                  ]}
                />
              ))}
            </View>
          )}
        </View>
      </View>
    );
  };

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

  const displayedItems = useMemo(() => filterProductsForUser(items, userProfile), [items, userProfile]);

  const baseItems = useMemo(
    () =>
      showDealsOnly
        ? displayedItems.filter(
          (item) => item.dealPrice != null && Number.isFinite(Number(item.dealPrice)) && Number(item.dealPrice) > 0
        )
        : displayedItems,
    [displayedItems, showDealsOnly]
  );

  const orderedProductCategories = useMemo(
    () =>
      orderStoreProductCategoriesAfterDeals(
        Array.from(new Set(baseItems.map((i) => i.category || "other")))
      ),
    [baseItems]
  );

  const filteredItems = baseItems.filter((item) => {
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
      const coords = stationData?.coordinates;
      const mapsUrl = coords
        ? `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`
        : "";
      const message = [stationData?.name, stationData?.address, mapsUrl].filter(Boolean).join("\n");
      await Share.share({
        message,
        title: stationData?.name || "Store",
        url: mapsUrl || undefined,
      });
    } catch (err) {
      console.warn("Share failed:", err);
    }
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
          reviewsCount,
          raw: resp
        }));
      }
    } catch (error) {
      console.error("Failed to refresh store data:", error);
    }
  };

  const handleSubmitGasPrice = async () => {
    if (!stationId) return;
    const toNum = (s: string) => { const n = parseFloat((s ?? "").trim()); return Number.isFinite(n) && n >= 0 ? n : undefined; };
    const regularCash = toNum(reportPriceRegularCash);
    const regularCredit = toNum(reportPriceRegularCredit);
    const midgradeCash = toNum(reportPriceMidgradeCash);
    const midgradeCredit = toNum(reportPriceMidgradeCredit);
    const dieselCash = toNum(reportPriceDieselCash);
    const dieselCredit = toNum(reportPriceDieselCredit);
    const hasAny = regularCash != null || regularCredit != null || midgradeCash != null || midgradeCredit != null || dieselCash != null || dieselCredit != null;
    if (!hasAny) {
      Alert.alert("Invalid price", "Enter at least one price (cash or credit, e.g. 3.19).");
      return;
    }
    setSubmittingGasPrice(true);
    try {
      await storeService.reportGasStationPrice(stationId, {
        ...(regularCash != null && { regularCash }),
        ...(regularCredit != null && { regularCredit }),
        ...(midgradeCash != null && { midgradeCash }),
        ...(midgradeCredit != null && { midgradeCredit }),
        ...(dieselCash != null && { dieselCash }),
        ...(dieselCredit != null && { dieselCredit }),
      });
      setGasPriceEditVisible(false);
      await loadStoreData();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to update prices.";
      Alert.alert("Error", msg);
    } finally {
      setSubmittingGasPrice(false);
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
      '#166534', '#EF4444', '#10B981', '#F59E0B', '#3B82F6',
      '#166534', '#EC4899', '#14B8A6', '#F97316', '#6366F1'
    ];
    const index = initials.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const renderHeader = () => (
    <View style={styles.drawerContent}>
      {/* Spacer for the static background image */}
      <View style={styles.headerSpacer} />

      {/* 2. OVERLAPPING DETAILS CARD */}
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={["#E2E8F0", "#CBD5E1", "#F1F5F9"]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.pullHandle}
        />

        {/* Name & Basic Info */}
        <View style={styles.headerTopSection}>
          <View style={styles.titleRow}>
            <View style={styles.titleContainer}>
              <Text style={styles.stationTitle} numberOfLines={2}>{stationData?.name}</Text>

              {/* Category pills - right under store name */}
              {(() => {
                const raw = stationData?.raw;
                const cats = raw?.categories || (raw?.category ? [raw.category] : []);
                if (!Array.isArray(cats) || cats.length === 0) return null;
                const unique = Array.from(new Set(cats.map((c: string) => String(c).trim()).filter(Boolean)));
                if (unique.length === 0) return null;
                return (
                  <View style={styles.storeCategoriesPillsInline}>
                    {unique.map((cat, idx) => (
                      <View key={idx} style={styles.storeCategoryPill}>
                        <Text style={styles.storeCategoryPillText} numberOfLines={1}>{formatCategoryLabel(cat)}</Text>
                      </View>
                    ))}
                  </View>
                );
              })()}

              {/* Inline star rating */}
              {(stationData?.rating > 0 || stationData?.reviewsCount > 0) && (
                <TouchableOpacity
                  style={styles.inlineRatingRow}
                  onPress={() => setReviewsVisible(true)}
                  activeOpacity={0.7}
                >
                  {[1, 2, 3, 4, 5].map((s) => (
                    <LucideStar
                      key={s}
                      size={15}
                      color={s <= Math.floor(stationData?.rating || 0) ? '#FBBF24' : '#E2E8F0'}
                      fill={s <= Math.floor(stationData?.rating || 0) ? '#FBBF24' : 'none'}
                      strokeWidth={2}
                    />
                  ))}
                  <Text style={styles.inlineRatingText}>
                    {stationData?.rating > 0 ? stationData.rating.toFixed(1) : 'New'}
                  </Text>
                  {stationData?.reviewsCount > 0 && (
                    <Text style={styles.inlineRatingCount}>
                      ({stationData.reviewsCount})
                    </Text>
                  )}
                </TouchableOpacity>
              )}

              <View style={styles.addressRow}>
                <View style={styles.addressIconWrap}>
                  <MapPin size={15} color="#166534" strokeWidth={2.2} />
                </View>
                <Text style={styles.stationAddress}>
                  {stationData?.address || "Address unavailable"}
                </Text>
              </View>

              <View style={styles.badgeRow}>
                {(() => {
                  const openingHours = stationData?.raw?.openingHours as OpeningHoursEntry[] | undefined;
                  const todayEntry = getTodayEntry(openingHours);
                  const isOpenNow = computeIsOpenNow(todayEntry) ?? stationData?.isOpen;
                  return isOpenNow ? (
                    <View style={styles.statusBadgeOpen}>
                      <View style={styles.statusDotOpen} />
                      <Text style={styles.statusTextOpen}>Open Now</Text>
                    </View>
                  ) : (
                    <View style={styles.statusBadgeClosed}>
                      <View style={styles.statusDotClosed} />
                      <Text style={styles.statusTextClosed}>Closed</Text>
                    </View>
                  );
                })()}

                {/* Opening Hours: summary + dropdown */}
                {(() => {
                  const openingHours = stationData?.raw?.openingHours as OpeningHoursEntry[] | undefined;
                  const todayEntry = getTodayEntry(openingHours);
                  const isOpenNow = computeIsOpenNow(todayEntry);
                  const { status, detail, statusIsOpen } = getHoursStatusParts(todayEntry, isOpenNow);
                  const hoursMap = new Map<string, OpeningHoursEntry>();
                  if (Array.isArray(openingHours)) openingHours.forEach((e) => hoursMap.set(e.day.toLowerCase(), e));
                  return (
                    <>
                      <TouchableOpacity
                        style={styles.hoursSummaryTouchable}
                        onPress={() => setHoursDropdownVisible(true)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.hoursSummaryLabel}>Hours: </Text>
                        <Text style={statusIsOpen ? styles.hoursSummaryStatusOpen : styles.hoursSummaryStatusClosed}>{status}</Text>
                        {detail ? <Text style={styles.hoursSummaryDetail}>{detail}</Text> : null}
                        <ChevronDown size={14} color="#166534" style={styles.hoursSummaryChevron} />
                      </TouchableOpacity>
                      <Modal
                        visible={hoursDropdownVisible}
                        transparent
                        animationType="slide"
                        statusBarTranslucent
                        onRequestClose={() => setHoursDropdownVisible(false)}
                      >
                        <View style={styles.hoursSheetRoot}>
                          <Pressable
                            style={styles.hoursSheetBackdrop}
                            onPress={() => setHoursDropdownVisible(false)}
                            accessibilityLabel="Dismiss opening hours"
                          />
                          {/* Full-bleed white sheet to screen bottom (same pattern as DigitalReceipts detail sheet); safe area only inside scroll */}
                          <View style={styles.hoursSheetCard}>
                            <View style={styles.hoursSheetCardInner}>
                              <View style={styles.hoursSheetGrabber} />
                              <View style={styles.hoursSheetHeader}>
                                <View style={styles.hoursSheetHeaderLeft}>
                                  <View style={styles.hoursSheetIconCircle}>
                                    <Clock size={22} color="#166534" strokeWidth={2.2} />
                                  </View>
                                  <View style={styles.hoursSheetHeaderText}>
                                    <Text style={styles.hoursSheetTitle}>Opening hours</Text>
                                    <Text style={styles.hoursSheetSubtitle} numberOfLines={2}>
                                      Today · {dayLabel(getCurrentDayName())}{" "}
                                      <Text style={styles.hoursSheetSubtitleEm}>{formatDayHours(todayEntry)}</Text>
                                    </Text>
                                  </View>
                                </View>
                                <TouchableOpacity
                                  style={styles.hoursSheetCloseBtn}
                                  onPress={() => setHoursDropdownVisible(false)}
                                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                  accessibilityLabel="Close"
                                >
                                  <X size={20} color="#64748B" strokeWidth={2.2} />
                                </TouchableOpacity>
                              </View>
                              <ScrollView
                                style={styles.hoursSheetScroll}
                                contentContainerStyle={[
                                  styles.hoursSheetScrollContent,
                                  { paddingBottom: 16 + Math.max(insets.bottom, Platform.OS === "android" ? 12 : 0) },
                                ]}
                                showsVerticalScrollIndicator={false}
                                bounces={false}
                              >
                                {getOrderedDaysForDropdown().map((day, idx, arr) => {
                                  const entry = hoursMap.get(day);
                                  const isCurrentDay = day === getCurrentDayName();
                                  const isLast = idx === arr.length - 1;
                                  return (
                                    <View
                                      key={day}
                                      style={[
                                        styles.hoursSheetRow,
                                        isCurrentDay && styles.hoursSheetRowCurrent,
                                        !isCurrentDay && !isLast && styles.hoursSheetRowDivider,
                                      ]}
                                    >
                                      <View style={styles.hoursSheetDayCol}>
                                        {isCurrentDay ? (
                                          <View style={styles.hoursSheetTodayPill}>
                                            <Text style={styles.hoursSheetTodayPillText}>Today</Text>
                                          </View>
                                        ) : null}
                                        <Text
                                          style={[styles.hoursSheetDay, isCurrentDay && styles.hoursSheetDayActive]}
                                        >
                                          {dayLabel(day)}
                                        </Text>
                                      </View>
                                      <Text
                                        style={[
                                          styles.hoursSheetHours,
                                          isCurrentDay && styles.hoursSheetHoursActive,
                                        ]}
                                      >
                                        {formatDayHours(entry)}
                                      </Text>
                                    </View>
                                  );
                                })}
                              </ScrollView>
                            </View>
                          </View>
                        </View>
                      </Modal>
                    </>
                  );
                })()}
              </View>

              {/* Owner-created store ad carousel under Hours when no fuel prices */}
              {storeAdItems.length > 0 && !hasFuelPrices && renderStoreAdsCarousel()}

              {/* Gas station prices: Regular / Midgrade / Diesel cash, US format $X.XX⁹ */}
              {(() => {
                const raw = stationData?.raw;
                const cats = raw?.categories || (raw?.category ? [raw.category] : []);
                const isGasStation = cats.some(isGasStationCategory);
                const prices = raw?.effectiveGasStationPrices;
                const fallback = raw?.effectiveGasStationPrice ?? raw?.gasStationPrice;
                const regularCash = prices?.regularCash ?? (fallback != null ? Number(fallback) : undefined);
                const midgradeCash = prices?.midgradeCash;
                const dieselCash = prices?.dieselCash;
                const priceUnit = raw?.gasStationPriceUnit === "GALLON" ? "gal" : "L";
                const fmt = (v: number | undefined | null) => (v != null && Number.isFinite(Number(v))) ? Number(v).toFixed(2) : "";
                if (!isGasStation) return null;
                const openEditModal = () => {
                  setReportPriceRegularCash(fmt(regularCash));
                  setReportPriceRegularCredit(fmt(prices?.regularCredit));
                  setReportPriceMidgradeCash(fmt(midgradeCash));
                  setReportPriceMidgradeCredit(fmt(prices?.midgradeCredit));
                  setReportPriceDieselCash(fmt(dieselCash));
                  setReportPriceDieselCredit(fmt(prices?.dieselCredit));
                  setGasPriceEditVisible(true);
                };
                const grades = [
                  { label: 'Regular', cash: regularCash, color: '#166534', bg: '#F0FDF4', border: '#BBF7D0', headerBg: '#DCFCE7' },
                  { label: 'Midgrade', cash: midgradeCash, color: '#B45309', bg: '#FFFBEB', border: '#FDE68A', headerBg: '#FEF3C7' },
                  { label: 'Diesel', cash: dieselCash, color: '#1D4ED8', bg: '#EFF6FF', border: '#BFDBFE', headerBg: '#DBEAFE' },
                ];
                return (
                  <View style={styles.gasPriceSection}>
                    {/* Header */}
                    <View style={styles.gasPriceSectionHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' }}>
                          <Fuel size={14} color="#166534" />
                        </View>
                        <View>
                          <Text style={styles.gasPriceLabel}>Fuel Prices</Text>
                          <Text style={{ fontSize: 10, color: '#94A3B8', fontWeight: '500' }}>Cash · per {priceUnit}</Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        style={styles.gasPriceEditBtn}
                        onPress={openEditModal}
                        activeOpacity={0.7}
                      >
                        <Pencil size={12} color="#166534" strokeWidth={2} />
                        <Text style={{ fontSize: 11, color: '#166534', fontWeight: '600', marginLeft: 4 }}>Update</Text>
                      </TouchableOpacity>
                    </View>
                    {/* Three grade cards */}
                    <View style={styles.gasPriceGrid}>
                      {grades.map(({ label, cash, color, bg, border, headerBg }) => (
                        <TouchableOpacity
                          key={label}
                          style={[styles.gasPriceGradeCard, { backgroundColor: bg, borderColor: border }]}
                          onPress={openEditModal}
                          activeOpacity={0.8}
                        >
                          <View style={[styles.gasPriceGradeCardHeader, { backgroundColor: headerBg }]}>
                            <Text style={[styles.gasPriceGradeCardLabel, { color }]}>{label}</Text>
                          </View>
                          <View style={styles.gasPriceGradeCardBody}>
                            <Text style={[styles.gasPriceGradeCardValue, { color }]}>
                              {cash != null ? `$${Number(cash).toFixed(2)}⁹` : '—'}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>

                    {/* Owner-created store ad carousel under prices when fuel prices exist */}
                    {storeAdItems.length > 0 && hasFuelPrices && renderStoreAdsCarousel({ embeddedInFuel: true })}
                  </View>
                );
              })()}
            </View>
          </View>

        </View>

        {/* Metrics Row */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <View style={[styles.metricIconBg, styles.metricIconBgGreen]}>
              <MapPin size={18} color="#166534" strokeWidth={2.5} />
            </View>
            <Text style={styles.metricValue}>{stationData?.distance || "—"}</Text>
            <Text style={styles.metricLabel}>Distance</Text>
          </View>

          <View style={styles.metricDivider} />

          <View style={styles.metricCard}>
            <View style={[styles.metricIconBg, styles.metricIconBgBlue]}>
              <Clock size={18} color="#0284C7" strokeWidth={2.5} />
            </View>
            <Text style={styles.metricValue}>{stationData?.eta || "—"}</Text>
            <Text style={styles.metricLabel}>Drive</Text>
          </View>

          <View style={styles.metricDivider} />

          <TouchableOpacity
            style={styles.metricCard}
            onPress={() => setReviewsVisible(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.metricIconBg, styles.metricIconBgYellow]}>
              <LucideStar size={18} color="#D97706" fill="#D97706" strokeWidth={2} />
            </View>
            <Text style={styles.metricValue}>{stationData?.rating?.toFixed(1) || "—"}</Text>
            <Text style={styles.metricLabel}>{(reviews.length || stationData?.reviewsCount || 0)} Reviews</Text>
          </TouchableOpacity>
        </View>

        {/* Get Directions & Share */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#166534' }]}
            onPress={openGoogleMaps}
            activeOpacity={0.85}
          >
            <Navigation size={20} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={styles.actionBtnText}>Get Directions</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtnOutline}
            onPress={handleShare}
            activeOpacity={0.85}
          >
            <Share2 size={18} color="#166534" strokeWidth={2.5} />
            <Text style={styles.actionBtnOutlineText}>Share</Text>
          </TouchableOpacity>
        </View>

        {isCoffeeStreakPartnerStore(stationData?.raw as { isStreakPartner?: unknown; status?: unknown }) ? (
          <TouchableOpacity
            style={coffeeStreakBanner.touchWrap}
            activeOpacity={0.92}
            onPress={() =>
              (navigation as any).navigate("coffee-streak", {
                storeId: stationId,
                storeName: stationData?.name,
              })
            }
          >
            <LinearGradient
              colors={["#FFFBEB", "#F0FDF4", "#DCFCE7"]}
              locations={[0, 0.45, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={coffeeStreakBanner.gradient}
            >
              <View style={coffeeStreakBanner.iconWrap}>
                <LinearGradient
                  colors={["#22C55E", "#166534", "#14532D"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={coffeeStreakBanner.iconGradient}
                >
                  <Coffee size={24} color="#FFFFFF" strokeWidth={2.2} />
                </LinearGradient>
                <View style={coffeeStreakBanner.rewardBadge}>
                  <Sparkles size={12} color="#FFFFFF" strokeWidth={2.5} />
                </View>
              </View>
              <View style={coffeeStreakBanner.textWrap}>
                <Text style={coffeeStreakBanner.kicker}>Rewards program</Text>
                <Text style={coffeeStreakBanner.title}>Coffee Streak</Text>
                <Text style={coffeeStreakBanner.subtitle}>
                  Buy 7 days in a row — unlock a free coffee
                </Text>
              </View>
              <View style={coffeeStreakBanner.ctaCircle}>
                <ChevronRight size={20} color="#166534" strokeWidth={2.5} />
              </View>
            </LinearGradient>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 3. SEARCH & FILTERS - Integrated into Drawer */}
      <View style={styles.searchContainer}>
        <View style={styles.searchHeaderRow}>
          <View style={styles.searchBar}>
            <SearchIcon size={18} color="#166534" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products..."
              placeholderTextColor={SEARCH_BAR_LAYOUT.placeholderColor}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.viewToggleContainer}>
            <TouchableOpacity
              style={[styles.viewToggleBtn, viewMode === 'grid' && styles.viewToggleBtnActive]}
              onPress={() => setViewMode('grid')}
              activeOpacity={0.7}
            >
              <LayoutGrid size={16} color={viewMode === 'grid' ? '#FFFFFF' : '#166534'} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.viewToggleBtn, viewMode === 'list' && styles.viewToggleBtnActive]}
              onPress={() => setViewMode('list')}
              activeOpacity={0.7}
            >
              <List size={16} color={viewMode === 'list' ? '#FFFFFF' : '#166534'} />
            </TouchableOpacity>
          </View>
        </View>

        {items.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabScroll}
          >
            <TouchableOpacity
              style={[styles.tabItem, selectedCategory === "all" && styles.tabItemSelected]}
              onPress={() => setSelectedCategory("all")}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, selectedCategory === "all" && styles.tabTextSelected]}>
                All
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabItem, showDealsOnly && styles.tabItemSelected]}
              onPress={() => setShowDealsOnly((prev) => !prev)}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, showDealsOnly && styles.tabTextSelected]}>
                Limited Deal
              </Text>
            </TouchableOpacity>
            {orderedProductCategories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.tabItem, selectedCategory === cat && styles.tabItemSelected]}
                onPress={() => setSelectedCategory(cat)}
                activeOpacity={0.7}
              >
                <Text style={[styles.tabText, selectedCategory === cat && styles.tabTextSelected]}>
                  {String(cat).charAt(0).toUpperCase() + String(cat).slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {(loadingProducts || items.length > 0) && (
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.sectionIconContainer}>
              <Package size={18} color="#166534" />
            </View>
            <Text style={styles.sectionTitle}>Products</Text>
          </View>
          {!loadingProducts && (
            <View style={styles.productHeaderActions}>
              <View style={styles.productCountBadge}>
                <Text style={styles.productCountText}>{filteredItems.length}</Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* 4. SOLID BACKGROUND – same radius as header for one continuous sheet */}
      <View style={styles.drawerBaseBg} />
    </View>
  );

  const renderProduct = ({ item }: { item: any }) => (
    <StationProductGridItem
      item={item}
      navigation={navigation}
      stationId={stationId ?? ""}
    />
  );

  const renderProductList = ({ item }: { item: any }) => (
    <StationProductListItem
      item={item}
      navigation={navigation}
      stationId={stationId ?? ""}
    />
  );

  // Minimal skeleton – gradient hero (no weird overlay), content card below in flow
  const MinimalSkeleton = () => {
    const shimmerAnim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
      Animated.loop(
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    }, []);
    const shimmerX = shimmerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [-220, 220],
    });
    const shimmerOpacity = shimmerAnim.interpolate({
      inputRange: [0, 0.45, 0.5, 0.55, 1],
      outputRange: [0.25, 0.5, 0.6, 0.5, 0.25],
    });
    const Shimmer = ({ style }: { style: any }) => (
      <View style={[styles.skeletonBase, style]}>
        <Animated.View
          style={[styles.shimmerOverlay, { transform: [{ translateX: shimmerX }], opacity: shimmerOpacity }]}
        />
      </View>
    );
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
        {/* Hero: normal flow (no absolute) so content below is visible */}
        <View style={styles.skeletonHeroBlock}>
          <LinearGradient
            colors={['#ECFDF5', '#DCFCE7', '#BBF7D0']}
            style={StyleSheet.absoluteFillObject}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
          <View style={styles.skeletonHeroIconWrap}>
            <View style={{ opacity: 0.7 }}>
              <Store size={36} color="#166534" strokeWidth={1.5} />
            </View>
          </View>
        </View>
        <View style={styles.floatingHeader}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <View style={styles.floatingButton}>
              <Ionicons name="arrow-back" size={24} color="#1E293B" />
            </View>
          </TouchableOpacity>
          <View style={[styles.floatingButton, { opacity: 0.85 }]} />
        </View>
        <View style={styles.skeletonCard}>
          <Shimmer style={styles.skeletonLineLarge} />
          <Shimmer style={styles.skeletonLineMedium} />
          <View style={styles.skeletonPillsRow}>
            <Shimmer style={styles.skeletonPill} />
            <Shimmer style={styles.skeletonPill} />
            <Shimmer style={styles.skeletonPill} />
          </View>
        </View>
      </View>
    );
  };

  // Product grid skeleton – premium cards with gradient image + icon
  const ProductGridSkeleton = () => {
    const shimmerAnim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
      Animated.loop(
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    }, []);
    const shimmerX = shimmerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [-220, 220],
    });
    const shimmerOpacity = shimmerAnim.interpolate({
      inputRange: [0, 0.45, 0.5, 0.55, 1],
      outputRange: [0.2, 0.5, 0.65, 0.5, 0.2],
    });
    const Shimmer = ({ style }: { style: any }) => (
      <View style={[styles.skeletonBase, style]}>
        <Animated.View
          style={[styles.shimmerOverlay, { transform: [{ translateX: shimmerX }], opacity: shimmerOpacity }]}
        />
      </View>
    );
    const CARD_WIDTH = (Dimensions.get("window").width - 44 - 12) / 2;
    return (
      <View style={{ paddingHorizontal: 22, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingBottom: 24, backgroundColor: STATION_PROFILE_PAGE_BG }}>
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <View key={i} style={[styles.skeletonProductCardOuter, { width: CARD_WIDTH, marginBottom: 20 }]}>
            <View style={styles.skeletonProductImage}>
              <LinearGradient
                colors={['#ECFDF5', '#DCFCE7']}
                style={StyleSheet.absoluteFillObject}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
              <View style={{ position: 'absolute', top: '50%', left: '50%', marginTop: -20, marginLeft: -20, opacity: 0.6 }}>
                <Package size={40} color="#166534" strokeWidth={1.5} />
              </View>
              <Animated.View
                pointerEvents="none"
                style={[StyleSheet.absoluteFillObject, styles.shimmerOverlay, { transform: [{ translateX: shimmerX }], opacity: shimmerOpacity }]}
              />
            </View>
            <View style={[styles.prodContent, styles.skeletonProductContent]}>
              <Shimmer style={styles.skeletonProductLine1} />
              <Shimmer style={styles.skeletonProductLine2} />
            </View>
          </View>
        ))}
      </View>
    );
  };

  if (loading) {
    return <StationProfileScreenSkeleton />;
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorStateCard}>
          <View style={styles.errorStateIconWrap}>
            <Store size={44} color="#94A3B8" strokeWidth={1.5} />
          </View>
          <Text style={styles.errorStateTitle}>Store not found</Text>
          <Text style={styles.errorStateMessage}>
            This store may have been removed or the link is incorrect. Try searching again or go back.
          </Text>
          <TouchableOpacity
            style={styles.errorStateButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.85}
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
            <Text style={styles.errorStateButtonText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 1. TOP IMAGE SECTION (with Carousel) */}
      <View style={styles.imageHeaderContainer}>
        {stationData?.images && stationData.images.length > 0 && !headerImageError ? (
          <Animated.View style={[styles.imageCarouselContainer, { opacity: fadeAnim }]}>
            <Image
              source={{ uri: stationData.images[currentImageIndex] }}
              onError={() => setHeaderImageError(true)}
              style={styles.imageHeader}
              resizeMode="cover"
            />
          </Animated.View>
        ) : (
          <View style={[styles.imageHeader, { backgroundColor: '#DCFCE7', justifyContent: 'center', alignItems: 'center' }]}>
            <Image
              source={getStorePlaceholder(stationId ?? stationData?.name)}
              style={styles.imageHeader}
              resizeMode="cover"
            />
          </View>
        )}
        <LinearGradient
          colors={['rgba(0,0,0,0.45)', 'transparent', 'transparent', 'rgba(0,0,0,0.2)']}
          style={styles.imageHeaderOverlay}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        />
        {/* Carousel dot indicators */}
        {stationData?.images && stationData.images.length > 1 && (
          <View style={styles.carouselDotsContainer}>
            {stationData.images.map((_: any, i: number) => (
              <View
                key={i}
                style={[styles.carouselDot, i === currentImageIndex && styles.carouselDotActive]}
              />
            ))}
          </View>
        )}
      </View>

      <Animated.View
        style={[
          styles.stickyHeaderBar,
          {
            opacity: scrollY.interpolate({
              inputRange: [180, 240],
              outputRange: [0, 1],
              extrapolate: 'clamp'
            })
          }
        ]}
      >
        <View style={styles.stickyHeaderBackground} />
        <View style={styles.stickyHeaderPatternWrap} pointerEvents="none">
          <View style={styles.stickyHeaderDecorCircle1} />
          <View style={styles.stickyHeaderDecorCircle2} />
        </View>
        <View style={styles.stickyHeaderContent}>
          <Text style={styles.stickyHeaderTitle} numberOfLines={1}>
            {stationData?.name}
          </Text>
        </View>
      </Animated.View>

      <View style={styles.floatingHeader}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <View style={styles.floatingButton}>
            <Ionicons name="arrow-back" size={24} color="#1E293B" />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleLike}
          activeOpacity={0.8}
        >
          <View style={styles.floatingButton}>
            <Ionicons
              name={isLiked ? "heart" : "heart-outline"}
              size={24}
              color={isLiked ? "#EF4444" : "#1E293B"}
            />
          </View>
        </TouchableOpacity>
      </View>

      <Animated.FlatList
        key={viewMode}
        data={filteredItems}
        renderItem={viewMode === 'grid' ? renderProduct : renderProductList}
        keyExtractor={item => item.id}
        numColumns={viewMode === 'grid' ? 2 : 1}
        columnWrapperStyle={viewMode === 'grid' ? { justifyContent: 'space-between', paddingHorizontal: 22, backgroundColor: STATION_PROFILE_PAGE_BG } : null}
        contentContainerStyle={styles.productsGrid}
        ListHeaderComponent={renderHeader()}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        ListFooterComponent={<View style={{ height: 100, backgroundColor: STATION_PROFILE_PAGE_BG }} />}
        ListEmptyComponent={
          loadingProducts ? (
            <ProductGridSkeleton />
          ) : (
            <View style={[styles.emptyState, { backgroundColor: STATION_PROFILE_PAGE_BG, marginTop: 0, paddingTop: 40 }]}>
              <View style={styles.emptyIconBg}>
                <View style={styles.emptyIconGlow} />
                <LinearGradient
                  colors={['#ECFDF5', '#DCFCE7', '#BBF7D0']}
                  style={StyleSheet.absoluteFillObject}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                />
                <View style={styles.emptyIconInner}>
                  <Package size={44} color="#166534" strokeWidth={2} />
                </View>
              </View>
              <Text style={styles.emptyStateText}>
                {showDealsOnly ? 'No Deal Products Found' : searchQuery ? 'No Products Found' : 'No Products Available'}
              </Text>
              <Text style={styles.emptyStateSubtext}>
                {showDealsOnly
                  ? 'No active deals are available for this store right now. Try turning off Deals filter.'
                  : searchQuery
                    ? 'Try searching with different keywords or browse other categories'
                    : 'This store doesn\'t have any products listed yet. Check back later!'}
              </Text>
            </View>
          )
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
                  <LucideStar size={16} color="#166534" fill="#166534" strokeWidth={2} />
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
                <Ionicons name="close" size={16} color="#64748B" />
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
                            size={12}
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
                    <ActivityIndicator size="small" color="#166534" />
                  </View>
                ) : null
              }
              ListEmptyComponent={
                <View style={styles.emptyReviewsContainer}>
                  <LucideStar size={32} color="#CBD5E1" />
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
              <View style={styles.writeReviewButtonIcon}>
                <Ionicons name="create" size={15} color="#FFFFFF" />
              </View>
              <Text style={styles.writeReviewButtonText}>Write a Review</Text>
              <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Fuel prices — bottom sheet (same pattern as opening hours) */}
      <Modal
        visible={gasPriceEditVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setGasPriceEditVisible(false)}
        statusBarTranslucent
      >
        <View style={styles.gasPriceSheetRoot}>
          <Pressable
            style={styles.gasPriceSheetBackdrop}
            onPress={() => setGasPriceEditVisible(false)}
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
                        {stationData?.name}
                      </Text>
                      <Text style={styles.gasPriceSheetMeta}>
                        Cash & credit · per {stationData?.raw?.gasStationPriceUnit === "GALLON" ? "gal" : "L"}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.hoursSheetCloseBtn}
                    onPress={() => setGasPriceEditVisible(false)}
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
                    { label: "Regular", cash: reportPriceRegularCash, setCash: setReportPriceRegularCash, credit: reportPriceRegularCredit, setCredit: setReportPriceRegularCredit, color: "#166534", bg: "#DCFCE7" },
                    { label: "Midgrade", cash: reportPriceMidgradeCash, setCash: setReportPriceMidgradeCash, credit: reportPriceMidgradeCredit, setCredit: setReportPriceMidgradeCredit, color: "#D97706", bg: "#FEF3C7" },
                    { label: "Diesel", cash: reportPriceDieselCash, setCash: setReportPriceDieselCash, credit: reportPriceDieselCredit, setCredit: setReportPriceDieselCredit, color: "#1D4ED8", bg: "#DBEAFE" },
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
                    onPress={handleSubmitGasPrice}
                    disabled={submittingGasPrice}
                    style={[styles.gasPriceSheetSubmitBtn, submittingGasPrice && styles.gasPriceSheetSubmitBtnDisabled]}
                    activeOpacity={0.88}
                  >
                    {submittingGasPrice ? (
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

      {/* Write Review Modal */}
      <Modal
        visible={writeReviewVisible}
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={() => {
          setWriteReviewVisible(false);
          setSelectedRating(0);
          setReviewText("");
          setExistingReviewId(null);
        }}
      >
        <View style={writeReviewOverlayWrapper}>
          <View style={writeReviewOverlayBg} />
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
            keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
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
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.writeReviewScrollContent}
                >
                  {/* Compact Header with Store and User */}
                  <View style={styles.writeReviewHeader}>
                    <View style={styles.writeReviewHeaderLeft}>
                      <View style={styles.writeReviewStoreIconContainer}>
                        <Store size={20} color="#166534" />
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
                      <ActivityIndicator size="large" color="#166534" />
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
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Bottom Navigation Bar */}
      <StandaloneBottomBar />
    </View>
  );
};

export default StationProfile;
