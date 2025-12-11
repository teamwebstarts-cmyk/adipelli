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
import { storeService, inventoryService } from "../../services";

const StationProfile: React.FC = () => {
  const navigation = useNavigation();
  const route: any = useRoute();
  const stationId: string | undefined = route?.params?.stationId;

  // UI / data state
  const [mapVisible, setMapVisible] = useState(false);
  const [reviewsVisible, setReviewsVisible] = useState(false);
  const [selectedTab, setSelectedTab] = useState<
    "available" | "lowStock" | "unavailable"
  >("available");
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
      coordinates = {
        lat: Number(resp.location.lat),
        lng: Number(resp.location.lng),
      };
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
    const reviewsCount =
      resp.rating?.count ??
      (Array.isArray(resp.reviews) ? resp.reviews.length : 0);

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
      // normalize stock
      const stock = Number(it.stock ?? it.qty ?? it.quantity ?? 0);

      // normalize status string if present
      const rawStatus = (it.status ?? it.statusLabel ?? "").toString().toUpperCase();

      // consider common variations
      const statusFromString =
        rawStatus.includes("OUT_OF_STOCK") ||
        rawStatus.includes("OUT") ||
        rawStatus.includes("UNAVAILABLE")
          ? "OUT_OF_STOCK"
          : rawStatus.includes("LOW_STOCK") || rawStatus.includes("LOW")
          ? "LOW_STOCK"
          : rawStatus.includes("IN_STOCK") ||
            rawStatus.includes("INSTOCK") ||
            rawStatus.includes("AVAILABLE") ||
            rawStatus.includes("OK")
          ? "IN_STOCK"
          : null;

      // decide final category using status if available, else numeric stock
      if (statusFromString === "OUT_OF_STOCK") {
        unavailable.push(it);
      } else if (statusFromString === "LOW_STOCK") {
        lowStock.push(it);
      } else if (statusFromString === "IN_STOCK") {
        available.push(it);
      } else {
        // fallback to numeric rules
        if (Number.isFinite(stock)) {
          if (stock === 0) unavailable.push(it);
          else if (stock < 5) lowStock.push(it);
          else available.push(it);
        } else {
          // if nothing to go on, treat as unavailable to be safe
          unavailable.push(it);
        }
      }
    });

    return { available, lowStock, unavailable };
  };


  // Utilities (small helpers reused from earlier normalizers)
  function toNumber(v: any): number {
    if (v == null) return 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }
  function formatCurrency(val: any, currencySymbol = "₹"): string {
    if (val == null || val === "") return `${currencySymbol}0`;
    if (typeof val === "string") {
      if (/[0-9]/.test(val)) return val;
    }
    const n = Number(val);
    if (Number.isFinite(n)) {
      const rounded = Math.round(n * 100) / 100;
      return `${currencySymbol}${rounded}`;
    }
    return String(val ?? "");
  }

  // Map backend inventory.product entry into UI item
  const mapInventoryProductToItem = (p: any) => {
    // p: { productId: Object | populated object, quantity, status, thresholdLow, ... }
    const productObj =
      p.productId && typeof p.productId === "object" ? p.productId : null;
    const quantity = toNumber(p.quantity ?? p.qty ?? p.stock ?? 0);
    // default price from product if available
    const rawPrice = productObj?.price ?? p.price ?? null;
    const price =
      rawPrice != null ? formatCurrency(rawPrice) : formatCurrency(null);
    const images = Array.isArray(productObj?.images)
      ? productObj.images
      : productObj?.images
      ? [productObj.images]
      : [];
    const name =
      productObj?.name ??
      p.name ??
      p.productName ??
      p.title ??
      "Unnamed product";
    const sku = productObj?.skuOrUPC ?? productObj?.sku ?? p.sku ?? null;
    const category = productObj?.category ?? p.category ?? "other";
    const barcode = productObj?.barcode ?? p.barcode ?? null;
    const icon = "📦";

    // normalize status
    const rawStatus = (p.status ?? p.itemStatus ?? "").toString().toUpperCase();
    const status =
      rawStatus === "IN_STOCK" ||
      rawStatus === "INSTOCK" ||
      rawStatus === "OK" ||
      rawStatus === "AVAILABLE"
        ? "IN_STOCK"
        : rawStatus === "LOW_STOCK" || rawStatus === "LOW"
        ? "LOW_STOCK"
        : "OUT_OF_STOCK";

    const statusLabel =
      status === "IN_STOCK"
        ? "In Stock"
        : status === "LOW_STOCK"
        ? "Low Stock"
        : "Out of Stock";

    // id: prefer product _id, else productId string, else fallback
    const productDbId = productObj?._id ?? productObj?.id ?? null;
    const productIdString = productObj?.productId ?? p.productId ?? null;
    const id = String(
      productDbId ?? productIdString ?? `${Date.now()}-${Math.random()}`
    );

    return {
      id,
      _id: productDbId ?? null,
      productIdString,
      name,
      price,
      priceValue: toNumber(rawPrice),
      images,
      image: images[0] ?? "",
      category,
      sku,
      barcode,
      stock: quantity,
      quantity,
      icon,
      available: quantity > 0,
      status,
      statusLabel,
      raw: p,
    };
  };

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
        // fetch store data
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

        // normalize items from store payload first (if store includes embedded items)
        let combinedItems: any[] = [];
        try {
          const nItemsFromStore = (() => {
            // keep your normalizeItems behaviour (light and safe)
            const maybeArray = Array.isArray(resp.products)
              ? resp.products
              : Array.isArray(resp.items)
              ? resp.items
              : Array.isArray(resp.catalog)
              ? resp.catalog
              : [];
            return maybeArray.map((raw: any, idx: number) => {
              // produce minimal normalized item with existing function style
              const id = String(
                raw._id ?? raw.id ?? raw.productId ?? `${Date.now()}-${idx}`
              );
              const name = raw.name ?? raw.title ?? "Unnamed product";
              const price =
                raw.price != null
                  ? formatCurrency(raw.price)
                  : formatCurrency(null);
              const stock = toNumber(raw.stock ?? raw.qty ?? raw.quantity ?? 0);
              return {
                id,
                name,
                price,
                stock,
                category: raw.category ?? "other",
                sku: raw.sku ?? null,
                icon: raw.icon ?? "📦",
                image:
                  raw.image ?? (Array.isArray(raw.images) ? raw.images[0] : ""),
                available: stock > 0,
                status:
                  stock === 0
                    ? "OUT_OF_STOCK"
                    : stock < 5
                    ? "LOW_STOCK"
                    : "IN_STOCK",
                statusLabel:
                  stock === 0
                    ? "Out of Stock"
                    : stock < 5
                    ? `Only ${stock} left`
                    : "In Stock",
                raw,
              };
            });
          })();
          combinedItems = combinedItems.concat(nItemsFromStore);
        } catch (e) {
          // ignore - we'll still attempt inventory fetch
        }

        // fetch inventory for this store (preferred) to get canonical products & quantities
        try {
          const inv = await inventoryService.getByStore(stationId);
          // inv may be { products: [...], storeId: {...}, lastUpdatedAt } or a plain inventory doc
          const invProducts = (inv && inv.products) || inv || [];

          // map inventory products -> UI items
          const mapped = Array.isArray(invProducts)
            ? invProducts.map(mapInventoryProductToItem)
            : [];

          // prefer inventory mapped items (replace duplicates by product id)
          // create a map keyed by id
          const mapById: Record<string, any> = {};
          mapped.forEach((it) => {
            mapById[it.id] = it;
          });
          // also include any store items (that aren't in inventory)
          combinedItems.forEach((it) => {
            if (!mapById[it.id]) mapById[it.id] = it;
          });

          const finalItems = Object.values(mapById);
          setItems(finalItems);
        } catch (invErr) {
          // inventory fetch failed (404 etc). fall back to store-embedded items only
          console.warn(
            "StationProfile: inventoryService.getByStore failed:",
            invErr
          );
          if (combinedItems.length > 0) {
            setItems(combinedItems);
          } else {
            // try to extract products from resp if present in different shapes
            const fallbackProducts = (
              resp.inventory && Array.isArray(resp.inventory.products)
                ? resp.inventory.products
                : []
            ).map(mapInventoryProductToItem);
            if (fallbackProducts.length > 0) setItems(fallbackProducts);
            else setItems([]);
            console.log("StationProfile: no items found in store payload");
          }
        }

        // normalize reviews (light)
        const nReviews = (() => {
          const rawRev = Array.isArray(resp.reviews)
            ? resp.reviews
            : resp.ratings ?? [];
          return (rawRev || []).map((r: any, idx: number) => {
            const id = String(r._id ?? r.id ?? `${Date.now()}-${idx}`);
            const name = r.name ?? r.user?.name ?? "Anonymous";
            const rating = Math.max(
              0,
              Math.min(5, toNumber(r.rating ?? r.stars ?? r.score))
            );
            const comment = (r.comment ?? r.text ?? r.body ?? "").toString();
            const date = r.createdAt ?? r.date ?? undefined;
            let avatar = "";
            if (r.avatar) avatar = r.avatar;
            else {
              const parts = String(name).trim().split(/\s+/);
              avatar =
                parts.length >= 2
                  ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
                  : "👤";
            }
            return { id, name, rating, comment, date, avatar, raw: r };
          });
        })();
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

   const grouped = categorizeItems(items || []);
  const dynamicCategories = [
    { id: "all", name: "All", icon: "apps" },
    ...Array.from(new Set(items.map((i) => i.category || "other"))).map(
      (cat) => ({
        id: cat,
        name: String(cat).charAt(0).toUpperCase() + String(cat).slice(1),
        icon: "apps",
      })
    ),
  ];

  const filteredItems = (grouped[selectedTab] ?? []).filter((item) => {
    const matchesSearch = String(item.name ?? "")
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const renderStars = (rating: number) => (
    <View style={styles.starsContainer}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Ionicons
          key={star}
          name={star <= Math.round(rating) ? "star" : "star-outline"}
          size={16}
          color="#FFB800"
        />
      ))}
    </View>
  );

  const getStockColor = (stock: number, status?: string) => {
    if (status === "OUT_OF_STOCK") return "#FF4444";
    if (status === "LOW_STOCK") return "#FFA726";
    return "#4CAF50";
  };

  const getStockStatus = (stock: number, status?: string) => {
    if (status === "OUT_OF_STOCK") return "Out of Stock";
    if (status === "LOW_STOCK")
      return stock > 0 ? `Only ${stock} left` : "Low Stock";
    return "In Stock";
  };

  const openGoogleMaps = () => {
    const coords = stationData?.coordinates;
    if (!coords) {
      Alert.alert(
        "Location not available",
        "Coordinates not present for this station."
      );
      return;
    }

    const lat =
      coords.lat ??
      coords.latitude ??
      (Array.isArray(coords) ? coords[1] : undefined);
    const lng =
      coords.lng ??
      coords.longitude ??
      (Array.isArray(coords) ? coords[0] : undefined);

    if (lat == null || lng == null) {
      Alert.alert(
        "Location not available",
        "Coordinates not present for this station."
      );
      return;
    }

    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    Linking.openURL(url);
  };

  const renderItem = ({ item }: { item: any }) => {
    const statusColor = getStockColor(item.stock, item.status);
    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => {
          // navigate to product details. send the DB _id if available else productIdString else item.id
          const pid = item._id ?? item.productIdString ?? item.id;
          navigation.navigate("product-details" as any, {
            productId: pid,
            stationId,
          });
        }}
      >
        <View style={styles.itemCard}>
          <View style={styles.itemIconContainer}>
            <Text style={styles.itemIcon}>{item.icon ?? "📦"}</Text>
          </View>
          <View style={styles.itemDetails}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemPrice}>{item.price}</Text>
            {/* optional meta line */}
            {item.sku ? (
              <Text style={styles.itemSku}>SKU: {item.sku}</Text>
            ) : null}
          </View>

          <View
            style={[styles.stockBadge, { backgroundColor: statusColor + "20" }]}
          >
            <View style={[styles.stockDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.stockText, { color: statusColor }]}>
              {item.statusLabel ?? getStockStatus(item.stock, item.status)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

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
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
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

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.headerContainer}>
          {stationData?.image ? (
            <Image
              source={{ uri: stationData.image }}
              style={styles.headerImage}
            />
          ) : (
            <View
              style={[
                styles.headerImage,
                {
                  backgroundColor: "#eee",
                  justifyContent: "center",
                  alignItems: "center",
                },
              ]}
            >
              <Ionicons name="location" size={60} color="#8B5CF6" />
            </View>
          )}
          <LinearGradient
            colors={["rgba(0,0,0,0.3)", "rgba(0,0,0,0.7)"]}
            style={styles.headerGradient}
          />
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <TouchableOpacity
                style={styles.headerButton}
                onPress={() => navigation.goBack()}
              >
                <Ionicons name="arrow-back" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="heart" size={24} color="#FF4D67" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Station Info Card */}
        <View style={styles.stationCard}>
          <View style={styles.stationHeader}>
            <View style={styles.stationTitleRow}>
              <Text style={styles.stationName}>{stationData?.name ?? ""}</Text>
              <View style={styles.openBadge}>
                <View style={styles.openDot} />
                <Text style={styles.openText}>Open</Text>
              </View>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="star" size={18} color="#FFB800" />
              <Text style={styles.statText}>{stationData?.rating ?? 0}</Text>
              <Text style={styles.statSubtext}>
                ({stationData?.reviewsCount ?? 0})
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="location" size={18} color="#8B5CF6" />
              <Text style={styles.statText}>
                {stationData?.distance ? stationData.distance : "0.5 mi"}
              </Text>

              <Text style={styles.statSubtext}>away</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="time-outline" size={18} color="#4CAF50" />
              <Text style={styles.statText}>
                {stationData?.eta ? stationData.eta : "5 min"}
              </Text>

              <Text style={styles.statSubtext}>drive</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.addressRow}
            onPress={() => setMapVisible(true)}
          >
            <Ionicons name="location-outline" size={20} color="#8B5CF6" />
            <Text style={styles.addressText}>{stationData?.address ?? ""}</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.directionButton}
              onPress={openGoogleMaps}
            >
              <LinearGradient
                colors={["#8B5CF6", "#7C3AED"]}
                style={styles.gradientButton}
              >
                <Ionicons name="navigate" size={20} color="#fff" />
                <Text style={styles.directionText}>Directions</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.reviewsButton}
              onPress={() => setReviewsVisible(true)}
            >
              <View style={styles.reviewsButtonContent}>
                <Ionicons name="star" size={20} color="#8B5CF6" />
                <Text style={styles.reviewsButtonText}>Reviews</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Items Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Items Available</Text>
            <Text style={styles.itemCount}>{filteredItems.length} items</Text>
          </View>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#999" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products..."
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <Ionicons name="close-circle" size={20} color="#999" />
              </TouchableOpacity>
            )}
          </View>

          {/* Category Filter */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoryScroll}
          >
            {dynamicCategories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryChip,
                  selectedCategory === cat.id && styles.categoryChipActive,
                ]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Ionicons
                  name={cat.icon as any}
                  size={16}
                  color={selectedCategory === cat.id ? "#fff" : "#8B5CF6"}
                />
                <Text
                  style={[
                    styles.categoryText,
                    selectedCategory === cat.id && styles.categoryTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Stock Tabs */}
          <View style={styles.tabContainer}>
            {[
              {
                key: "available",
                label: "Available",
                count: (grouped.available ?? []).length,
              },
              {
                key: "lowStock",
                label: "Low Stock",
                count: (grouped.lowStock ?? []).length,
              },
              {
                key: "unavailable",
                label: "Unavailable",
                count: (grouped.unavailable ?? []).length,
              },
            ].map((tab) => (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.tab,
                  selectedTab === tab.key && styles.activeTab,
                ]}
                onPress={() => setSelectedTab(tab.key as any)}
              >
                <Text
                  style={[
                    styles.tabText,
                    selectedTab === tab.key && styles.activeTabText,
                  ]}
                >
                  {tab.label}
                </Text>
                <View
                  style={[
                    styles.countBadge,
                    selectedTab === tab.key && styles.countBadgeActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      selectedTab === tab.key && styles.countTextActive,
                    ]}
                  >
                    {tab.count}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <FlatList
            data={filteredItems}
            renderItem={renderItem}
            keyExtractor={(i) => String(i.id)}
            contentContainerStyle={styles.itemsList}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="cube-outline" size={48} color="#ccc" />
                <Text style={styles.emptyText}>No items found</Text>
              </View>
            }
            scrollEnabled={false}
          />
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Map Modal */}
      <Modal
        visible={mapVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setMapVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setMapVisible(false)}
          />
          <View style={styles.mapModal}>
            <View style={styles.modalHandle} />
            <View style={styles.mapHeader}>
              <Text style={styles.mapTitle}>Location</Text>
              <TouchableOpacity onPress={() => setMapVisible(false)}>
                <Ionicons name="close-circle" size={28} color="#999" />
              </TouchableOpacity>
            </View>
            <View style={styles.mapPlaceholder}>
              <Ionicons name="location" size={60} color="#8B5CF6" />
              <Text style={styles.mapPlaceholderText}>{stationData?.name}</Text>
              <Text style={styles.mapAddress}>{stationData?.address}</Text>
            </View>
            <TouchableOpacity
              style={styles.openMapsButton}
              onPress={() => {
                setMapVisible(false);
                openGoogleMaps();
              }}
            >
              <LinearGradient
                colors={["#8B5CF6", "#7C3AED"]}
                style={styles.gradientButton}
              >
                <Ionicons name="navigate" size={20} color="#fff" />
                <Text style={styles.openMapsText}>Open in Google Maps</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Reviews Modal */}
      <Modal
        visible={reviewsVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setReviewsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setReviewsVisible(false)}
          />
          <View style={styles.reviewsModal}>
            <View style={styles.modalHandle} />
            <View style={styles.reviewsModalHeader}>
              <View>
                <Text style={styles.reviewsModalTitle}>Customer Reviews</Text>
                <View style={styles.reviewsRatingRow}>
                  <Text style={styles.largeRating}>
                    {stationData?.rating ?? 0}
                  </Text>
                  <View style={styles.ratingDetails}>
                    {renderStars(Math.floor(stationData?.rating ?? 0))}
                    <Text style={styles.reviewsCount}>
                      {stationData?.reviewsCount ?? 0} reviews
                    </Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity onPress={() => setReviewsVisible(false)}>
                <Ionicons name="close-circle" size={28} color="#999" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={reviews}
              renderItem={renderReview}
              keyExtractor={(r) => String(r.id)}
              contentContainerStyle={styles.reviewsModalList}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default StationProfile;
