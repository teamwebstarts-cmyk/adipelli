import React, { useState, useEffect, useRef, useMemo } from "react";
import { IProduct } from "@adipeli/shared-types/src/product";
import { IStore } from "@adipeli/shared-types/src/store";
import {
  Text,
  TextInput,
  FlatList,
  Platform,
  UIManager,
  LayoutAnimation,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  View,
  StatusBar,
  Dimensions,
  ActivityIndicator
} from 'react-native';
import * as Location from 'expo-location';
import { Search, Package, MapPin, Clock, Star, Zap, TrendingUp, Heart, User, Bell, Navigation, Info } from 'lucide-react-native';
import * as LucideIcons from "lucide-react-native";
import { styles } from "./styles";
import { useNavigation } from '@react-navigation/native';
import { LocationModal } from "../Dashboard/LocationModal";
//category service import
import { categoryService, storeService, locationService } from "../../services";
import type { ICategory } from "@adipeli/shared-types/src/category";

import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AppTabParamList } from "@adipeli/shared-types/src/navigation";
import { searchService } from "../../services";

type NavProp = NativeStackNavigationProp<AppTabParamList>;
const { width } = Dimensions.get('window');

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Simple debounce hook
function useDebounced<T>(value: T, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export default function CustomerHomeScreen() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("Bhopal");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSearchType, setSelectedSearchType] = useState<
    "product" | "station" | null
  >(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  const [suggestions, setSuggestions] = useState<{
    products: any[];
    stations: any[];
  }>({
    products: [],
    stations: [],
  });

  const [nearestStores, setNearestStores] = useState<(IStore & { distanceMeters?: number })[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);
  const navigation = useNavigation<NavProp>();

  

  // API-driven products (state the UI reads)
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);

  // location modal state
  const [locationSearchQuery, setLocationSearchQuery] = useState("");
  const debouncedLocationQuery = useDebounced(locationSearchQuery, 320);
  const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
  const [isSearchingLocations, setIsSearchingLocations] = useState(false);

  // keep a ref to the current fetch controller + results
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false); 
  const [lastSuggestions, setLastSuggestions] = useState<any[]>([]);
  const [showSuggestionSpinner, setShowSuggestionSpinner] = useState(false);

  const reqIdRef = useRef<number>(0);

  // sample nearbyStations/product data kept for other UI
  const nearbyStations = [
    {
      id: 1,
      name: "Shell Gas Station",
      distance: "0.5 mi",
      rating: 4.8,
      reviews: 234,
      popular: ["Red Bull", "Marlboro", "Doritos"],
      openNow: true,
      time: "5 min",
      discount: "20% OFF",
      color: "#EC4899",
    },
    {
      id: 2,
      name: "BP Express",
      distance: "1.2 mi",
      rating: 4.6,
      reviews: 189,
      popular: ["Monster", "Juul Pods", "Snickers"],
      openNow: true,
      time: "8 min",
      discount: "FREE Delivery",
      color: "#8B5CF6",
    },
    {
      id: 3,
      name: "Chevron Mart",
      distance: "1.8 mi",
      rating: 4.7,
      reviews: 312,
      popular: ["Coca-Cola", "Pringles", "Camel"],
      openNow: false,
      time: "12 min",
      discount: null,
      color: "#06B6D4",
    },
  ];

  // loadNearestStores: query backend with the given coords (used when user selects a place)
  const loadNearestStores = async (lat: number, lng: number, label?: string) => {
    try {
      setLoadingStores(true);
      console.log("loadNearestStores called with", { lat, lng });
      const data = await storeService.getNearestStores({
        lat,
        lng,
        radius: 500000,
      });

      if (Platform.OS === "ios") {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      }
      setNearestStores(Array.isArray(data) ? data : []);
      if (label) setSelectedLocation(label);
    } catch (err) {
      console.error("loadNearestStores error:", err);
      setNearestStores([]);
    } finally {
      setLoadingStores(false);
    }
  };

  // When user selects an autocomplete suggestion
  const onSelectPlaceSuggestion = async (suggestion: any) => {
    try {
      setIsSearchingLocations(true);

      if (!suggestion?.placeId) {
        console.warn("Invalid suggestion selected", suggestion);
        return;
      }

      const pd = await locationService.fetchPlaceDetailsOnce(suggestion.placeId);
      if (!pd) throw new Error("Place details not found");

      // Some Google suggestions have city inside structured_formatting.main_text
      const cityName = suggestion.structured_formatting?.main_text ?? suggestion.description?.split(",")[0]?.trim() ?? "";

      setSelectedLocation(cityName);
      setLocationSearchQuery("");
      setLocationSuggestions([]);
      setShowLocationModal(false);

      await loadNearestStores(pd.lat, pd.lng, suggestion.description);
    } catch (err) {
      console.error("select place error:", err);
    } finally {
      setIsSearchingLocations(false);
    }
  };

  // Use device location (returns coords)
  const getDeviceLocation = async () => {
    try {
      // request permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.warn("Permission not granted");
        return undefined;
      }

      // get current position
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      console.log("Current location:", loc.coords);

      return {
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
      };
    } catch (err) {
      console.warn("getDeviceLocation error", err);
      return undefined;
    }
  };

  // Current Location action used in modal
  const handleUseCurrentLocation = async () => {
    try {
      // indicate modal-level loading
      setIsSearchingLocations(true);

      // request coords
      const coords = await getDeviceLocation();

      if (!coords) {
        console.warn("handleUseCurrentLocation: could not get coords");
        // keep modal open and show message if you want (user denied/failed)
        setIsSearchingLocations(false);
        return;
      }

      // we have coords — start loading stores while modal remains open and shows spinner
      console.log("Using device coords:", coords);

      await loadNearestStores(coords.lat, coords.lng, "Current Location");

      // after stores loaded, update location state and close modal
      setSelectedLocation("Current Location");
      setIsSearchingLocations(false);
      setShowLocationModal(false);
    } catch (err) {
      console.error("handleUseCurrentLocation error:", err);
      setIsSearchingLocations(false);
    }
  };


  const modalListData = useMemo(() => {
    const q = debouncedLocationQuery?.trim();

    // If there's no typing, return an empty list (no nearestStores fallback)
    if (!q) {
      return [];
    }

    // When typing, prefer live suggestions; fallback to lastSuggestions if none
    const activeSuggestions = locationSuggestions.length ? locationSuggestions : lastSuggestions;

    return activeSuggestions.map((s: any) => ({
      id: s.placeId,
      name: s.description,
      state: s.structured_formatting?.secondary_text || "",
      distance: "—",
      lat: s.lat,
      lng: s.lng,
      raw: s,
    }));
  }, [debouncedLocationQuery, locationSuggestions, lastSuggestions]);


  // mountedRef to avoid setting state after unmount
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // AUTOCOMPLETE: debounced effect (single, robust)
  useEffect(() => {
    const q = debouncedLocationQuery?.trim();
    console.log("DEBUG debounced query =", q);

    // cancel/clear when query empty
    if (!q) {
      setLocationSuggestions([]);
      setIsSearchingLocations(false);
      setIsFetchingSuggestions(false);
      setShowSuggestionSpinner(false);
      return;
    }

    let mounted = true;
    let localReqId = ++reqIdRef.current;

    // small delay so we don't show spinner for very-fast responses (avoid micro-flash)
    const spinnerTimer = setTimeout(() => {
      if (mounted && localReqId === reqIdRef.current) setShowSuggestionSpinner(true);
    }, 180);

    (async () => {
      try {
        setIsSearchingLocations(true);
        setIsFetchingSuggestions(true);

        const results = await locationService.searchOnce(q);

        // ignore stale responses
        if (!mounted || reqIdRef.current !== localReqId) {
          return;
        }

        const safe: any[] = Array.isArray(results) ? results : [];

        // update both live and last-known good suggestions
        setLocationSuggestions(safe);
        setLastSuggestions(safe);
      } catch (err) {
        console.warn("autocomplete error:", err);
        // on error: keep lastSuggestions (do NOT clear) so UI remains stable
        if (mounted && reqIdRef.current === localReqId) {
          setLocationSuggestions([]); // keep current suggestions empty but lastSuggestions remains
        }
      } finally {
        if (mounted && reqIdRef.current === localReqId) {
          clearTimeout(spinnerTimer);
          setShowSuggestionSpinner(false);
          setIsSearchingLocations(false);
          setIsFetchingSuggestions(false);
        }
      }
    })();

    return () => {
      mounted = false;
      // stale request will be ignored via reqIdRef check
      clearTimeout(spinnerTimer);
    };
  }, [debouncedLocationQuery]);


  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setIsLoading(true);
        const res = await categoryService.find();
        if (!mounted) return;
        const ui: any[] = res.map((c) => {
          // cast LucideIcons to any for dynamic index to avoid TS7053
          const Icon = (LucideIcons as any)[c.icon] || (LucideIcons as any)["Cigarette"];
          return {
            _id: c._id?.toString() || c.name,
            name: c.name,
            icon: Icon,
            gradient: c.bgGradient || "#7C3AED",
          };
        });
        setCategories(ui)
        await loadNearestStores(22.9678, 76.0536);
      } catch (err) {
        console.error("Failed to load categories", err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  // Get search suggestions (both products and stations)
  const getSearchSuggestions = async () => {
    if (!searchQuery.trim()) {
      return { products: [], stations: [] };
    }

    try {
      const response = await searchService.suggest({
        q: searchQuery,
        limit: 10,
        types: "both",
      });

      // ensure array shape
      return {
        products: response.products || [],
        stations: response.stations || [],
      };
    } catch (err) {
      console.error("Search suggestion error:", err);
      return { products: [], stations: [] };
    }
  };

  // debounce logic
  const debounceRef = useRef<number | null>(null);
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions({ products: [], stations: [] });
      return;
    }

    // clear previous
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // debounce 300ms
    debounceRef.current = setTimeout(async () => {
      const result: any = await getSearchSuggestions();
      setSuggestions(result);
    }, 300) as unknown as number;

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  const hasAnySuggestions =
    suggestions.products?.length > 0 || suggestions.stations?.length > 0;

  // Filter locations based on search
  const filteredStations =
    selectedSearchType === "station" && searchQuery.trim()
      ? (nearbyStations ?? []).filter((station) => {
        const name = station?.name?.toLowerCase() ?? "";
        return name.includes(searchQuery.toLowerCase());
      })
      : [];

  // When user taps a suggestion item -> call this
  const handleSearch = async (productId: string) => {
    if (!productId || !productId.toString().trim()) return;

    setIsLoading(true);
    try {
      const data = await searchService.getByProductId(productId);

      const mapped: any[] = [];
      if (data && data.product) {
        // create product entry with availability array normalized for UI
        const productObj: any = {
          id: data.product._id ?? data.product.productId ?? productId,
          productId: data.product.productId ?? null,
          name: data.product.name,
          image: (data.product.images && data.product.images[0]) || null,
          category: data.product.category ?? null,
          availability: (data.availability || []).map((a: any) => ({
            inventoryId: a.inventoryId,
            stationId: a.stationId,
            stationName: a.stationName,
            address: a.address,
            location: a.location,
            quantity: a.quantity ?? 0,
            sku: a.sku ?? null,
            status: a.status ?? null,
            lastUpdatedAt: a.lastUpdatedAt ?? null,
            inStock: !!a.inStock || (a.quantity && a.quantity > 0),
            price: a.price ?? null,
            currency: a.currency ?? "INR",
            distance: a.distance ?? null,
            color: a.color ?? undefined,
            rating: a.rating ?? undefined,
            reviews: a.reviews ?? undefined,
            discount: a.discount ?? null,
            time: a.time ?? null,
            popular: a.popular ?? [],
          })),
        };

        mapped.push(productObj);
      }

      setFilteredProducts(mapped);
      setSearchQuery(data?.product?.name ?? productId);
      setShowSuggestions(false);
      setShowSearchResults(true);
      setSelectedSearchType("product");
    } catch (err) {
      console.error("handleSearch error:", err);
      setFilteredProducts([]);
      setShowSearchResults(true);
      setSelectedSearchType("product");
    } finally {
      setIsLoading(false);
    }
  };

  const CategoryCard = ({ item }: any) => {
    const Icon = item.icon;
    const isSelected = selectedCategory === item._id;

    return (
      <TouchableOpacity
        style={styles.categoryCard}
        onPress={() => setSelectedCategory(isSelected ? null : item._id)}
        activeOpacity={0.8}
      >
        <View
          style={[styles.categoryGradient, { backgroundColor: item.gradient }]}
        >
          <View style={styles.categoryShine} />
          <Icon color="#FFFFFF" size={36} strokeWidth={2.5} />
        </View>
        <Text style={styles.categoryName}>{item.name}</Text>
        {isSelected && (
          <View style={[styles.selectedDot, { backgroundColor: item.gradient }]} />
        )}
      </TouchableOpacity>
    );
  };

  const transformStoreToStation = (store: any) => {
    if (!store) return null;

    // --- Distance ---
    const distanceText =
      store._distanceText ??
      (typeof store._distanceMeters === "number"
        ? (store._distanceMeters < 1000
          ? `${Math.round(store._distanceMeters)} min`
          : `${(store._distanceMeters / 1000).toFixed(1)} km`)
        : "—");

    // --- Short Time Format (inline, no helper function) ---
    let timeText = "N/A";

    if (store._durationText) {
      // Convert "1 hour 20 mins" → "1h 20m"
      timeText = store._durationText
        .replace(/hours?/gi, "h")
        .replace(/mins?/gi, "min")
        .replace(/\s+/g, " ")
        .trim();
    } else if (typeof store._durationSeconds === "number") {
      const mins = Math.round(store._durationSeconds / 60);
      const h = Math.floor(mins / 60);
      const m = mins % 60;

      if (h > 0 && m > 0) timeText = `${h}h ${m}min`;
      else if (h > 0) timeText = `${h}h`;
      else timeText = `${m}min`;
    } else if (typeof store._distanceMeters === "number") {
      // Fallback duration based on walking-ish speed (80m/min)
      const mins = Math.round(store._distanceMeters / 80);
      const h = Math.floor(mins / 60);
      const m = mins % 60;

      if (h > 0 && m > 0) timeText = `${h}h ${m}min`;
      else if (h > 0) timeText = `${h}h`;
      else timeText = `${m}min`;
    }

    // --- Ratings ---
    const ratingAvg =
      store.rating && typeof store.rating.avg === "number"
        ? store.rating.avg
        : 0;

    const ratingCount =
      store.rating && typeof store.rating.count === "number"
        ? store.rating.count
        : 0;

    // --- Final object ---
    return {
      id: store.id ?? store._id ?? String(Math.random()).slice(2),
      name: store.name ?? store.storeName ?? "Unknown",
      distance: distanceText,
      time: timeText, // ❤️ short time text
      rating: ratingAvg,
      reviews: ratingCount,
      lat: store.lat ?? null,
      lng: store.lng ?? null,
      mapsUrl: store.mapsUrl ?? null,
      openNow: typeof store.openNow === "boolean" ? store.openNow : true,
      discount: store.discount ?? null,
      popular: Array.isArray(store.popular) ? store.popular : ["Snacks", "Drinks"],
      color: store.color ?? "#8B5CF6",
    };
  };

  interface productStationCardProps {
    product: any;
    station: any;
  }

  const ProductStationCard: React.FC<productStationCardProps> = ({
  product,
  station,
}) => {
  // station.stationId may be number or string/objectid; compare as string
  const stationDetails = nearbyStations.find(
    (s) =>
      String(s.id) === String(station.stationId) ||
      String(s.id) === String(station.stationId?._id) ||
      String(s.id) === String(station.stationId?.toString?.())
  );

  return (
    <TouchableOpacity
      style={styles.productStationCard}
      activeOpacity={0.95}
      onPress={() =>
        navigation.navigate("product-details", {
          productId: product.id ?? product._id ?? product.productId,
          stationId: station.stationId,
        })
      }
    >
      <View style={styles.productStationHeader}>
        <View style={styles.productStationLeft}>
          <View style={styles.productImageContainer}>
            {/* If you want to show emoji fallback */}
            <Text style={styles.productEmoji}>{product?.image ?? "🛍️"}</Text>
          </View>

          <View style={styles.productStationInfo}>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.productCategory}>{product.category}</Text>
          </View>
        </View>
      </View>

      <View style={styles.stationDetailsSection}>
        <View style={styles.stationHeaderRow}>
          <View
            style={[
              styles.stationColorDot,
              {
                backgroundColor:
                  stationDetails?.color || station.color || "#8B5CF6",
              },
            ]}
          />
          <Text style={styles.stationNameText}>{station.stationName}</Text>
        </View>

        <View style={styles.productStationMetrics}>
          <View style={styles.metricItem}>
            <MapPin color="#8B5CF6" size={14} strokeWidth={2.5} />
            <Text style={styles.metricItemText}>
              {station.distance ?? stationDetails?.distance ?? "0.5 mi"}
            </Text>
          </View>

          <View style={styles.metricDivider} />

          <View style={styles.metricItem}>
            <Clock color="#06B6D4" size={14} strokeWidth={2.5} />
            <Text style={styles.metricItemText}>
              {station.time ?? stationDetails?.time ?? "5 min"}
            </Text>
          </View>

          <View style={styles.metricDivider} />

          <View style={styles.metricItem}>
            <Star color="#FBBF24" size={14} strokeWidth={2.5} fill="#FBBF24" />
            <Text style={styles.metricItemText}>
              {station.rating ?? stationDetails?.rating ?? "4.5"}
            </Text>
          </View>
        </View>

        <View style={styles.productStationFooter}>
          <View style={styles.priceStockSection}>
            {/* Price removed — show stock badge here instead */}
            <View style={styles.stockBadge}>
              <View
                style={[
                  styles.stockDot,
                  {
                    backgroundColor: station.inStock ? "#10B981" : "#EF4444",
                  },
                ]}
              />
              <Text
                style={[
                  styles.stockText,
                  { color: station.inStock ? "#10B981" : "#EF4444" },
                ]}
              >
                {station.inStock
                  ? `${station.quantity ?? 0} in stock`
                  : "Out of Stock"}
              </Text>
            </View>
          </View>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.detailsButton}
              onPress={() =>
                navigation.navigate("station-profile", {
                  stationId: station.stationId,
                })
              }
            >
              <Info color="#8B5CF6" size={18} strokeWidth={2.5} />
              <Text style={styles.detailsButtonText}>Details</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.directionButton}>
              <Navigation color="#FFFFFF" size={18} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
  };

  const StationCard = ({ station, isSearchResult }: any) => (
    <TouchableOpacity
      style={[styles.stationCard, isSearchResult && styles.searchResultStationCard]}
      activeOpacity={0.95}
      onPress={() =>
        navigation.navigate("station-profile", { stationId: station.id })
      }
    >
      <View style={[styles.stationGlassTop, { backgroundColor: station.color }]}>
        <View style={styles.glassPattern}>
          <View style={[styles.glassCircle, { top: -20, left: -20 }]} />
          <View style={[styles.glassCircle, { bottom: -30, right: -30 }]} />
        </View>

        <View style={styles.badgesRow}>
          {station.openNow ? (
            <View style={styles.statusBadge}>
              <Zap color="#10B981" size={14} strokeWidth={2.5} fill="#10B981" />
              <Text style={styles.statusText}>Open Now</Text>
            </View>
          ) : (
            <View style={[styles.statusBadge, styles.closedBadge]}>
              <Clock color="#EF4444" size={14} strokeWidth={2.5} />
              <Text style={[styles.statusText, styles.closedText]}>Closed</Text>
            </View>
          )}

          {station.discount && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>{station.discount}</Text>
            </View>
          )}
        </View>

        <View style={styles.stationIconContainer}>
          <MapPin color="#FFFFFF" size={28} strokeWidth={2.5} />
        </View>
      </View>

      <View style={styles.stationInfo}>
        <View style={styles.stationHeader}>
          <Text style={styles.stationName}>{station.name}</Text>
          <TouchableOpacity style={styles.favoriteButton}>
            <Heart color="#EC4899" size={20} strokeWidth={2} fill="#EC4899" />
          </TouchableOpacity>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metric}>
            <View style={styles.metricIcon}>
              <Star color="#FBBF24" size={14} strokeWidth={2.5} fill="#FBBF24" />
            </View>
            <Text style={styles.metricText}>{station.rating}</Text>
            <Text style={styles.metricSubtext}>({station.reviews})</Text>
          </View>

          <View style={styles.metricDivider} />

          <View style={styles.metric}>
            <View style={styles.metricIcon}>
              <MapPin color="#8B5CF6" size={14} strokeWidth={2.5} />
            </View>
            <Text style={styles.metricText}>{station.distance}</Text>
          </View>

          <View style={styles.metricDivider} />

          <View style={styles.metric}>
            <View style={styles.metricIcon}>
              <Clock color="#06B6D4" size={14} strokeWidth={2.5} />
            </View>
            <Text style={styles.metricText}>{station.time}</Text>
          </View>
        </View>

        <View style={styles.popularContainer}>
          <View style={styles.popularHeader}>
            <TrendingUp color="#F59E0B" size={16} strokeWidth={2.5} />
            <Text style={styles.popularTitle}>Trending Items</Text>
          </View>
          <View style={styles.popularTags}>
            {(station.popular || []).map((item: string, index: number) => (
              <View key={index} style={styles.popularChip}>
                <Text style={styles.popularChipText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const EmptyState = ({ icon: Icon, title, subtitle }: any) => (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyStateIconContainer}>
        <Icon color="#CBD5E1" size={64} strokeWidth={1.5} />
      </View>
      <Text style={styles.emptyStateTitle}>{title}</Text>
      <Text style={styles.emptyStateSubtitle}>{subtitle}</Text>
    </View>
  );

  const LoadingState = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#8B5CF6" />
      <Text style={styles.loadingText}>Searching...</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      {/* Header with Profile */}
      <View style={styles.headerGradient}>
        <View style={styles.headerPattern}>
          <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
        </View>

        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <Text style={styles.welcomeText}>Hello! 👋</Text>
            <Text style={styles.subHeaderText}>Find what you need</Text>
          </View>

          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.notificationButton}
              onPress={() => navigation.navigate("alerts")}
            >
              <Bell color="#FFFFFF" size={20} strokeWidth={2.5} />
              <View style={styles.notificationDot} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => navigation.navigate("profile")}
            >
              <User color="#7C3AED" size={20} strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Curved Separator with Search Bar */}
      <View style={styles.curvedSection}>
        <View style={styles.curveBackground} />

        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Search color="#8B5CF6" size={20} strokeWidth={2.5} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products, stores..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                setShowSuggestions(text.trim().length > 0);
                setShowSearchResults(false);
                setSelectedSearchType(null);
              }}
              onFocus={() => {
                if (searchQuery.trim().length > 0) {
                  setShowSuggestions(true);
                }
              }}
            />
            <TouchableOpacity
              style={styles.locationButton}
              onPress={() => setShowLocationModal(true)}
            >
              <MapPin color="#8B5CF6" size={16} strokeWidth={2.5} />
              <Text style={styles.locationText}>{selectedLocation}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Loading State */}
        {isLoading && <LoadingState />}

        {/* Search Suggestions Dropdown */}
        {!isLoading && showSuggestions && hasAnySuggestions && (
          <View style={styles.suggestionsContainer}>
            {/* Product Suggestions */}
            {suggestions.products.length > 0 && (
              <View style={styles.suggestionSection}>
                <View style={styles.suggestionHeader}>
                  <Package color="#8B5CF6" size={16} strokeWidth={2.5} />
                  <Text style={styles.suggestionHeaderText}>Products</Text>
                </View>
                {suggestions.products.slice(0, 3).map((product) => (
                  <TouchableOpacity
                    key={`product-${product.id}`}
                    style={styles.suggestionItem}
                    onPress={() =>
                      handleSearch(product.id ?? product.productId)
                    }
                  >
                    <View style={styles.suggestionIcon}>
                      <Text style={styles.suggestionEmoji}>
                        {product.image ?? "🛍️"}
                      </Text>
                    </View>
                    <View style={styles.suggestionContent}>
                      <Text style={styles.suggestionName}>{product.name}</Text>
                      <Text style={styles.suggestionCategory}>
                        {product.category}
                      </Text>
                    </View>
                    <Search color="#CBD5E1" size={16} strokeWidth={2} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Station Suggestions */}
            {suggestions.stations.length > 0 && (
              <View style={styles.suggestionSection}>
                <View style={styles.suggestionHeader}>
                  <MapPin color="#8B5CF6" size={16} strokeWidth={2.5} />
                  <Text style={styles.suggestionHeaderText}>Stations</Text>
                </View>
                {suggestions.stations.slice(0, 3).map((station) => (
                  <TouchableOpacity
                    key={`station-${station.id}`}
                    style={styles.suggestionItem}
                    onPress={() => {
                      setSearchQuery(station.name);
                      setShowSuggestions(false);
                      setShowSearchResults(false);
                      setSelectedSearchType("station");

                      navigation.navigate("station-profile", {
                        stationId: station.id,
                      });
                    }}
                  >
                    <View
                      style={[
                        styles.suggestionIcon,
                        {
                          backgroundColor: (station.color || "#8B5CF6") + "20",
                        },
                      ]}
                    >
                      <MapPin
                        color={station.color || "#8B5CF6"}
                        size={18}
                        strokeWidth={2.5}
                      />
                    </View>
                    <View style={styles.suggestionContent}>
                      <Text style={styles.suggestionName}>{station.name}</Text>
                      <View style={styles.suggestionMeta}>
                        <Star color="#FBBF24" size={12} strokeWidth={2.5} fill="#FBBF24" />
                        <Text style={styles.suggestionMetaText}>{station.rating}</Text>
                        <Text style={styles.suggestionMetaDivider}>•</Text>
                        <Text style={styles.suggestionMetaText}>{station.distance}</Text>
                        {station.openNow && (
                          <>
                            <Text style={styles.suggestionMetaDivider}>•</Text>
                            <Text style={[styles.suggestionMetaText, styles.openNowText]}>Open</Text>
                          </>
                        )}
                      </View>
                    </View>
                    <Search color="#CBD5E1" size={16} strokeWidth={2} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Search Results for Products */}
        {!isLoading &&
          showSearchResults &&
          selectedSearchType === "product" && (
            <View style={styles.searchResultsSection}>
              <View style={styles.sectionHeader}>
                <View style={styles.resultHeaderLeft}>
                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => {
                      setShowSearchResults(false);
                      setSelectedSearchType(null);
                      setSearchQuery("");
                      setFilteredProducts([]);
                    }}
                  >
                    <Text style={styles.backButtonText}>←</Text>
                  </TouchableOpacity>
                  <View>
                    <Text style={styles.sectionTitle}>Product Results</Text>
                    <Text style={styles.sectionSubtitle}>
                      {filteredProducts.length > 0
                        ? `Found at ${filteredProducts.reduce(
                            (acc, p) => acc + (p.availability?.length || 0),
                            0
                          )} locations`
                        : "No results found"}
                    </Text>
                  </View>
                </View>
              </View>

              {filteredProducts.length > 0 ? (
                filteredProducts.map((product) => (
                  <View key={product.id} style={styles.productResultGroup}>
                    {product.availability.map((station: any) => (
                      <ProductStationCard
                        key={`${product.id}-${station.stationId}`}
                        product={product}
                        station={station}
                      />
                    ))}
                  </View>
                ))
              ) : (
                <EmptyState
                  icon={Search}
                  title="No products found"
                  subtitle="Try searching with different keywords or check spelling"
                />
              )}
            </View>
          )}

        {/* Search Results for Stations */}
        {!isLoading && showSearchResults && selectedSearchType === "station" && (
          <View style={styles.searchResultsSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.resultHeaderLeft}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => {
                    setShowSearchResults(false);
                    setSelectedSearchType(null);
                    setSearchQuery("");
                  }}
                >
                  <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>
                <View>
                  <Text style={styles.sectionTitle}>Stations</Text>
                  <Text style={styles.sectionSubtitle}>
                    {filteredStations.length} station{filteredStations.length !== 1 ? "s" : ""} found
                  </Text>
                </View>
              </View>
            </View>

            {filteredStations.length > 0 ? (
              filteredStations.map((station) => (
                <StationCard key={station.id} station={station} isSearchResult={true} />
              ))
            ) : (
              <EmptyState icon={MapPin} title="No stations found" subtitle="Try searching with different keywords" />
            )}
          </View>
        )}

        {/* Categories */}
        {!isLoading && !showSearchResults && !showSuggestions && (
          <View style={styles.categoriesSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Categories</Text>
              <Text style={styles.sectionSubtitle}>Browse by type</Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
              {categories.map((category) => (
                <CategoryCard key={category._id} item={category} />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Stations */}
        {!isLoading && !showSearchResults && !showSuggestions && (
          <View style={styles.stationsSection}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Nearby Stations</Text>
                <Text style={styles.sectionSubtitle}>
                  {(nearestStores ?? []).map(transformStoreToStation).filter((s):s is NonNullable<typeof s> => !!s && s.openNow).length} open • Best deals inside
                </Text>
              </View>
            </View>

            {/* Filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersContainer} contentContainerStyle={styles.filtersContent}>
              <TouchableOpacity style={[styles.filterChip, activeFilter === "all" && styles.filterChipActive]} onPress={() => setActiveFilter("all")}>
                <Text style={[styles.filterText, activeFilter === "all" && styles.filterTextActive]}>All Stations</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.filterChip, activeFilter === "open" && styles.filterChipActive]} onPress={() => setActiveFilter("open")}>
                <Text style={[styles.filterText, activeFilter === "open" && styles.filterTextActive]}>Open Now</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.filterChip, activeFilter === "bestPrice" && styles.filterChipActive]} onPress={() => setActiveFilter("bestPrice")}>
                <Text style={[styles.filterText, activeFilter === "bestPrice" && styles.filterTextActive]}>Best Price</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.filterChip, activeFilter === "nearest" && styles.filterChipActive]} onPress={() => setActiveFilter("nearest")}>
                <Text style={[styles.filterText, activeFilter === "nearest" && styles.filterTextActive]}>Nearest</Text>
              </TouchableOpacity>
            </ScrollView>

            {(nearestStores ?? []).length > 0 ? (
              nearestStores.map((store) => {
                const station = transformStoreToStation(store);
                if (!station) return null;
                return <StationCard key={station.id} station={station} isSearchResult={false} />;
              })
            ) : (
              <EmptyState icon={MapPin} title="No stations nearby" subtitle="Try changing your location to see more stations" />
            )}

          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Location Modal */}
      {showLocationModal && <LocationModal
        locationSearchQuery={locationSearchQuery}
        setLocationSearchQuery={setLocationSearchQuery}
        isSearchingLocations={isSearchingLocations}
        modalListData={modalListData}
        onSelectPlaceSuggestion={onSelectPlaceSuggestion}
        handleUseCurrentLocation={handleUseCurrentLocation}
        setShowLocationModal={setShowLocationModal}
      />}

    </View>
  );
}
