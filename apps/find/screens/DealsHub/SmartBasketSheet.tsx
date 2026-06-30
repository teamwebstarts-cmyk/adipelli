import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
  Image,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScanSearch, Heart, ChevronDown, ChevronUp, Search, Sparkles, Store, X, Tag, MapPin, Fuel, Clock, Star, Info, Navigation, Package } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { SEARCH_BAR_LAYOUT } from "@/components/search/searchBarAssets";
import { dealsHubService, searchService } from "../../services";
import { resolveImageUrl } from "../../services/utils";
import { getProductPlaceholder } from "../../utils/fallbackImages";


const WINDOW_H = Dimensions.get("window").height;
/** ~72% — shorter sheet, more backdrop visible. */
const SHEET_HEIGHT = Math.round(WINDOW_H * 0.72);
const SMART_BASKET_LOCAL_KEY = "@find/smart-basket-v2";
const DEFAULT_CACHE_TTL_MS = 60 * 60 * 1000;
const POPULAR_SEARCH_KEYWORDS = ["Candies", "Coffee", "Bread", "Chicken", "Soda"] as const;

type ComparisonItem = {
  comparisonKey: string;
  productId: string;
  productName: string;
  productImage?: string;
  brand?: string;
  category?: string;
  bestOffer: IDealCard & { effectivePrice: number };
  offers: Array<IDealCard & { effectivePrice: number }>;
};

let sessionSmartBasketCache:
  | {
      comparisonItems: ComparisonItem[];
      selectedKeys: string[];
      defaultKeys: string[];
      hasManualSelection: boolean;
      savedBasketId: string | null;
      loadedAt: number;
    }
  | null = null;

type SmartBasketSheetProps = {
  visible: boolean;
  lat?: number;
  lng?: number;
  addedItems: IDealCard[];
  onClose: () => void;
  onOpenStore: (storeId: string) => void;
};

function formatMoney(value?: number | null): string {
  if (value == null || !Number.isFinite(Number(value))) return "$0.00";
  return `$${Number(value).toFixed(2)}`;
}

