import React, { useState, useRef, useEffect } from "react";
import {
  Text,
  TextInput,
  View,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Animated,
  Platform,
  UIManager,
  ActivityIndicator,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  Search as SearchIcon,
  MapPin,
  Bell,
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
  // New imports for API icons
  AArrowDown,
  Cigarette,
  BriefcaseMedical,
  Wine,
  Zap, // For BellElectric
  Package,
  Leaf, // For Vegan
  X, // New import
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import * as Location from "expo-location";
import { styles } from "./styles";
import { LocationModal } from "./LocationModal";
import { categoryService, searchService } from "../../services";
import { ICategory } from "@adipeli/shared-types/src/category";
import { StationSuggestion, ProductSuggestion } from "../../services/search";
import { SearchDropdown } from "./SearchDropdown";
import { ProductStationCard } from "./ProductStationCard";
import { storeService } from "../../services";

// Enable LayoutAnimation on Android
if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const AD_BANNERS = [
  {
    id: 1,
    title: "Summer Sale",
    description: "Up to 50% off",
    subDescription: "On selected summer items",
    color: "#F3E8FF", // Light Purple
    textColor: "#5B21B6", // Dark Purple
    accentColor: "#7C3AED", // Primary Purple
  },
  {
    id: 2,
    title: "New Arrivals",
    description: "Latest gadgets",
    subDescription: "Explore our tech collection",
    color: "#FCE7F3", // Light Rose
    textColor: "#9D174D", // Dark Rose
    accentColor: "#EC4899", // Primary Rose
  },
];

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

export default function CustomerHomeScreen() {
  const navigation = useNavigation<any>();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showLocationModal, setShowLocationModal] = useState(false);

  // Dynamic Data State
  const [categories, setCategories] = useState<ICategory[]>([]);
  // const [categories, setCategories] = useState<ICategory[]>([]);
  // const [categories, setCategories] = useState<ICategory[]>([]);
  const [stations, setStations] = useState<StationSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStationLoading, setIsStationLoading] = useState(true);
  // Removed unused state vars: showSearchResults, filteredProducts, selectedSearchType

  // Search & Dropdown State
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [searchHistory, setSearchHistory] = useState<any[]>([]);
  const [searchSuggestions, setSearchSuggestions] = useState<{
    stations: StationSuggestion[];
    products: ProductSuggestion[];
  }>({ stations: [], products: [] });

  // Location State
  const [locationName, setLocationName] = useState("Determining...");
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);

  // Animation values
  const scrollY = useRef(new Animated.Value(0)).current;

  // --- 1. Fetch Categories ---
  useEffect(() => {
    // ... categories fetch ...
  }, []);

  // --- 2. Initial Location logic ---
  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.getForegroundPermissionsAsync();
        if (status !== "granted") {
          const res = await Location.requestForegroundPermissionsAsync();
          status = res.status;
        }
        if (status !== "granted") {
          setLocationName("Permission Denied");
          return;
        }

        // 1. Fast: Get Last Known Position
        const lastKnown = await Location.getLastKnownPositionAsync({});
        if (lastKnown) {
          handleLocationUpdate(lastKnown.coords.latitude, lastKnown.coords.longitude, "Current Location");
          // Reverse geocode in background to update name
          Location.reverseGeocodeAsync({
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude
          }).then(places => {
            if (places && places.length > 0) {
              setLocationName(`${places[0].city}, ${places[0].isoCountryCode}`);
            }
          });
        }

        // 2. Accurate: Get Current Position
        const location = await Location.getCurrentPositionAsync({});
        const place = await Location.reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });

        let city = "Current Location";
        if (place && place.length > 0) {
          city = `${place[0].city}, ${place[0].isoCountryCode}`;
        }
        handleLocationUpdate(location.coords.latitude, location.coords.longitude, city);
      } catch (error) {
        // Fallback or ignore if user denied etc
        console.log("Location fetch error", error);
      }
    })();
  }, []);

  // --- 3. Fetch Nearby Stations (Static, ignores search query) ---
  useEffect(() => {
    if (!coordinates) return;

    const fetchStations = async () => {
      setIsStationLoading(true);
      try {
        const nearby = await storeService.getNearestStores({
          lat: coordinates.lat,
          lng: coordinates.lng,
          radius: 10000,
          limit: 20
        });

        const mapped: StationSuggestion[] = nearby.map(s => ({
          id: s._id,
          name: s.name,
          location: s.location,
          distance: s._distanceText || "Nearby",
          time: s._durationText,
          rating: 4.5,
          reviews: 0,
          openNow: true,
          address: (s as any).address
        }));
        setStations(mapped);
      } catch (err) {
        console.error("Failed to fetch stations:", err);
      } finally {
        setIsStationLoading(false);
        setIsLoading(false);
      }
    };

    fetchStations();
  }, [coordinates]);

  // ... (lines 243-557 unchanged)

  /* In render: */
  <TextInput
    style={styles.searchInput}
    placeholder="Search for store, products..."
    placeholderTextColor="#94A3B8"
    value={searchQuery}
    onChangeText={(text) => {
      setSearchQuery(text);
      // if (text === "") { ... logic removed ... }
    }}
    onFocus={() => setIsSearchFocused(true)}
  />

  // --- 4. Search Suggestions Logic ---
  useEffect(() => {
    if (!isSearchFocused) return;

    // Load history when focused but empty
    if (!searchQuery.trim()) {
      searchService.getHistory().then(res => {
        setSearchHistory(res?.history || []);
        setSearchSuggestions({ stations: [], products: [] });
      });
      return;
    }

    // Fetch suggestions when typing
    const fetchSuggestions = async () => {
      setIsSearchLoading(true);
      try {
        const res = await searchService.suggest({
          q: searchQuery,
          types: "both",
          lat: coordinates?.lat,
          lng: coordinates?.lng,
        });

        // Update suggestions & history from result
        setSearchSuggestions({
          stations: res?.stations || [],
          products: res?.products || []
        });

        // If backend returns history matches, show them
        if (res?.historyFirst && Array.isArray(res.historyFirst)) {
          setSearchHistory(res.historyFirst);
        } else {
          // If no specific history matches query, maybe clear history list while searching?
          // Or keep showing recent history? Usually when searching, we only show MATCHING history.
          setSearchHistory([]);
        }

      } catch (e) {
        /* ignore */
      } finally {
        setIsSearchLoading(false);
      }
    };

    const debounce = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(debounce);

  }, [searchQuery, isSearchFocused]);

  const handleSearchSelect = async (type: 'station' | 'product' | 'history', item: any) => {
    if (type === 'history') {
      setSearchQuery(item);
      // Optional: Record re-search of history term?
      // searchService.record({ term: item, type: 'query' });
    } else if (type === 'station') {
      // Record selection
      searchService.record({
        term: item.name,
        type: 'station',
        targetId: item.id
      });
      navigation.navigate("station-profile", { stationId: item.id });
      setIsSearchFocused(false);
    } else if (type === 'product') {
      // Record selection
      searchService.record({
        term: item.name,
        type: 'product',
        targetId: item.id || item.productId
      });
      setIsSearchFocused(false);
      setSearchQuery(item.name);
      // Navigate directly to product if possible, or perform search and navigate
      // Assuming we have a Product Detail screen or Station Profile can show product
      // For now, let's navigate to a product detail screen if it exists or use Search Service logic?
      // Since SearchService.getByProductId returns availability, we likely want to show WHERE it is available.
      // If we removing the "Results View", where do we show this list? 
      // User said "search result... in drop down". 
      // But a single product might be in 5 stores. 
      // If the dropdown only shows the PRODUCT, clicking it must show the availability list.
      // If "no other place", maybe the dropdown EXPANDS? Or we navigate to a new screen "ProductAvailability"?

      // Let's assume we navigate to a new "Search Results" screen or similar if the list is complex.
      // But based on "Undo all things" and "dropdown only", maybe the user wants the dropdown to show the STATIONS that have the product?

      // Actually, standard behavior: Click Product -> Go to "Product Detail" which lists stations.
      // I'll assume navigation to 'product-detail' exists as seen in file list context, or fallback to station profile if product is unique.

      // Let's rely on navigating to a screen that HANDLES the product ID. 
      // Checking file list: screens/Product/index.tsx exists.
      navigation.navigate("product-details", { productId: item.id || item.productId });
    }
  };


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

  const AdBanner = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bannerContainer}
      contentContainerStyle={styles.bannerContent}
      pagingEnabled
    >
      {AD_BANNERS.map((banner) => (
        <View
          key={banner.id}
          style={[styles.adBanner, { backgroundColor: banner.color }]}
        >
          <View style={styles.adContent}>
            <View style={styles.adTextContainer}>
              <Text style={[styles.adTitle, { color: banner.textColor }]}>
                {banner.title}
              </Text>
              <Text style={[styles.adDescription, { color: banner.textColor }]}>
                {banner.description}
              </Text>
              <Text
                style={[styles.adSubDescription, { color: banner.textColor }]}
              >
                {banner.subDescription}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.adButton,
                { backgroundColor: banner.accentColor },
              ]}
              activeOpacity={0.9}
            >
              <Text style={styles.adButtonText}>Shop Now</Text>
              <ArrowRight size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Decorative Elements */}
          <View style={styles.adDecoration}>
            <View style={[styles.glassCircleSmall, { backgroundColor: banner.accentColor }]} />
            <View style={[styles.glassCircleLarge, { backgroundColor: banner.accentColor }]} />
          </View>
        </View>
      ))}
    </ScrollView>
  );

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
          // Use backend color if available, else default rules
          item.bgGradient ? { backgroundColor: item.bgGradient } : (isSelected && styles.categoryPillSelected),
          // Add a border if selected AND using a custom color to indicate selection
          (isSelected && item.bgGradient) && { borderWidth: 2, borderColor: "#1E293B" }
        ]}
        onPress={onPress}
      >
        <IconComponent
          size={20}
          // White icon if selected OR if using a custom background color (assuming they are dark/vibrant)
          color={(isSelected || item.bgGradient) ? "#FFFFFF" : "#64748B"}
          strokeWidth={2}
        />
        <Text
          style={[
            styles.categoryPillText,
            // White text if selected OR if using a custom background color
            (isSelected || item.bgGradient) && { color: "#FFFFFF" }
          ]}
        >
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  };

  const StationCard = ({ station }: { station: StationSuggestion }) => (
    <TouchableOpacity
      style={styles.stationCard}
      activeOpacity={0.95}
      onPress={() =>
        navigation.navigate("station-profile", { stationId: station.id })
      }
    >
      {/* Top Section: Icon | Info | Actions */}
      <View style={styles.cardHeader}>
        {/* Left Icon Box */}
        <View style={styles.iconBox}>
          <MapPin size={24} color="#7C3AED" />
        </View>

        {/* Middle Info */}
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>{station.name}</Text>
          {station.openNow ? (
            <View style={styles.openBadge}>
              <View style={styles.openDot} />
              <Text style={styles.openText}>Open Now</Text>
            </View>
          ) : (
            <View style={[styles.openBadge, styles.closedBadges]}>
              <View style={[styles.openDot, { backgroundColor: "#EF4444" }]} />
              <Text style={[styles.openText, { color: "#EF4444" }]}>
                Closed
              </Text>
            </View>
          )}
        </View>

        {/* Right Actions */}
        <View style={styles.cardActions}>

          <TouchableOpacity style={styles.actionBtnNav}>
            <Navigation size={18} color="#FFFFFF" fill="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom Metrics Section */}
      <View style={styles.metricsContainer}>
        {/* Rating Column */}
        <View style={styles.metricCol}>
          <View style={styles.metricIconBoxRating}>
            <Star size={14} color="#F59E0B" fill="#F59E0B" />
          </View>
          <View>
            <Text style={styles.metricValue}>{station.rating || "New"}</Text>
            <Text style={styles.metricLabel}>{station.reviews || 0} reviews</Text>
          </View>
        </View>

        <View style={styles.vertLine} />

        {/* Distance Column */}
        <View style={styles.metricCol}>
          <View style={styles.metricIconBoxDistance}>
            <MapPin size={14} color="#7C3AED" />
          </View>
          <View>
            <Text style={styles.metricValue}>{station.distance || "-"}</Text>
            <Text style={styles.metricLabel}>Distance</Text>
          </View>
        </View>

        <View style={styles.vertLine} />

        {/* Duration Column */}
        <View style={styles.metricCol}>
          <View style={styles.metricIconBoxDuration}>
            <Clock size={14} color="#06B6D4" />
          </View>
          <View>
            <Text style={styles.metricValue}>{station.time || "-"}</Text>
            <Text style={styles.metricLabel}>Duration</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />

      {/* Modern Gradient Header */}
      <LinearGradient
        colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.locationSelector}
            onPress={() => setShowLocationModal(true)}
          >
            <View style={[styles.locationIconBg, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
              <MapPin size={20} color="#FFFFFF" />
            </View>
            <View>
              <Text style={[styles.locationLabel, { color: 'rgba(255,255,255,0.8)' }]}>Current Location</Text>
              <Text style={[styles.locationValue, { color: '#FFFFFF' }]} numberOfLines={1}>
                {locationName}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[styles.iconButton, { backgroundColor: 'rgba(255,255,255,0.2)' }]}
            onPress={() => navigation.navigate("alerts")}
          >
            <Bell size={20} color="#FFFFFF" />
            <View style={styles.notificationDot} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.profileButton, { backgroundColor: 'rgba(255,255,255,0.2)' }]}
            onPress={() => navigation.navigate("profile")}
          >
            <User size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Search Bar - Fixed at top */}
      <View style={[styles.searchContainer, { zIndex: 20 }]}>
        <View style={styles.searchBar}>
          <SearchIcon size={20} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search for store, products..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
            }}
            onFocus={() => setIsSearchFocused(true)}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => { setSearchQuery(""); setIsSearchFocused(false); }}>
              <X size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
      >
        {/* Ad Banner - Always visible or potentially hidden when search is active? User said "not on other place". 
            Usually dashboard keeps its layout. If search is overlay, body stays. */}
        <AdBanner />

        {/* Nearby Stores Section */}
        <View style={styles.stationsGrid}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Nearby Stores</Text>
            <TouchableOpacity style={styles.seeAllButton} onPress={() => navigation.navigate("favorites")}>
              <Text style={styles.seeAllText}>My Favorites</Text>
              <ArrowRight size={16} color="#7C3AED" />
            </TouchableOpacity>
          </View>

          {isStationLoading ? (
            <ActivityIndicator size="large" color="#7C3AED" style={{ marginTop: 20 }} />
          ) : stations.length > 0 ? (
            stations.map((station) => (
              <StationCard key={station.id} station={station} />
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                No stores found nearby.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <LocationModal
        isVisible={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onSelect={handleLocationSelect}
      />

      {/* Search Dropdown Overlay */}
      <SearchDropdown
        visible={isSearchFocused}
        onClose={() => setIsSearchFocused(false)}
        searchText={searchQuery}
        history={searchHistory}
        stations={searchSuggestions.stations}
        products={searchSuggestions.products}
        loading={isSearchLoading}
        onSelectHistory={(term) => handleSearchSelect('history', term)}
        onSelectStation={(s) => handleSearchSelect('station', s)}
        onSelectProduct={(p) => handleSearchSelect('product', p)}
      />
    </View>
  );
}