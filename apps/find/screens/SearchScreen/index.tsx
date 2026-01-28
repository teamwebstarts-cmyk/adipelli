import React, { useState, useEffect, useRef } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    StatusBar,
    ActivityIndicator,
    Image,
    LayoutAnimation,
    Platform,
    UIManager,
    Keyboard,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
    ArrowLeft,
    X,
    Search,
    Clock,
    ArrowUpLeft,
    Store,
    Package,
    MapPin,
    Star
} from "lucide-react-native";
import * as Location from "expo-location";

import { styles } from "./styles";
import { searchService } from "../../services";
import { StationSuggestion, ProductSuggestion } from "../../services/search";

// Enable animations
if (
    Platform.OS === "android" &&
    UIManager.setLayoutAnimationEnabledExperimental
) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function SearchScreen() {
    const navigation = useNavigation<any>();
    const inputRef = useRef<TextInput>(null);

    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState<any[]>([]);

    // Results
    const [stations, setStations] = useState<StationSuggestion[]>([]);
    const [products, setProducts] = useState<ProductSuggestion[]>([]);

    const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);

    // Initial Setup: Focus input, Load History, Get Location
    useEffect(() => {
        // 1. Focus
        setTimeout(() => {
            inputRef.current?.focus();
        }, 100);

        // 2. History
        loadHistory();

        // 3. Location (Silent)
        (async () => {
            try {
                const lastKnown = await Location.getLastKnownPositionAsync({});
                if (lastKnown) {
                    setLocation({
                        lat: lastKnown.coords.latitude,
                        lng: lastKnown.coords.longitude
                    });
                }
            } catch (e) { /* ignore */ }
        })();
    }, []);

    const loadHistory = async () => {
        try {
            const res = await searchService.getHistory();
            if (res && res.history) {
                setHistory(res.history);
            }
        } catch (e) {
            console.log("Error loading history", e);
        }
    };

    // Search Logic
    useEffect(() => {
        if (!query.trim()) {
            setStations([]);
            setProducts([]);
            return;
        }

        setLoading(true);
        const timeoutId = setTimeout(async () => {
            try {
                const res = await searchService.suggest({
                    q: query,
                    types: "both",
                    lat: location?.lat,
                    lng: location?.lng,
                });

                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setProducts(res?.products || []);
                setStations(res?.stations || []);
            } catch (err) {
                console.warn("Search failed", err);
            } finally {
                setLoading(false);
            }
        }, 300); // 300ms debounce

        return () => clearTimeout(timeoutId);
    }, [query, location]);

    const handleSelectHistory = (item: any) => {
        // Resolve ID from various potential fields
        // Prioritize 'target' (from history API) over 'id'/'_id' (history record ID)
        const targetId = item.target || item.targetId || item.id || item._id || item.stationId || item.productId;

        // Resolve Type (normalize)
        const type = (item.type || "").toLowerCase();

        // Redirection Logic
        if ((type === 'station' || type === 'store') && targetId) {
            navigation.navigate("station-profile", { stationId: targetId });
            return;
        }
        if (type === 'product' && targetId) {
            navigation.navigate("product-availability", { productId: targetId });
            return;
        }

        // Fallback: Populate Search Bar
        // Ensure term is a string to prevent objects breaking TextInput
        const term = item.term || item.name || (typeof item === 'string' ? item : "");
        if (term) {
            setQuery(term);
        }
    };

    const handleSelectProduct = (product: ProductSuggestion) => {
        // Record selection
        searchService.record({
            term: product.name,
            type: 'product',
            targetId: product.id || product.productId
        });
        // Navigate to Availability Screen first
        navigation.navigate("product-availability", { productId: product.id || product.productId });
    };

    const handleSelectStation = (station: StationSuggestion) => {
        // Record selection
        searchService.record({
            term: station.name,
            type: 'station',
            targetId: station.id
        });
        // Navigate
        navigation.navigate("station-profile", { stationId: station.id });
    };

    const handleRemoveHistoryItem = async (id: string) => {
        // Optimistic Update
        setHistory(prev => prev.filter(item => (item.id || item._id) !== id));
        await searchService.removeHistoryItem(id);
    };

    const handleClearHistory = async () => {
        // Optimistic Update
        setHistory([]);
        await searchService.clearHistory();
    };

    const renderHistory = () => {
        if (history.length === 0) return null;

        return (
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Recent Searches</Text>
                    <TouchableOpacity onPress={handleClearHistory}>
                        <Text style={[styles.sectionAction, { color: '#EF4444' }]}>Clear All</Text>
                    </TouchableOpacity>
                </View>
                {history.map((item, index) => {
                    // Determine Type and Style (Normalize)
                    const type = (item.type || "").toLowerCase();
                    const isProduct = type === "product";
                    const isStation = type === "station" || type === "store";

                    // ID for removal
                    const itemId = item.id || item._id;

                    let Icon = Clock;
                    let iconBg = "#F1F5F9";
                    let iconColor = "#94A3B8";
                    let typeLabel = "Search";

                    if (isProduct) {
                        Icon = Package;
                        iconBg = "#E0F2FE"; // Light Blue
                        iconColor = "#0EA5E9"; // Blue
                        typeLabel = "Product";
                    } else if (isStation) {
                        Icon = Store;
                        iconBg = "#F3E8FF"; // Light Purple
                        iconColor = "#7C3AED"; // Purple
                        typeLabel = "Store";
                    }

                    return (
                        <View key={`${itemId || 'hist'}-${index}`} style={styles.row}>
                            <TouchableOpacity
                                style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
                                onPress={() => handleSelectHistory(item)}
                            >
                                <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                                    <Icon size={20} color={iconColor} />
                                </View>
                                <View style={styles.rowContent}>
                                    <Text style={styles.rowTitle} numberOfLines={1}>
                                        {item.term || item}
                                    </Text>
                                    {/* Meta Row: Type Label + Availability */}
                                    <View style={styles.historyMeta}>
                                        <View style={styles.typePill}>
                                            <Text style={styles.typePillText}>{typeLabel}</Text>
                                        </View>
                                        {/* Availability Status: Only for Products */}
                                        {isProduct && (
                                            <Text
                                                style={[
                                                    styles.statusText,
                                                    item.status === 'unavailable' ? styles.statusUnavailable : styles.statusAvailable
                                                ]}
                                            >
                                                {item.status === 'unavailable' ? "Not available nearby" : "Available in nearby stores"}
                                            </Text>
                                        )}
                                    </View>
                                </View>
                            </TouchableOpacity>

                            {/* Remove Button */}
                            <TouchableOpacity
                                style={{ padding: 8 }}
                                onPress={() => handleRemoveHistoryItem(itemId)}
                            >
                                <X size={16} color="#94A3B8" />
                            </TouchableOpacity>
                        </View>
                    );
                })}
            </View>
        );
    };

    const renderProducts = () => {
        if (products.length === 0) return null;

        return (
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Dishes & Products</Text>
                    <Text style={styles.sectionAction}>
                        {products.length > 5 ? `See all ${products.length}` : ""}
                    </Text>
                </View>
                {products.map((p, i) => (
                    <React.Fragment key={p.id || i}>
                        <TouchableOpacity
                            style={styles.row}
                            onPress={() => handleSelectProduct(p)}
                        >
                            {p.image ? (
                                <Image source={{ uri: p.image }} style={styles.productImage} />
                            ) : (
                                <View style={[styles.productImage, { alignItems: 'center', justifyContent: 'center' }]}>
                                    <Package size={20} color="#94A3B8" />
                                </View>
                            )}
                            <View style={styles.rowContent}>
                                <Text style={styles.rowTitle}>{p.name}</Text>
                                <Text style={styles.rowSubtitle}>{p.category || "Dish"}</Text>
                            </View>
                        </TouchableOpacity>
                        {i < products.length - 1 && <View style={styles.separator} />}
                    </React.Fragment>
                ))}
            </View>
        );
    };

    const renderStations = () => {
        if (stations.length === 0) return null;

        return (
            <View style={[styles.section, styles.lastSection]}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Restaurants & Stores</Text>
                </View>
                {stations.map((s, i) => (
                    <React.Fragment key={s.id || i}>
                        <TouchableOpacity
                            style={styles.row}
                            onPress={() => handleSelectStation(s)}
                        >
                            <View style={[styles.iconBox, { backgroundColor: '#F3E8FF' }]}>
                                <Store size={20} color="#7C3AED" />
                            </View>
                            <View style={styles.rowContent}>
                                <Text style={styles.rowTitle}>{s.name}</Text>
                                <View style={styles.rowMeta}>
                                    {/* Safe check for rating to avoid rendering number 0 outside Text */}
                                    {!!s.rating && (
                                        <View style={[styles.metaBadge, { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF3C7' }]}>
                                            <Text style={[styles.metaText, { color: '#B45309', marginRight: 2 }]}>{s.rating}</Text>
                                            <Star size={10} color="#B45309" fill="#B45309" />
                                        </View>
                                    )}
                                    <Text style={styles.rowSubtitle} numberOfLines={1}>
                                        {s.address || s.location || "Nearby"}
                                    </Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                        {i < stations.length - 1 && <View style={styles.separator} />}
                    </React.Fragment>
                ))}
            </View>
        );
    };

    const hasResults = products.length > 0 || stations.length > 0;
    const isTyping = query.length > 0;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            {/* Header */}
            <View style={styles.header}>
                <View style={[styles.searchBarContainer, styles.shadowProp]}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                    >
                        {/* Theme Purple Back Arrow */}
                        <ArrowLeft size={24} color="#7C3AED" />
                    </TouchableOpacity>

                    <TextInput
                        ref={inputRef}
                        style={styles.searchInput}
                        placeholder="Restaurant name or a dish..."
                        placeholderTextColor="#94A3B8"
                        value={query}
                        onChangeText={setQuery}
                        returnKeyType="search"
                    />
                    {query.length > 0 && (
                        <TouchableOpacity
                            style={styles.clearButton}
                            onPress={() => setQuery("")}
                        >
                            <X size={20} color="#64748B" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {/* Loading */}
                {loading && (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="small" color="#7C3AED" />
                    </View>
                )}

                {!loading && !isTyping && renderHistory()}

                {!loading && isTyping && (
                    <>
                        {renderProducts()}
                        {renderStations()}

                        {!hasResults && (
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyTitle}>No matches found</Text>
                                <Text style={styles.emptyText}>
                                    We couldn't find any stores or products matching "{query}".
                                </Text>
                            </View>
                        )}
                    </>
                )}
            </ScrollView>
        </View>
    );
}
