import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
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
  ActivityIndicator,
} from "react-native";
import * as Location from "expo-location";
import {
  Search,
  Package,
  MapPin,
  Clock,
  Star,
  Zap,
  TrendingUp,
  Heart,
  User,
  Bell,
  Navigation,
  Info,
} from "lucide-react-native";
import * as LucideIcons from "lucide-react-native";
import { styles } from "./styles";
import { useNavigation } from "@react-navigation/native";
import { LocationModal } from "../Dashboard/LocationModal";
//category service import
import { categoryService, storeService, locationService } from "../../services";
import type { ICategory } from "@adipeli/shared-types/src/category";

import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AppTabParamList } from "@adipeli/shared-types/src/navigation";
import { searchService } from "../../services";

type NavProp = NativeStackNavigationProp<AppTabParamList>;
const { width } = Dimensions.get("window");

// --- CONSTANTS ---
// 1. Defined consistent radius for ALL searches (50km)
const SEARCH_RADIUS_METERS = 50000;

// Enable LayoutAnimation on Android
if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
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

  const [nearestStores, setNearestStores] = useState<
    (IStore & { distanceMeters?: number })[]
  >([]);
  const [loadingStores, setLoadingStores] = useState(false);
  const navigation = useNavigation<NavProp>();

  // 2. Initialize State
  const [selectedCoords, setSelectedCoords] = useState<{
    lat: number;
    lng: number;
  } | null>({ lat: 22.9678, lng: 76.0536 });

  // API-driven products (state the UI reads)
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);

  // location modal state
  const [locationSearchQuery, setLocationSearchQuery] = useState("");
  const debouncedLocationQuery = useDebounced(locationSearchQuery, 320);
  const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
  const [isSearchingLocations, setIsSearchingLocations] = useState(false);
  const [stationResults, setStationResults] = useState<any[]>([]);

  // keep a ref to the current fetch controller + results
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  const [lastSuggestions, setLastSuggestions] = useState<any[]>([]);
  const [showSuggestionSpinner, setShowSuggestionSpinner] = useState(false);
  // 1) add state near other states
  const [historyFirst, setHistoryFirst] = useState<any[]>([]); // NEW

  const reqIdRef = useRef<number>(0);

  // loadNearestStores: query backend with the given coords (used when user selects a place)
  const loadNearestStores = useCallback(
    async (lat: number, lng: number, label?: string) => {
      try {
        setLoadingStores(true);
        console.log("loadNearestStores called with", {
          lat,
          lng,
          radius: SEARCH_RADIUS_METERS,
        });

        // 3. Use Consistent Radius
        const data = await storeService.getNearestStores({
          lat,
          lng,
          radius: SEARCH_RADIUS_METERS,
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
    },
    []
  );

  // When user selects an autocomplete suggestion
  const onSelectPlaceSuggestion = useCallback(
    async (suggestion: any) => {
      try {
        setIsSearchingLocations(true);

        if (!suggestion?.placeId) {
          console.warn("Invalid suggestion selected", suggestion);
          return;
        }

        const pd = await locationService.fetchPlaceDetailsOnce(
          suggestion.placeId
        );
        if (!pd) throw new Error("Place details not found");

        // Update State
        setSelectedCoords({
          lat: pd.lat,
          lng: pd.lng,
        });

        const cityName =
          suggestion.structured_formatting?.main_text ??
          suggestion.description?.split(",")[0]?.trim() ??
          "";

        setSelectedLocation(cityName);
        setLocationSearchQuery("");
        setLocationSuggestions([]);
        setShowLocationModal(false);

        // Trigger store load with new coords
        await loadNearestStores(pd.lat, pd.lng, suggestion.description);
      } catch (err) {
        console.error("select place error:", err);
      } finally {
        setIsSearchingLocations(false);
      }
    },
    [loadNearestStores]
  );

  // Use device location (returns coords)
  const getDeviceLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        console.warn("Permission not granted");
        return undefined;
      }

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
  }, []);

  // Current Location action used in modal
  const handleUseCurrentLocation = useCallback(async () => {
    try {
      setIsSearchingLocations(true);
      const coords = await getDeviceLocation();

      if (!coords) {
        console.warn("handleUseCurrentLocation: could not get coords");
        setIsSearchingLocations(false);
        return;
      }

      setSelectedCoords(coords);
      console.log("Using device coords:", coords);

      await loadNearestStores(coords.lat, coords.lng, "Current Location");

      setSelectedLocation("Current Location");
      setIsSearchingLocations(false);
      setShowLocationModal(false);
    } catch (err) {
      console.error("handleUseCurrentLocation error:", err);
      setIsSearchingLocations(false);
    }
  }, [getDeviceLocation, loadNearestStores]);

  const modalListData = useMemo(() => {
    const q = debouncedLocationQuery?.trim();
    if (!q) return [];
    const activeSuggestions = locationSuggestions.length
      ? locationSuggestions
      : lastSuggestions;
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

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // AUTOCOMPLETE
  useEffect(() => {
    const q = debouncedLocationQuery?.trim();
    if (!q) {
      setLocationSuggestions([]);
      setIsSearchingLocations(false);
      setIsFetchingSuggestions(false);
      setShowSuggestionSpinner(false);
      return;
    }

    let mounted = true;
    let localReqId = ++reqIdRef.current;
    const spinnerTimer = setTimeout(() => {
      if (mounted && localReqId === reqIdRef.current)
        setShowSuggestionSpinner(true);
    }, 180);

    (async () => {
      try {
        setIsSearchingLocations(true);
        setIsFetchingSuggestions(true);
        const results = await locationService.searchOnce(q);
        if (!mounted || reqIdRef.current !== localReqId) return;
        const safe: any[] = Array.isArray(results) ? results : [];
        setLocationSuggestions(safe);
        setLastSuggestions(safe);
      } catch (err) {
        console.warn("autocomplete error:", err);
        if (mounted && reqIdRef.current === localReqId) {
          setLocationSuggestions([]);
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
      clearTimeout(spinnerTimer);
    };
  }, [debouncedLocationQuery]);

  // Initial Data Load
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setIsLoading(true);
        const res = await categoryService.find();
        if (!mounted) return;
        const ui: any[] = res.map((c) => {
          const Icon =
            (LucideIcons as any)[c.icon] || (LucideIcons as any)["Cigarette"];
          return {
            _id: c._id?.toString() || c.name,
            name: c.name,
            icon: Icon,
            gradient: c.bgGradient || "#7C3AED",
          };
        });
        setCategories(ui);

        // 4. Load stores using the initial selectedCoords state, NOT hardcoded values
        if (selectedCoords) {
          await loadNearestStores(selectedCoords.lat, selectedCoords.lng);
        }
      } catch (err) {
        console.error("Failed to load categories", err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [loadNearestStores, selectedCoords]);

  // Get search suggestions
  // 2) update getSearchSuggestions
  const getSearchSuggestions = useCallback(async () => {
    // allow empty q so backend can return historyFirst when user is logged in
    try {
      const response: any = await searchService.suggest({
        q: searchQuery, // can be "" -> backend returns historyFirst if authenticated
        limit: 10,
        types: "both",
        lat: selectedCoords?.lat,
        lng: selectedCoords?.lng,
        radius: SEARCH_RADIUS_METERS,
      });

      // backend controller returns { historyFirst, products, stations }
      if (response) {
        setHistoryFirst(response.historyFirst || []);
        return {
          products: response.products || [],
          stations: response.stations || [],
        };
      }

      return { products: [], stations: [] };
    } catch (err) {
      console.error("Search suggestion error:", err);
      setHistoryFirst([]);
      return { products: [], stations: [] };
    }
  }, [searchQuery, selectedCoords]);

  // debounce logic
  const debounceRef = useRef<number | null>(null);

  // 3) update debounce useEffect so it calls getSearchSuggestions even when searchQuery is empty
  useEffect(() => {
    debounceRef.current = setTimeout(async () => {
      const result: any = await getSearchSuggestions();
      setSuggestions(result);

      if (result.stations) {
        setStationResults(
          result.stations.map((s: any) => ({
            id: s.id,
            name: s.name,
            address: s.address,
            rating: s.rating,
            distance: s.distance,
            time: s.time,
            openNow: s.openNow,
            color: s.color || "#8B5CF6",
            popular: ["Store"],
            reviews: s.reviews || 0,
          }))
        );
      }
    }, 300) as unknown as number;
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchQuery, selectedCoords, getSearchSuggestions]);

  const hasAnySuggestions =
    suggestions.products?.length > 0 || suggestions.stations?.length > 0;

  const filteredStations =
    selectedSearchType === "station" ? stationResults : [];

  // Handle Product Search
  const handleSearch = useCallback(
    async (productId: string) => {
      if (!productId || !productId.toString().trim()) return;

      if (!selectedCoords?.lat || !selectedCoords?.lng) {
        alert("Please enable location to find nearby products.");
        return;
      }

      setIsLoading(true);
      try {
        // 6. Pass Radius and selectedCoords
        const data = await searchService.getByProductId(productId, {
          lat: selectedCoords?.lat,
          lng: selectedCoords?.lng,
          radius: SEARCH_RADIUS_METERS,
        });

        // record search (best-effort)
        try {
          const recTerm = data?.product?.name ?? searchQuery;
          const recTarget =
            data?.product?._id ?? data?.product?.productId ?? productId;
          searchService.record({
            term: recTerm,
            type: "product",
            targetId: recTarget,
          });
        } catch (err) {
          // ignore
        }

        const mapped: any[] = [];
        if (data && data.product) {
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
              _distanceMeters: a._distanceMeters,
              _durationSeconds: a._durationSeconds,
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
    },
    [selectedCoords, searchQuery]
  );
  
type SearchRecordType = "product" | "station" | "query";

  // Utility: record searches (best-effort, swallow errors)
  const recordSearch = useCallback(async (term: string, type: SearchRecordType, targetId: any) => {
    try {
      await searchService.record({
        term,
        type,
        targetId,
      });
    } catch (err) {
      // swallow
    }
  }, []);

  // Reusable handlers moved outside JSX -----------------------------------

  const handleSearchInputFocus = useCallback(async () => {
    // ALWAYS show suggestions UI on focus
    setShowSuggestions(true);

    // If the input is empty, request history-first suggestions immediately
    // (backend returns historyFirst when q === "")
    if (!searchQuery.trim()) {
      try {
        const result = await getSearchSuggestions();
        setSuggestions(result);
        // map stations -> stationResults so station list can render if needed
        if (result.stations) {
          setStationResults(
            result.stations.map((s:any) => ({
              id: s.id,
              name: s.name,
              address: s.address,
              rating: s.rating,
              distance: s.distance,
              time: s.time,
              openNow: s.openNow,
              color: s.color || "#8B5CF6",
              popular: ["Store"],
              reviews: s.reviews || 0,
            }))
          );
        }
      } catch (err) {
        console.warn("fetch history on focus failed", err);
      }
    }
  }, [getSearchSuggestions, searchQuery]);

  const onHistoryItemPress = useCallback(
    async (item: any) => {
      setShowSuggestions(false);

      // PRODUCT SEARCH
      if (item.type === "product") {
        setSearchQuery(item.term);

        await handleSearch(item.target); // productId
        return;
      }

      // STATION SEARCH
      if (item.type === "station") {
        setSearchQuery(item.term);

        navigation.navigate("station-profile", {
          stationId: item.target,
        });
        return;
      }
    },
    [handleSearch, navigation]
  );

  const onProductSuggestionPress = useCallback(
    async (product: any) => {
      await recordSearch(product.name, "product", product.id ?? product.productId);
      await handleSearch(product.id ?? product.productId);
    },
    [handleSearch, recordSearch]
  );

  const onStationSuggestionPress = useCallback(
    async (station: any) => {
      await recordSearch(station.name, "station", station.id);
      setSearchQuery(station.name);
      setShowSuggestions(false);

      navigation.navigate("station-profile", {
        stationId: station.id,
      });
    },
    [navigation, recordSearch]
  );

  // ------------------------------------------------------------------------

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
          <View
            style={[styles.selectedDot, { backgroundColor: item.gradient }]}
          />
        )}
      </TouchableOpacity>
    );
  };

  const transformStoreToStation = (store: any) => {
    if (!store) return null;

    const distanceText =
      store._distanceText ??
      (typeof store._distanceMeters === "number"
        ? store._distanceMeters < 1000
          ? `${Math.round(store._distanceMeters)} min`
          : `${(store._distanceMeters / 1000).toFixed(1)} km`
        : "—");

    let timeText = "N/A";

    if (store._durationText) {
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
      const mins = Math.round(store._distanceMeters / 80);
      const h = Math.floor(mins / 60);
      const m = mins % 60;

      if (h > 0 && m > 0) timeText = `${h}h ${m}min`;
      else if (h > 0) timeText = `${h}h`;
      else timeText = `${m}min`;
    }

    const ratingAvg =
      store.rating && typeof store.rating.avg === "number"
        ? store.rating.avg
        : 0;

    const ratingCount =
      store.rating && typeof store.rating.count === "number"
        ? store.rating.count
        : 0;

    return {
      id: store.id ?? store._id ?? String(Math.random()).slice(2),
      name: store.name ?? store.storeName ?? "Unknown",
      distance: distanceText,
      time: timeText,
      rating: ratingAvg,
      reviews: ratingCount,
      lat: store.lat ?? null,
      lng: store.lng ?? null,
      mapsUrl: store.mapsUrl ?? null,
      openNow: typeof store.openNow === "boolean" ? store.openNow : true,
      discount: store.discount ?? null,
      popular: Array.isArray(store.popular)
        ? store.popular
        : ["Snacks", "Drinks"],
      color: store.color ?? "#8B5CF6",
    };
  };

  interface productStationCardProps {
    product: any;
    station: any;
  }

  // Updated to use stationDetails safely without mock data
  const ProductStationCard: React.FC<productStationCardProps> = ({
    product,
    station,
  }) => {
    // We don't have mock nearbyStations anymore, so we rely on what the API sent us in `station` prop.
    // If we need fallback details, we should find them in `stationResults` or `nearestStores`.
    const stationDetails =
      nearestStores.find((s) => String(s._id) === String(station.stationId)) ||
      {}; // fallback to empty object if not found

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
                  backgroundColor: station.color || "#8B5CF6",
                },
              ]}
            />
            <Text style={styles.stationNameText}>{station.stationName}</Text>
          </View>

          <View style={styles.productStationMetrics}>
            <View style={styles.metricItem}>
              <MapPin color="#8B5CF6" size={14} strokeWidth={2.5} />
              <Text style={styles.metricItemText}>
                {station.distance ?? "—"}
              </Text>
            </View>

            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <Clock color="#06B6D4" size={14} strokeWidth={2.5} />
              <Text style={styles.metricItemText}>{station.time ?? "—"}</Text>
            </View>

            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <Star
                color="#FBBF24"
                size={14}
                strokeWidth={2.5}
                fill="#FBBF24"
              />
              <Text style={styles.metricItemText}>{station.rating ?? "—"}</Text>
            </View>
          </View>

          <View style={styles.productStationFooter}>
            <View style={styles.priceStockSection}>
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
      style={[
        styles.stationCard,
        isSearchResult && styles.searchResultStationCard,
      ]}
      activeOpacity={0.95}
      onPress={() =>
        navigation.navigate("station-profile", {
          stationId: station.id,
          userLat: selectedCoords?.lat,
          userLng: selectedCoords?.lng,
        })
      }
    >
      <View
        style={[styles.stationGlassTop, { backgroundColor: station.color }]}
      >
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
              <Star
                color="#FBBF24"
                size={14}
                strokeWidth={2.5}
                fill="#FBBF24"
              />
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
              onFocus={handleSearchInputFocus}
            />
            <TouchableOpacity
              style={styles.locationButton}
              onPress={() => setShowLocationModal(true)}
            >
              <MapPin color="#8B5CF6" size={16} strokeWidth={2.5} />
              <Text style={styles.locationText}>
                {selectedLocation.split(",")[0].trim()}
              </Text>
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
        {/* Search Suggestions Dropdown */}
        {!isLoading &&
          showSuggestions &&
          (hasAnySuggestions || historyFirst.length > 0) && (
            <View style={styles.suggestionsContainer}>
              {/* ===================== */}
              {/* RECENT SEARCH HISTORY */}
              {/* ===================== */}
              {!searchQuery.trim() && historyFirst.length > 0 && (
                <View style={styles.suggestionSection}>
                  <View style={styles.suggestionHeader}>
                    <Clock color="#8B5CF6" size={16} strokeWidth={2.5} />
                    <Text style={styles.suggestionHeaderText}>
                      Recent Searches
                    </Text>
                  </View>

                  {historyFirst.slice(0, 5).map((item) => (
                    <TouchableOpacity
                      key={`history-${item._id}`}
                      style={styles.suggestionItem}
                      onPress={() => onHistoryItemPress(item)}
                    >
                      <View style={styles.suggestionIcon}>
                        <Text style={styles.suggestionEmoji}>🕘</Text>
                      </View>

                      <View style={styles.suggestionContent}>
                        <Text style={styles.suggestionName}>{item.term}</Text>
                        <Text style={styles.suggestionCategory}>Recent</Text>
                      </View>

                      <Search color="#CBD5E1" size={16} strokeWidth={2} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* ===================== */}
              {/* PRODUCT SUGGESTIONS */}
              {/* ===================== */}
              {searchQuery.trim() && suggestions.products.length > 0 && (
                <View style={styles.suggestionSection}>
                  <View style={styles.suggestionHeader}>
                    <Package color="#8B5CF6" size={16} strokeWidth={2.5} />
                    <Text style={styles.suggestionHeaderText}>Products</Text>
                  </View>

                  {suggestions.products.slice(0, 3).map((product) => (
                    <TouchableOpacity
                      key={`product-${product.id}`}
                      style={styles.suggestionItem}
                      onPress={() => onProductSuggestionPress(product)}
                    >
                      <View style={styles.suggestionIcon}>
                        <Text style={styles.suggestionEmoji}>
                          {product.image ?? "🛍️"}
                        </Text>
                      </View>

                      <View style={styles.suggestionContent}>
                        <Text style={styles.suggestionName}>
                          {product.name}
                        </Text>
                        <Text style={styles.suggestionCategory}>
                          {product.category}
                        </Text>
                      </View>

                      <Search color="#CBD5E1" size={16} strokeWidth={2} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* ===================== */}
              {/* STATION SUGGESTIONS */}
              {/* ===================== */}
              {searchQuery.trim() && suggestions.stations.length > 0 && (
                <View style={styles.suggestionSection}>
                  <View style={styles.suggestionHeader}>
                    <MapPin color="#8B5CF6" size={16} strokeWidth={2.5} />
                    <Text style={styles.suggestionHeaderText}>Stations</Text>
                  </View>

                  {suggestions.stations.slice(0, 3).map((station) => (
                    <TouchableOpacity
                      key={`station-${station.id}`}
                      style={styles.suggestionItem}
                      onPress={() => onStationSuggestionPress(station)}
                    >
                      <View
                        style={[
                          styles.suggestionIcon,
                          {
                            backgroundColor:
                              (station.color || "#8B5CF6") + "20",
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
                        <Text style={styles.suggestionName}>
                          {station.name}
                        </Text>

                        <View style={styles.suggestionMeta}>
                          <Star
                            color="#FBBF24"
                            size={12}
                            strokeWidth={2.5}
                            fill="#FBBF24"
                          />
                          <Text style={styles.suggestionMetaText}>
                            {station.rating}
                          </Text>

                          <Text style={styles.suggestionMetaDivider}>•</Text>

                          <Text style={styles.suggestionMetaText}>
                            {station.distance}
                          </Text>

                          {station.openNow && (
                            <>
                              <Text style={styles.suggestionMetaDivider}>
                                •
                              </Text>
                              <Text
                                style={[
                                  styles.suggestionMetaText,
                                  styles.openNowText,
                                ]}
                              >
                                Open
                              </Text>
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
                    {product.availability.map((station: any, index: number) => (
                      <ProductStationCard
                        key={`${product.id}-${station.stationId}-${index}`}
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
        {!isLoading &&
          showSearchResults &&
          selectedSearchType === "station" && (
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
                      {filteredStations.length} station
                      {filteredStations.length !== 1 ? "s" : ""} found
                    </Text>
                  </View>
                </View>
              </View>

              {filteredStations.length > 0 ? (
                filteredStations.map((station) => (
                  <StationCard
                    key={station.id}
                    station={station}
                    isSearchResult={true}
                  />
                ))
              ) : (
                <EmptyState
                  icon={MapPin}
                  title="No stations found"
                  subtitle="Try searching with different keywords"
                />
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

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesScroll}
            >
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
                  {
                    (nearestStores ?? [])
                      .map(transformStoreToStation)
                      .filter(
                        (s): s is NonNullable<typeof s> => !!s && s.openNow
                      ).length
                  }{" "}
                  open • Best deals inside
                </Text>
              </View>
            </View>

            {/* Filters */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filtersContainer}
              contentContainerStyle={styles.filtersContent}
            >
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  activeFilter === "all" && styles.filterChipActive,
                ]}
                onPress={() => setActiveFilter("all")}
              >
                <Text
                  style={[
                    styles.filterText,
                    activeFilter === "all" && styles.filterTextActive,
                  ]}
                >
                  All Stations
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterChip,
                  activeFilter === "open" && styles.filterChipActive,
                ]}
                onPress={() => setActiveFilter("open")}
              >
                <Text
                  style={[
                    styles.filterText,
                    activeFilter === "open" && styles.filterTextActive,
                  ]}
                >
                  Open Now
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterChip,
                  activeFilter === "bestPrice" && styles.filterChipActive,
                ]}
                onPress={() => setActiveFilter("bestPrice")}
              >
                <Text
                  style={[
                    styles.filterText,
                    activeFilter === "bestPrice" && styles.filterTextActive,
                  ]}
                >
                  Best Price
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterChip,
                  activeFilter === "nearest" && styles.filterChipActive,
                ]}
                onPress={() => setActiveFilter("nearest")}
              >
                <Text
                  style={[
                    styles.filterText,
                    activeFilter === "nearest" && styles.filterTextActive,
                  ]}
                >
                  Nearest
                </Text>
              </TouchableOpacity>
            </ScrollView>

            {(nearestStores ?? []).length > 0 ? (
              nearestStores.map((store) => {
                const station = transformStoreToStation(store);
                if (!station) return null;
                return (
                  <StationCard
                    key={station.id}
                    station={station}
                    isSearchResult={false}
                  />
                );
              })
            ) : (
              <EmptyState
                icon={MapPin}
                title="No stations nearby"
                subtitle="Try changing your location to see more stations"
              />
            )}
          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Location Modal */}
      {showLocationModal && (
        <LocationModal
          locationSearchQuery={locationSearchQuery}
          setLocationSearchQuery={setLocationSearchQuery}
          isSearchingLocations={isSearchingLocations}
          modalListData={modalListData}
          onSelectPlaceSuggestion={onSelectPlaceSuggestion}
          handleUseCurrentLocation={handleUseCurrentLocation}
          setShowLocationModal={setShowLocationModal}
        />
      )}
    </View>
  );
}