const SmartBasketDropdownRow = ({
  item,
  selectSuggestionAndCompare,
  styles,
}: {
  item: any;
  selectSuggestionAndCompare: (item: any) => void;
  styles: any;
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolved = item.image ? resolveImageUrl(item.image) : null;
  const fallbackId = String(item.comparisonKey ?? item.productName ?? '');
  const placeholder = getProductPlaceholder(fallbackId);

  return (
    <TouchableOpacity
      style={styles.dropdownRow}
      onPress={() => selectSuggestionAndCompare(item)}
      activeOpacity={0.82}
    >
      {resolved && !imgFailed ? (
        <Image
          source={{ uri: resolved }}
          style={styles.productImageSmall}
          resizeMode="cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <Image
          source={placeholder}
          style={styles.productImageSmall}
          resizeMode="cover"
        />
      )}
      <View style={styles.dropdownRowContent}>
        <Text style={styles.dropdownRowTitle}>{item.productName}</Text>
        <View style={styles.dropdownRowMeta}>
          <View style={[styles.metaBadge, { backgroundColor: '#fff5ee' }]}>
            <Text style={[styles.metaText, { color: '#fe5200' }]}>
              {item.category || 'Product'}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const SmartBasketProductImage = ({
  imageUrl,
  fallbackId,
  styles,
}: {
  imageUrl?: string | null;
  fallbackId: string;
  styles: any;
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolved = imageUrl ? resolveImageUrl(imageUrl) : null;
  const placeholder = getProductPlaceholder(fallbackId);

  if (resolved && !imgFailed) {
    return (
      <Image
        source={{ uri: resolved }}
        style={styles.productImage}
        onError={() => setImgFailed(true)}
      />
    );
  }

  return (
    <Image
      source={placeholder}
      style={styles.productImage}
    />
  );
};


export function SmartBasketSheet({
  visible,
  lat,
  lng,
  addedItems,
  onClose,
  onOpenStore,
}: SmartBasketSheetProps) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [comparisonItems, setComparisonItems] = useState<ComparisonItem[]>([]);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [defaultKeys, setDefaultKeys] = useState<string[]>([]);
  const [hasManualSelection, setHasManualSelection] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<
    Array<{
      comparisonKey: string;
      productId: string;
      productName: string;
      category?: string;
      image?: string;
    }>
  >([]);
  const [typeaheadLoading, setTypeaheadLoading] = useState(false);
  const [savedBasketId, setSavedBasketId] = useState<string | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareSearchTerm, setCompareSearchTerm] = useState("");
  // Tracks the result state after user picks a suggestion
  type CompareOutcome =
    | { kind: "multi" }
    | { kind: "single"; storeName: string; price: number | null; productName: string; storeId: string }
    | { kind: "none"; productName: string };
  const [compareOutcome, setCompareOutcome] = useState<CompareOutcome | null>(null);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const initializedRef = useRef(false);
  const searchCardAnim = useRef(new Animated.Value(0)).current;
  const searchFocusAnim = useRef(new Animated.Value(0)).current;
  const suggestionsAnim = useRef(new Animated.Value(0)).current;
  const statusAnim = useRef(new Animated.Value(0)).current;
  const cardsAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  useEffect(() => {
    Animated.timing(searchCardAnim, {
      toValue: visible ? 1 : 0,
      duration: visible ? 280 : 160,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [visible, searchCardAnim]);

  useEffect(() => {
    Animated.timing(searchFocusAnim, {
      toValue: isSearchFocused ? 1 : 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [isSearchFocused, searchFocusAnim]);

  useEffect(() => {
    if (!visible || typeof lat !== "number" || typeof lng !== "number") return;
    let mounted = true;

    const applyState = (payload: {
      comparisonItems: ComparisonItem[];
      selectedKeys: string[];
      defaultKeys: string[];
      hasManualSelection: boolean;
      savedBasketId: string | null;
    }) => {
      setComparisonItems(payload.comparisonItems);
      setSelectedKeys(payload.selectedKeys);
      setDefaultKeys(payload.defaultKeys);
      setHasManualSelection(payload.hasManualSelection);
      setSavedBasketId(payload.savedBasketId);
      setExpandedKey(null);
      setSelectedCategory("All");
      setSuggestions([]);
    };

    const loadDefaultCards = async () => {
      const response = await dealsHubService.searchSmartBasket({
        lat,
        lng,
        maxComparisons: 18,
        excludeProductIds: addedItems.map((item) => String(item.productId)),
      });
      const defaults = (response.comparisonItems || []) as ComparisonItem[];
      const randomTwo = [...defaults].sort(() => Math.random() - 0.5).slice(0, 2).map((item) => item.comparisonKey);
      const payload = {
        comparisonItems: defaults,
        selectedKeys: [],
        defaultKeys: randomTwo,
        hasManualSelection: false,
        savedBasketId: null,
      };
      applyState(payload);
      await AsyncStorage.setItem(
        SMART_BASKET_LOCAL_KEY,
        JSON.stringify({
          ...payload,
          selectedComparisonKeys: [],
          id: null,
          loadedAt: Date.now(),
        })
      );
      sessionSmartBasketCache = { ...payload, loadedAt: Date.now() };
    };

    const hydrate = async () => {
      // Re-open should not re-load repeatedly in same session.
      if (initializedRef.current && sessionSmartBasketCache) {
        applyState(sessionSmartBasketCache);
        return;
      }
      initializedRef.current = true;

      if (sessionSmartBasketCache && Date.now() - sessionSmartBasketCache.loadedAt < DEFAULT_CACHE_TTL_MS) {
        applyState(sessionSmartBasketCache);
        return;
      }

      setLoading(true);
      try {
        const localRaw = await AsyncStorage.getItem(SMART_BASKET_LOCAL_KEY);
        if (localRaw && mounted) {
          const local = JSON.parse(localRaw);
          const localPayload = {
            comparisonItems: Array.isArray(local.comparisonItems) ? local.comparisonItems : [],
            selectedKeys: Array.isArray(local.selectedComparisonKeys) ? local.selectedComparisonKeys : [],
            defaultKeys: Array.isArray(local.defaultKeys) ? local.defaultKeys : [],
            hasManualSelection: Array.isArray(local.selectedComparisonKeys) && local.selectedComparisonKeys.length > 0,
            savedBasketId: typeof local.id === "string" ? local.id : null,
          };
          applyState(localPayload);
          sessionSmartBasketCache = { ...localPayload, loadedAt: Number(local.loadedAt) || Date.now() };
          if (Date.now() - (Number(local.loadedAt) || 0) < DEFAULT_CACHE_TTL_MS) {
            return;
          }
        }

        const saved = await dealsHubService.listSavedSmartBaskets();
        if (!mounted) return;
        const latest = saved[0];
        if (latest) {
          const payload = {
            comparisonItems: (latest.comparisonItems || []) as ComparisonItem[],
            selectedKeys: latest.selectedComparisonKeys || [],
            defaultKeys: [],
            hasManualSelection: (latest.selectedComparisonKeys || []).length > 0,
            savedBasketId: String(latest._id),
          };
          applyState(payload);
          await AsyncStorage.setItem(
            SMART_BASKET_LOCAL_KEY,
            JSON.stringify({
              ...payload,
              selectedComparisonKeys: payload.selectedKeys,
              id: payload.savedBasketId,
              loadedAt: Date.now(),
            })
          );
          sessionSmartBasketCache = { ...payload, loadedAt: Date.now() };
          return;
        }
        await loadDefaultCards();
      } catch (error) {
        console.warn("[DealsHub] smart basket hydrate error:", error);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    hydrate();
    return () => {
      mounted = false;
    };
  }, [visible, lat, lng, addedItems]);

  const categoryOptions = useMemo(() => {
    const categories = Array.from(
      new Set(
        comparisonItems
          .map((item) => item.category?.trim())
          .filter((category): category is string => !!category)
      )
    ).sort((a, b) => a.localeCompare(b));
    return ["All", ...categories];
  }, [comparisonItems]);

  const filteredComparisonItems = useMemo(() => {
    const effectiveKeys = hasManualSelection ? selectedKeys : defaultKeys;
    const selectedSet = new Set(effectiveKeys);
    const selectedOnly = comparisonItems.filter((item) => selectedSet.has(item.comparisonKey));
    if (selectedCategory === "All") return selectedOnly;
    return selectedOnly.filter((item) => item.category === selectedCategory);
  }, [comparisonItems, selectedCategory, selectedKeys, defaultKeys, hasManualSelection]);

  // ── Typeahead: lightweight product name lookup (same API as Dashboard SearchDropdown) ──
  useEffect(() => {
    if (!visible) return;
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    const q = searchQuery.trim();

    // Clear immediately when user empties input
    if (!q) {
      setSuggestions([]);
      setTypeaheadLoading(false);
      return;
    }

    setTypeaheadLoading(true);

    searchDebounce.current = setTimeout(async () => {
      // Cancel any previous in-flight request
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        // Use the SAME lightweight suggest API as the Dashboard search
        // This returns product names instantly without doing price comparison
        const response = await searchService.suggest({
          q,
          types: "product",
          limit: 5,
          ...(typeof lat === "number" && typeof lng === "number" ? { lat, lng } : {}),
        });
        if (controller.signal.aborted) return;

        const products = (response?.products || []) as Array<{
          id?: string;
          _id?: string;
          productId?: string;
          name: string;
          category?: string;
          image?: string;
        }>;

        // Map to suggestion shape, de-duplicate
        const seen = new Set<string>();
        const mapped = products
          .filter((p) => {
            const id = String(p.id || p._id || p.productId || p.name);
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          })
          .slice(0, 5)
          .map((p) => ({
            comparisonKey: String(p.id || p._id || p.productId || ""),
            productId: String(p.id || p._id || p.productId || ""),
            productName: p.name,
            category: p.category,
            image: p.image,
          }));

        setSuggestions(mapped);
      } catch (err: any) {
        if (err?.name === "AbortError") return;
      } finally {
        if (!controller.signal.aborted) setTypeaheadLoading(false);
      }
    }, 200);

    return () => {
      if (searchDebounce.current) clearTimeout(searchDebounce.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [searchQuery, visible, lat, lng]);

  useEffect(() => {
    const showSuggestionsPanel = searchQuery.trim().length >= 1;
    Animated.timing(suggestionsAnim, {
      toValue: showSuggestionsPanel ? 1 : 0,
      duration: showSuggestionsPanel ? 170 : 130,
      easing: showSuggestionsPanel ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [searchQuery, suggestionsAnim]);

  useEffect(() => {
    const showStatus = compareLoading || !!compareOutcome;
    Animated.timing(statusAnim, {
      toValue: showStatus ? 1 : 0,
      duration: showStatus ? 170 : 110,
      easing: showStatus ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [compareLoading, compareOutcome, statusAnim]);

  useEffect(() => {
    const showCards = !loading && searchQuery.trim() === "" && filteredComparisonItems.length > 0;
    Animated.timing(cardsAnim, {
      toValue: showCards ? 1 : 0,
      duration: showCards ? 180 : 90,
      easing: showCards ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [loading, searchQuery, filteredComparisonItems.length, cardsAnim]);

  useEffect(() => {
    if (compareOutcome?.kind !== "none") return;
    const timer = setTimeout(() => {
      setCompareOutcome((prev) => (prev?.kind === "none" ? null : prev));
    }, 2200);
    return () => clearTimeout(timer);
  }, [compareOutcome]);

  useEffect(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  }, [suggestions.length, typeaheadLoading, filteredComparisonItems.length, compareOutcome, compareLoading]);

  const searchModuleAnimatedStyle = useMemo(
    () => ({
      opacity: searchCardAnim,
      transform: [
        {
          translateY: searchCardAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [12, 0],
          }),
        },
        {
          scale: searchFocusAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.01],
          }),
        },
      ],
      shadowOpacity: searchFocusAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.06, 0.12],
      }),
    }),
    [searchCardAnim, searchFocusAnim]
  );

  const suggestionsAnimatedStyle = useMemo(
    () => ({
      opacity: suggestionsAnim,
      transform: [
        {
          translateY: suggestionsAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [-6, 0],
          }),
        },
        {
          scaleY: suggestionsAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.96, 1],
          }),
        },
      ],
    }),
    [suggestionsAnim]
  );

  const statusAnimatedStyle = useMemo(
    () => ({
      opacity: statusAnim,
      transform: [
        {
          translateY: statusAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [8, 0],
          }),
        },
      ],
    }),
    [statusAnim]
  );

  const cardsAnimatedStyle = useMemo(
    () => ({
      opacity: cardsAnim,
      transform: [
        {
          translateY: cardsAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [14, 0],
          }),
        },
      ],
    }),
    [cardsAnim]
  );

  const selectSuggestionAndCompare = async (suggestion: {
    comparisonKey: string;
    productId: string;
    productName: string;
    category?: string;
  }) => {
    if (typeof lat !== "number" || typeof lng !== "number") return;
    setCompareLoading(true);
    setCompareSearchTerm(suggestion.productName);
    setSuggestions([]);
    setSearchQuery("");
    setCompareOutcome(null);
    try {
      const response = await dealsHubService.searchSmartBasket({
        lat,
        lng,
        productIds: [suggestion.productId],
        maxComparisons: 20,
        excludeProductIds: addedItems.map((item) => String(item.productId)),
      });
      const items = (response.comparisonItems || []) as ComparisonItem[];

      if (items.length === 0) {
        // Product not found near user at all
        setCompareOutcome({ kind: "none", productName: suggestion.productName });
        return;
      }

      const allOffers = items.flatMap((i) => i.offers);
      const uniqueStores = new Set(allOffers.map((o) => String(o.storeId)));

      if (uniqueStores.size <= 1) {
        // Available in only one store — show single-store card
        const firstOffer = allOffers[0];
        const hasPrice =
          firstOffer?.effectivePrice != null &&
          Number.isFinite(firstOffer.effectivePrice) &&
          firstOffer.effectivePrice > 0;
        setCompareOutcome({
          kind: "single",
          productName: suggestion.productName,
          storeName: firstOffer?.storeName ?? "Nearby store",
          storeId: String(firstOffer?.storeId ?? ""),
          price: hasPrice ? firstOffer.effectivePrice : null,
        });
        setComparisonItems(items);
        setSelectedKeys(items.map((i) => i.comparisonKey));
        setDefaultKeys([]);
        setHasManualSelection(true);
        setExpandedKey(null);
        return;
      }

      // Multi-store — full comparison
      const keys = items.map((item) => item.comparisonKey);
      setComparisonItems(items);
      setSelectedKeys(keys);
      setDefaultKeys([]);
      setHasManualSelection(true);
      setExpandedKey(keys[0] || null);
      setCompareOutcome({ kind: "multi" });

      const payload = {
        comparisonItems: items,
        selectedKeys: keys,
        defaultKeys: [],
        hasManualSelection: true,
        savedBasketId,
      };
      sessionSmartBasketCache = { ...payload, loadedAt: Date.now() };
      await AsyncStorage.setItem(
        SMART_BASKET_LOCAL_KEY,
        JSON.stringify({
          ...payload,
          selectedComparisonKeys: keys,
          id: savedBasketId,
          loadedAt: Date.now(),
        })
      );
    } catch (error) {
      console.warn("[DealsHub] smart basket compare error:", error);
    } finally {
      setCompareLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSuggestions([]);
    setCompareOutcome(null);
  };

  const handlePopularKeywordPress = (keyword: string) => {
    setSearchQuery(keyword);
    setCompareOutcome(null);
  };

  const saveSelection = async (nextKeys: string[]) => {
    const selectedSet = new Set(nextKeys);
    const selectedItems = comparisonItems.filter((item) => selectedSet.has(item.comparisonKey));
    const payload = {
      name: "My Comparison",
      query: searchQuery.trim() || undefined,
      selectedComparisonKeys: nextKeys,
      comparisonItems: selectedItems,
    };
    try {
      await AsyncStorage.setItem(
        SMART_BASKET_LOCAL_KEY,
        JSON.stringify({ id: savedBasketId, ...payload, defaultKeys, loadedAt: Date.now() })
      );
      if (savedBasketId) {
        await dealsHubService.updateSavedSmartBasket(savedBasketId, payload);
      } else {
        const created = await dealsHubService.createSavedSmartBasket(payload);
        setSavedBasketId(String(created._id));
      }
      sessionSmartBasketCache = {
        comparisonItems,
        selectedKeys: nextKeys,
        defaultKeys,
        hasManualSelection: nextKeys.length > 0,
        savedBasketId: savedBasketId || sessionSmartBasketCache?.savedBasketId || null,
        loadedAt: Date.now(),
      };
    } catch (error) {
      console.warn("[DealsHub] smart basket save error:", error);
    }
  };

  const toggleSaved = (comparisonKey: string) => {
    const nextKeys = selectedKeys.includes(comparisonKey)
      ? selectedKeys.filter((key) => key !== comparisonKey)
      : [...selectedKeys, comparisonKey];
    setSelectedKeys(nextKeys);
    setHasManualSelection(nextKeys.length > 0);
    if (nextKeys.length === 0) {
      const randomTwo = [...comparisonItems].sort(() => Math.random() - 0.5).slice(0, 2).map((item) => item.comparisonKey);
      setDefaultKeys(randomTwo);
    } else {
      setDefaultKeys([]);
    }
    void saveSelection(nextKeys);
  };

  const toggleExpanded = (key: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedKey((prev) => (prev === key ? null : key));
  };

  const padBottom = Math.max(insets.bottom, 14);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <View style={[styles.sheet, { height: SHEET_HEIGHT, paddingBottom: padBottom }]}>
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          <View style={styles.headBar}>
            <View style={styles.headIconCircle}>
              <ScanSearch size={22} color="#fe5200" strokeWidth={2.1} />
            </View>
            <View style={styles.headTextBlock}>
              <Text style={styles.headTitle} numberOfLines={1}>
                Smart Basket
              </Text>
              <Text style={styles.headKicker}>Best price, every product</Text>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <X size={20} color="#475569" strokeWidth={2.2} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
          >


            <Animated.View style={[styles.searchModuleCard, searchModuleAnimatedStyle]}>
              <View style={styles.searchWrap}>
                <View style={[styles.searchInputWrap, searchQuery.length > 0 && styles.searchInputWrapFocused]}>
                  <Search size={16} color="#64748B" strokeWidth={2.2} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() => setIsSearchFocused(false)}
                    placeholder="Search any product…"
                    placeholderTextColor="#94A3B8"
                    style={styles.searchInput}
                    returnKeyType="search"
                    autoCorrect={false}
                    autoCapitalize="none"
                  />
                  {searchQuery.trim().length > 0 ? (
                    <TouchableOpacity onPress={clearSearch} style={styles.clearIconBtn} activeOpacity={0.8}>
                      <X size={13} color="#64748B" />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
              <View style={styles.popularRow}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.popularChipRow}
                >
                  {POPULAR_SEARCH_KEYWORDS.map((keyword, idx) => (
                    <TouchableOpacity
                      key={keyword}
                      onPress={() => handlePopularKeywordPress(keyword)}
                      activeOpacity={0.82}
                      style={[
                        styles.popularChip,
                        idx === 0 && styles.popularChipAccent,
                        searchQuery.trim().toLowerCase() === keyword.toLowerCase() && styles.popularChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.popularChipText,
                          idx === 0 && styles.popularChipTextAccent,
                          searchQuery.trim().toLowerCase() === keyword.toLowerCase() && styles.popularChipTextActive,
                        ]}
                      >
                        {keyword}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </Animated.View>



            {/* ── Typeahead dropdown ────────────────────────────────── */}
            {searchQuery.trim().length >= 1 ? (
              <Animated.View style={[styles.suggestBox, suggestionsAnimatedStyle]}>
                {typeaheadLoading && (
                  <View style={styles.loadingState}>
                    <ActivityIndicator size="small" color="#fe5200" />
                    <View style={styles.loadingTextWrap}>
                      <Text style={styles.loadingText}>Searching products...</Text>
                      <Text style={styles.loadingSubText} numberOfLines={1}>
                        Looking for "{searchQuery.trim()}"
                      </Text>
                    </View>
                  </View>
                )}

                {!typeaheadLoading && suggestions.map((item, idx) => {
                  return (
                    <SmartBasketDropdownRow
                      key={`${item.comparisonKey}-suggest`}
                      item={item}
                      selectSuggestionAndCompare={selectSuggestionAndCompare}
                      styles={styles}
                    />
                  );
                })}

                {/* No matches state */}
                {!typeaheadLoading && suggestions.length === 0 ? (
                  <View style={styles.suggestEmptyRow}>
                    <View style={[styles.iconBoxLarge, { backgroundColor: '#FEF2F2' }]}>
                        <X size={32} color="#EF4444" />
                    </View>
                    <Text style={styles.suggestEmptyTitle}>No matches found</Text>
                    <Text style={styles.suggestEmptyText}>Try checking for typos or using different keywords.</Text>
                  </View>
                ) : null}
              </Animated.View>
            ) : null}

            {/* ── Single-store availability card ─────────────────────────── */}
            {compareOutcome?.kind === "single" ? (
              <Animated.View style={[styles.singleStoreCard, statusAnimatedStyle]}>
                <View style={styles.singleStoreIconWrap}>
                  <MapPin size={20} color="#fe5200" strokeWidth={2.1} />
                </View>
                <View style={styles.singleStoreTextCol}>
                  <Text style={styles.singleStoreProduct} numberOfLines={2}>
                    {compareOutcome.productName}
                  </Text>
                  <Text style={styles.singleStoreLabel}>
                    Available at{" "}
                    <Text style={styles.singleStoreName}>{compareOutcome.storeName}</Text>
                  </Text>
                  {compareOutcome.price != null ? (
                    <Text style={styles.singleStorePrice}>{formatMoney(compareOutcome.price)}</Text>
                  ) : (
                    <View style={styles.noPriceTag}>
                      <Tag size={11} color="#94A3B8" strokeWidth={2} />
                      <Text style={styles.noPriceTagText}>No price listed</Text>
                    </View>
                  )}
                </View>
                {compareOutcome.storeId ? (
                  <TouchableOpacity
                    style={styles.visitStoreBtn}
                    activeOpacity={0.82}
                    onPress={() => onOpenStore(compareOutcome.storeId)}
                  >
                    <Store size={14} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={styles.visitStoreBtnText}>Visit</Text>
                  </TouchableOpacity>
                ) : null}
              </Animated.View>
            ) : null}

            {/* ── Not found near user ────────────────────────────────────── */}
            {compareOutcome?.kind === "none" ? (
              <Animated.View style={[styles.notFoundStrip, statusAnimatedStyle]}>
                <Text style={styles.notFoundStripText} numberOfLines={1}>
                  No nearby match. Try another keyword.
                </Text>
                <X size={14} color="#DC2626" strokeWidth={2.4} />
              </Animated.View>
            ) : null}

            {/* ── Compare progress state ───────────────────────────────────── */}
            {compareLoading ? (
              <Animated.View style={[styles.loadingCard, statusAnimatedStyle]}>
                <ActivityIndicator size="small" color="#fe5200" />
                <View style={styles.loadingTextWrap}>
                  <Text style={styles.loadingCardText}>Comparing nearby prices...</Text>
                  <Text style={styles.loadingSubText} numberOfLines={1}>
                    Checking stores for "{compareSearchTerm}"
                  </Text>
                </View>
              </Animated.View>
            ) : null}

            {/* ── Default empty state: only when no products loaded at all ── */}
            {!loading && compareOutcome == null && filteredComparisonItems.length === 0 && comparisonItems.length === 0 && suggestions.length === 0 && searchQuery.trim() === "" ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconRing}>
                  <Sparkles size={26} color="#fe5200" strokeWidth={2} />
                </View>
                <Text style={styles.emptyTitle}>Search a product</Text>
                <Text style={styles.emptyText}>Type a product name above and tap to compare prices across nearby stores.</Text>
              </View>
            ) : null}

            {/* ── Comparison cards (default on open OR after multi-store select) ── */}
            {!loading && searchQuery.trim() === "" && filteredComparisonItems.length > 0 ? (
              <>
                {categoryOptions.length > 2 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.filterRow}
                    nestedScrollEnabled
                  >
                    {categoryOptions.map((category) => {
                      const active = category === selectedCategory;
                      const firstWord = category.trim().split(/\s+/)[0] || '';
                      return (
                        <TouchableOpacity
                          key={category}
                          style={[styles.filterChip, active && styles.filterChipActive]}
                          onPress={() => setSelectedCategory(category)}
                          activeOpacity={0.85}
                        >
                          <Text
                            style={[styles.filterChipText, active && styles.filterChipTextActive]}
                            numberOfLines={1}
                            ellipsizeMode="clip"
                          >
                            {firstWord}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                ) : null}
              </>
            ) : null}

            {!loading && searchQuery.trim() === "" ? filteredComparisonItems.map((item) => {
              const expanded = expandedKey === item.comparisonKey;
              const isFav = selectedKeys.includes(item.comparisonKey);
              return (
                <Animated.View key={item.comparisonKey} style={[styles.productCard, cardsAnimatedStyle]}>
                  <TouchableOpacity
                    onPress={() => toggleSaved(item.comparisonKey)}
                    activeOpacity={0.7}
                    style={styles.heartFloat}
                    accessibilityRole="button"
                    accessibilityLabel="Favourite"
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Heart
                      size={20}
                      color={isFav ? "#EF4444" : "#CBD5E1"}
                      fill={isFav ? "#EF4444" : "none"}
                      strokeWidth={2}
                    />
                  </TouchableOpacity>

                  <Pressable
                    style={styles.productStationHeader}
                    onPress={() => toggleExpanded(item.comparisonKey)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                  >
                    <View style={styles.productStationLeft}>
                      <View style={styles.productImageContainer}>
                        <SmartBasketProductImage
                          imageUrl={item.productImage}
                          fallbackId={String(item.productId ?? item.productName ?? '')}
                          styles={styles}
                        />
                      </View>
                      <View style={styles.productStationInfo}>
                        <Text style={styles.productName} numberOfLines={2}>
                          {item.productName}
                        </Text>
                        <Text style={styles.productCategory} numberOfLines={1}>
                          {item.category || item.brand || "Product"}
                        </Text>
                      </View>
                    </View>
                  </Pressable>

                  <View style={styles.productStationFooter}>
                    <View style={styles.priceStockSection}>
                      <LinearGradient
                        colors={["#fe5200", "#e04900"]}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={styles.bestPricePill}
                      >
                        <Text style={styles.bestPriceLabel}>Lowest</Text>
                        <Text style={styles.bestPriceValue} numberOfLines={1}>
                          {formatMoney(item.bestOffer.effectivePrice)}
                        </Text>
                      </LinearGradient>
                      <Text style={styles.bestPriceStoreName} numberOfLines={1}>
                        at {item.bestOffer.storeName}
                      </Text>
                    </View>
                    <View style={styles.actionButtons}>
                      <TouchableOpacity
                        style={styles.directionButton}
                        onPress={() => toggleExpanded(item.comparisonKey)}
                      >
                        {expanded ? (
                          <ChevronUp size={20} color="#FFFFFF" strokeWidth={2.5} />
                        ) : (
                          <ChevronDown size={20} color="#FFFFFF" strokeWidth={2.5} />
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>

                  {expanded ? (
                    <View style={styles.offersBlock}>
                      <Text style={styles.offersHint}>Tap a store to open it</Text>
                      {item.offers.map((offer, idx) => (
                        <TouchableOpacity
                          key={`${item.comparisonKey}:${offer.storeId}`}
                          style={[styles.offerRow, idx > 0 && styles.offerRowBorder]}
                          activeOpacity={0.82}
                          onPress={() => onOpenStore(String(offer.storeId))}
                        >
                          <Text style={styles.offerStoreName} numberOfLines={1}>
                            {offer.storeName}
                          </Text>
                          <Text
                            style={[
                              styles.offerPrice,
                              offer.effectivePrice === item.bestOffer.effectivePrice && styles.offerPriceBest,
                            ]}
                            numberOfLines={1}
                          >
                            {formatMoney(offer.effectivePrice)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ) : null}
                </Animated.View>
              );
            }) : null}

          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.52)",
  },
  sheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    width: "100%",
    flexDirection: "column",
    overflow: "hidden",
    shadowColor: "#fe5200",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 20,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CBD5E1",
  },
  headBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(226, 232, 240, 0.65)",
  },
  headIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  headTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  headKicker: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
    letterSpacing: 0.1,
    marginTop: 3,
  },
  headTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.35,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(226, 232, 240, 0.8)",
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flex: 1,
    minHeight: 120,
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
  },

  searchModuleCard: {
    marginTop: 8,
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 10,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  searchInputWrap: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    borderWidth: SEARCH_BAR_LAYOUT.borderWidth,
    borderColor: SEARCH_BAR_LAYOUT.borderColor,
    backgroundColor: SEARCH_BAR_LAYOUT.background,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInputWrapFocused: {
    borderColor: "#fe5200",
    borderWidth: SEARCH_BAR_LAYOUT.borderWidth,
  },
  searchInput: {
    flex: 1,
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "600",
    paddingVertical: 10,
  },
  clearIconBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
  },
  popularRow: {
    marginTop: 2,
  },
  popularChipRow: {
    paddingRight: 2,
  },
  popularChip: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#FFFFFF",
    marginRight: 8,
  },
  popularChipAccent: {
    borderColor: "#fe5200",
    backgroundColor: "#fff5ee",
  },
  popularChipActive: {
    backgroundColor: "#fe5200",
    borderColor: "#fe5200",
  },
  popularChipText: {
    color: "#475569",
    fontSize: 12,
    fontWeight: "700",
  },
  popularChipTextAccent: {
    color: "#fe5200",
  },
  popularChipTextActive: {
    color: "#FFFFFF",
  },

  suggestBox: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    marginBottom: 12,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  loadingState: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
  },
  loadingTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  loadingText: {
    color: "#fe5200",
    fontSize: 13,
    fontWeight: "700",
  },
  loadingSubText: {
    marginTop: 2,
    color: "#64748B",
    fontSize: 12,
    fontWeight: "500",
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  productImageSmall: {
    width: 36,
    height: 36,
    borderRadius: 8,
    marginRight: 14,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  dropdownRowContent: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  dropdownRowTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
  },
  dropdownRowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  metaBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 8,
  },
  metaText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  iconBoxLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  suggestEmptyRow: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestEmptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
    marginTop: 16,
  },
  suggestEmptyText: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  suggestPrice: {
    color: "#fe5200",
    fontSize: 13,
    fontWeight: "800",
  },
  pickRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingBottom: 10,
  },
  pickChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#ffe6d5",
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 10,
    maxWidth: 220,
  },
  pickChipSelected: {
    backgroundColor: "#fe5200",
    borderColor: "#fe5200",
  },
  pickChipText: {
    color: "#fe5200",
    fontSize: 12,
    fontWeight: "700",
  },
  pickChipTextSelected: {
    color: "#FFFFFF",
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 12,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  emptyIconRing: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    backgroundColor: "#fff5ee",
  },
  emptyTitle: {
    color: "#0F172A",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  emptyText: {
    marginTop: 8,
    color: "#64748B",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 21,
    maxWidth: 300,
  },
  loadingCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#ffe6d5",
  },
  notFoundStrip: {
    minHeight: 40,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 10,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  notFoundStripText: {
    flex: 1,
    color: "#B91C1C",
    fontSize: 12,
    fontWeight: "700",
  },
  loadingCardText: {
    color: "#fe5200",
    fontSize: 14,
    fontWeight: "700",
  },
  filterRow: {
    paddingBottom: 14,
    gap: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  filterChip: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "#FFFFFF",
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: "#fe5200",
    borderColor: "#fe5200",
  },
  filterChipText: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "700",
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
  productCard: {
    position: "relative",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 12,
    overflow: "visible",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    padding: 16,
  },
  heartFloat: {
    position: "absolute",
    top: 16,
    right: 16,
    zIndex: 10,
  },
  productStationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  productStationLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  productImageContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
  },
  productImage: {
    width: "100%",
    height: "100%",
    resizeMode: "contain",
  },
  productEmoji: {
    fontSize: 24,
  },
  productStationInfo: {
    flex: 1,
    paddingRight: 30, // Make room for the heart icon
  },
  productName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },
  productStationFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceStockSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  bestPricePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  bestPriceLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#fff5ee",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  bestPriceValue: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.3,
    marginTop: 2,
  },
  bestPriceStoreName: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
    flexShrink: 1,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 8,
  },
  directionButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#fe5200",
    alignItems: "center",
    justifyContent: "center",
  },
  offersBlock: {
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  offersHint: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
    marginLeft: 2,
  },
  offerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    gap: 12,
  },
  offerRowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E2E8F0",
  },
  offerStoreName: {
    flex: 1,
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "700",
    minWidth: 0,
  },
  offerPrice: {
    color: "#475569",
    fontSize: 14,
    fontWeight: "800",
    flexShrink: 0,
  },
  offerPriceBest: {
    color: "#fe5200",
  },

  // ── Single-store availability card ───────────────────────────────────
  singleStoreCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 12,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  singleStoreIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    flexShrink: 0,
  },
  singleStoreTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  singleStoreProduct: {
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
    lineHeight: 20,
  },
  singleStoreLabel: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "500",
  },
  singleStoreName: {
    color: "#fe5200",
    fontWeight: "700",
  },
  singleStorePrice: {
    color: "#fe5200",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: -0.3,
    marginTop: 2,
  },
  noPriceTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  noPriceTagText: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
  },
  visitStoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#fe5200",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexShrink: 0,
  },
  visitStoreBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});
