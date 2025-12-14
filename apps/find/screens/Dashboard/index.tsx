import React, { useState, useEffect, useRef } from "react";
import { IProduct } from "@adipeli/shared-types/src/product";
import { IStore } from "@adipeli/shared-types/src/store";
import {
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  View,
  StatusBar,
  Dimensions,
  ActivityIndicator
} from 'react-native';
import { Search, Package, MapPin, Clock, Star, Zap, TrendingUp, Heart, User, Bell, Navigation, Info } from 'lucide-react-native';
import * as LucideIcons from "lucide-react-native";
import { styles } from "./styles";
import { useNavigation } from '@react-navigation/native';

//category service import (not used in current code but kept for future use)
import { categoryService } from "../../services";
import type { ICategory } from "@adipeli/shared-types/src/category";

import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AppTabParamList } from "@adipeli/shared-types/src/navigation";
import { searchService } from "../../services";

type NavProp = NativeStackNavigationProp<AppTabParamList>;

const { width } = Dimensions.get("window");

export default function CustomerHomeScreen() {
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categories, setCategories] = useState([]);
  // const [uiCategories, setUiCategories] = useState([]);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("Bhopal");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSearchType, setSelectedSearchType] = useState<
    "product" | "station" | null
  >(null);
  const [isLoading, setIsLoading] = useState(false);
  const [locationSearchQuery, setLocationSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [suggestions, setSuggestions] = useState<{
    products: any[];
    stations: any[];
  }>({
    products: [],
    stations: [],
  });

  const navigation = useNavigation<NavProp>();

  

  // API-driven products (state the UI reads)
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);

  // const categories = [
  //   { id: 1, name: "Vape", icon: Cigarette, gradient: ["#A78BFA", "#7C3AED"] },
  //   { id: 2, name: "Cigar", icon: Coffee, gradient: ["#FB7185", "#E11D48"] },
  //   { id: 3, name: "Drinks", icon: Wine, gradient: ["#38BDF8", "#0284C7"] },
  //   { id: 4, name: "Snacks", icon: Package, gradient: ["#FBBF24", "#F59E0B"] },
  // ];

  const nearbyLocations = [
    { id: 1, name: "Bhopal", state: "Madhya Pradesh", distance: "Current" },
    { id: 2, name: "New Market", state: "Bhopal", distance: "2.3 km" },
    { id: 3, name: "MP Nagar", state: "Bhopal", distance: "5.1 km" },
    { id: 4, name: "Arera Colony", state: "Bhopal", distance: "7.8 km" },
    { id: 5, name: "Indore", state: "Madhya Pradesh", distance: "195 km" },
  ];

  // demo nearbyStations — UI uses color/rating/popular/time etc.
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

  // static demo products (kept as-is)
  const allProducts = [
    {
      _id: "6932ec3fa88b5caf8e84d713",
      name: "Red Bull Energy Drink",
      category: "Drinks",
      price: "₹120",
      image: "🥤",
      availability: [
        {
          stationId: 1,
          stationName: "Shell Gas Station",
          distance: "0.5 mi",
          inStock: true,
          quantity: 24,
          price: "₹120",
        },
        {
          stationId: 2,
          stationName: "BP Express",
          distance: "1.2 mi",
          inStock: true,
          quantity: 12,
          price: "₹115",
        },
      ],
    },
    {
      id: 2,
      name: "Marlboro Red",
      category: "Cigar",
      price: "₹350",
      image: "🚬",
      availability: [
        {
          stationId: 1,
          stationName: "Shell Gas Station",
          distance: "0.5 mi",
          inStock: true,
          quantity: 48,
          price: "₹350",
        },
        {
          stationId: 3,
          stationName: "Chevron Mart",
          distance: "1.8 mi",
          inStock: false,
          quantity: 0,
          price: "₹345",
        },
      ],
    },
    {
      id: 3,
      name: "Doritos Nacho Cheese",
      category: "Snacks",
      price: "₹40",
      image: "🌮",
      availability: [
        {
          stationId: 1,
          stationName: "Shell Gas Station",
          distance: "0.5 mi",
          inStock: true,
          quantity: 36,
          price: "₹40",
        },
        {
          stationId: 2,
          stationName: "BP Express",
          distance: "1.2 mi",
          inStock: true,
          quantity: 28,
          price: "₹38",
        },
        {
          stationId: 3,
          stationName: "Chevron Mart",
          distance: "1.8 mi",
          inStock: true,
          quantity: 15,
          price: "₹42",
        },
      ],
    },
    {
      id: 4,
      name: "Juul Mint Pods",
      category: "Vape",
      price: "₹899",
      image: "💨",
      availability: [
        {
          stationId: 2,
          stationName: "BP Express",
          distance: "1.2 mi",
          inStock: true,
          quantity: 8,
          price: "₹899",
        },
      ],
    },
    {
      id: 5,
      name: "Monster Energy",
      category: "Drinks",
      price: "₹150",
      image: "⚡",
      availability: [
        {
          stationId: 2,
          stationName: "BP Express",
          distance: "1.2 mi",
          inStock: true,
          quantity: 18,
          price: "₹150",
        },
        {
          stationId: 3,
          stationName: "Chevron Mart",
          distance: "1.8 mi",
          inStock: true,
          quantity: 22,
          price: "₹145",
        },
      ],
    },
    {
      id: 6,
      name: "Coca-Cola 500ml",
      category: "Drinks",
      price: "₹40",
      image: "🥤",
      availability: [
        {
          stationId: 1,
          stationName: "Shell Gas Station",
          distance: "0.5 mi",
          inStock: true,
          quantity: 50,
          price: "₹40",
        },
        {
          stationId: 2,
          stationName: "BP Express",
          distance: "1.2 mi",
          inStock: true,
          quantity: 45,
          price: "₹40",
        },
        {
          stationId: 3,
          stationName: "Chevron Mart",
          distance: "1.8 mi",
          inStock: true,
          quantity: 38,
          price: "₹42",
        },
      ],
    },
    {
      id: 7,
      name: "Pringles Original",
      category: "Snacks",
      price: "₹99",
      image: "🥔",
      availability: [
        {
          stationId: 2,
          stationName: "BP Express",
          distance: "1.2 mi",
          inStock: true,
          quantity: 20,
          price: "₹99",
        },
        {
          stationId: 3,
          stationName: "Chevron Mart",
          distance: "1.8 mi",
          inStock: true,
          quantity: 16,
          price: "₹95",
        },
      ],
    },
    {
      id: 8,
      name: "Camel Blue",
      category: "Cigar",
      price: "₹320",
      image: "🚬",
      availability: [
        {
          stationId: 1,
          stationName: "Shell Gas Station",
          distance: "0.5 mi",
          inStock: true,
          quantity: 32,
          price: "₹320",
        },
        {
          stationId: 3,
          stationName: "Chevron Mart",
          distance: "1.8 mi",
          inStock: true,
          quantity: 28,
          price: "₹315",
        },
      ],
    },
  ];


  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setIsLoading(true);
        const res = await categoryService.find();
        if (!mounted) return;
        const ui : any[] = res.map((c) => {
          const Icon = LucideIcons[c.icon] || LucideIcons["Cigarette"];
          return {
            id: c._id?.toString() || c.name,
            name: c.name,
            icon: Icon,
            gradient: c.bgGradient || "#7C3AED",
          };
        });
        setCategories(ui)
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
  const filteredLocations = locationSearchQuery.trim()
    ? nearbyLocations.filter(
      (location) =>
        location.name
          .toLowerCase()
          .includes(locationSearchQuery.toLowerCase()) ||
        location.state
          .toLowerCase()
          .includes(locationSearchQuery.toLowerCase())
    )
    : nearbyLocations;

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

  const filteredStations =
    selectedSearchType === "station" ? suggestions.stations || [] : [];

  const CategoryCard = ({ item }: any) => {
    const Icon = item.icon;
    const isSelected = selectedCategory === item.id;

    return (
      <TouchableOpacity
        style={styles.categoryCard}
        onPress={() => setSelectedCategory(isSelected ? null : item.id)}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.categoryGradient,
            { backgroundColor: item.gradient },
          ]}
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
      style={[
        styles.stationCard,
        isSearchResult && styles.searchResultStationCard,
      ]}
      activeOpacity={0.95}
      onPress={() =>
        navigation.navigate("station-profile", { stationId: station.id })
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

  const LocationModal = () => (
    <View style={styles.modalOverlay}>
      <TouchableOpacity
        style={styles.modalBackdrop}
        activeOpacity={1}
        onPress={() => setShowLocationModal(false)}
      />
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Select Location</Text>
          <TouchableOpacity onPress={() => setShowLocationModal(false)}>
            <Text style={styles.modalClose}>✕</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.currentLocationButton}
          onPress={() => {
            setSelectedLocation("Current Location");
            setShowLocationModal(false);
          }}
        >
          <View style={styles.currentLocationIcon}>
            <MapPin
              color="#FFFFFF"
              size={20}
              strokeWidth={2.5}
              fill="#8B5CF6"
            />
          </View>
          <View style={styles.currentLocationInfo}>
            <Text style={styles.currentLocationTitle}>
              Use Current Location
            </Text>
            <Text style={styles.currentLocationSubtitle}>
              Auto-detect your location
            </Text>
          </View>
          <Zap color="#8B5CF6" size={20} strokeWidth={2.5} />
        </TouchableOpacity>

        <View style={styles.modalDivider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR SELECT</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.modalSearch}>
          <Search color="#8B5CF6" size={18} strokeWidth={2.5} />
          <TextInput
            style={styles.modalSearchInput}
            placeholder="Search location..."
            placeholderTextColor="#94A3B8"
            value={locationSearchQuery}
            onChangeText={setLocationSearchQuery}
          />
        </View>

        <ScrollView
          style={styles.locationList}
          showsVerticalScrollIndicator={true}
          nestedScrollEnabled={true}
        >
          {filteredLocations.length > 0 ? (
            filteredLocations.map((location) => (
              <TouchableOpacity
                key={location.id}
                style={styles.locationItem}
                onPress={() => {
                  setSelectedLocation(location.name);
                  setShowLocationModal(false);
                  setLocationSearchQuery("");
                }}
              >
                <View style={styles.locationIcon}>
                  <MapPin color="#8B5CF6" size={20} strokeWidth={2.5} />
                </View>
                <View style={styles.locationDetails}>
                  <Text style={styles.locationName}>{location.name}</Text>
                  <Text style={styles.locationState}>{location.state}</Text>
                </View>
                <Text style={styles.locationDistance}>{location.distance}</Text>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyLocationState}>
              <MapPin color="#CBD5E1" size={48} strokeWidth={1.5} />
              <Text style={styles.emptyLocationText}>No locations found</Text>
            </View>
          )}
        </ScrollView>
      </View>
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
                          {station.distance ?? "1.2 mi"}
                        </Text>
                        {station.openNow && (
                          <>
                            <Text style={styles.suggestionMetaDivider}>•</Text>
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
                  {nearbyStations.filter((s) => s.openNow).length} open • Best
                  deals inside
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

            {nearbyStations.length > 0 ? (
              nearbyStations.map((station) => (
                <StationCard key={station.id} station={station} />
              ))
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
      {showLocationModal && <LocationModal />}
    </View>
  );
}
