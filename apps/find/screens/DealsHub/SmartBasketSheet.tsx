import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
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
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowDownUp, Heart, ChevronDown, ChevronUp, Search, Sparkles, Store, X } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { dealsHubService } from "../../services";

const WINDOW_H = Dimensions.get("window").height;
/** ~72% — shorter sheet, more backdrop visible. */
const SHEET_HEIGHT = Math.round(WINDOW_H * 0.72);
const SMART_BASKET_LOCAL_KEY = "@find/smart-basket-v2";
const DEFAULT_CACHE_TTL_MS = 60 * 60 * 1000;

type ComparisonItem = {
  comparisonKey: string;
  productId: string;
  productName: string;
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
  const [suggestions, setSuggestions] = useState<
    Array<{
      comparisonKey: string;
      productId: string;
      productName: string;
      bestPrice: number;
      category?: string;
    }>
  >([]);
  const [savedBasketId, setSavedBasketId] = useState<string | null>(null);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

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

  const buildSuggestions = (queryValue: string, pool: ComparisonItem[]) => {
    const q = queryValue.trim().toLowerCase();
    if (!q) return [];
    const ranked = pool
      .map((item) => {
        const name = String(item.productName || "").toLowerCase();
        const starts = name.startsWith(q);
        const includes = name.includes(q);
        const score = starts ? 0 : includes ? 1 : 9;
        return { item, score };
      })
      .filter((row) => row.score < 9)
      .sort((a, b) => a.score - b.score || a.item.productName.localeCompare(b.item.productName))
      .slice(0, 5)
      .map((row) => ({
        comparisonKey: row.item.comparisonKey,
        productId: String(row.item.productId),
        productName: row.item.productName,
        bestPrice: row.item.bestOffer.effectivePrice,
        category: row.item.category,
      }));
    return ranked;
  };

  useEffect(() => {
    if (!visible) return;
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    const q = searchQuery.trim();
    if (!q) {
      setSuggestions([]);
      return;
    }
    searchDebounce.current = setTimeout(() => {
      const localSuggestions = buildSuggestions(q, comparisonItems);
      setSuggestions(localSuggestions);
      if (localSuggestions.length >= 3 || q.length < 2 || typeof lat !== "number" || typeof lng !== "number") return;
      dealsHubService
        .searchSmartBasket({
          lat,
          lng,
          query: q,
          maxComparisons: 25,
          excludeProductIds: addedItems.map((item) => String(item.productId)),
        })
        .then((response) => {
          const remoteItems = (response.comparisonItems || []) as ComparisonItem[];
          if (remoteItems.length > 0) {
            setComparisonItems((prev) => (prev.length > remoteItems.length ? prev : remoteItems));
          }
          setSuggestions(buildSuggestions(q, remoteItems.length > 0 ? remoteItems : comparisonItems));
        })
        .catch(() => undefined);
    }, 180);
    return () => {
      if (searchDebounce.current) clearTimeout(searchDebounce.current);
    };
  }, [searchQuery, visible, lat, lng, comparisonItems, addedItems]);

  const selectSuggestionAndCompare = async (suggestion: {
    comparisonKey: string;
    productId: string;
    productName: string;
    bestPrice: number;
    category?: string;
  }) => {
    if (typeof lat !== "number" || typeof lng !== "number") return;
    setLoading(true);
    try {
      const response = await dealsHubService.searchSmartBasket({
        lat,
        lng,
        productIds: [suggestion.productId],
        maxComparisons: 12,
        excludeProductIds: addedItems.map((item) => String(item.productId)),
      });
      const items = response.comparisonItems || [];
      setComparisonItems(items);
      const keys = items.map((item) => item.comparisonKey);
      setSelectedKeys(keys);
      setDefaultKeys([]);
      setHasManualSelection(true);
      setExpandedKey(keys[0] || null);
      setSuggestions([]);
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
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSuggestions([]);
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
              <ArrowDownUp size={22} color="#166534" strokeWidth={2.1} />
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


            <View style={styles.searchWrap}>
              <View style={[styles.searchInputWrap, searchQuery.length > 0 && styles.searchInputWrapFocused]}>
                <Search size={15} color={searchQuery.length > 0 ? "#166534" : "#94A3B8"} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Type a product name…"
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



            {suggestions.length > 0 ? (
              <View style={styles.suggestBox}>
                {suggestions.map((item, idx) => {
                  const q = searchQuery.trim().toLowerCase();
                  const name: string = item.productName;
                  const matchStart = name.toLowerCase().indexOf(q);
                  return (
                    <TouchableOpacity
                      key={`${item.comparisonKey}-suggest`}
                      style={[styles.suggestRow, idx === 0 && styles.suggestRowFirst]}
                      onPress={() => selectSuggestionAndCompare(item)}
                      activeOpacity={0.82}
                    >
                      <View style={styles.suggestIconWrap}>
                        <Search size={13} color="#94A3B8" strokeWidth={2} />
                      </View>
                      <View style={styles.suggestTextCol}>
                        {matchStart >= 0 ? (
                          <Text style={styles.suggestTitle} numberOfLines={1}>
                            {name.slice(0, matchStart)}
                            <Text style={styles.suggestHighlight}>{name.slice(matchStart, matchStart + q.length)}</Text>
                            {name.slice(matchStart + q.length)}
                          </Text>
                        ) : (
                          <Text style={styles.suggestTitle} numberOfLines={1}>{name}</Text>
                        )}
                        {item.category ? (
                          <Text style={styles.suggestMeta} numberOfLines={1}>{item.category}</Text>
                        ) : null}
                      </View>
                      <Text style={styles.suggestPrice}>{formatMoney(item.bestPrice)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}

            {!loading && filteredComparisonItems.length === 0 ? (
              <View style={styles.emptyCard}>
                <LinearGradient colors={["#ECFDF5", "#D1FAE5"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyIconRing}>
                  <Sparkles size={26} color="#166534" strokeWidth={2} />
                </LinearGradient>
                <Text style={styles.emptyTitle}>Try another keyword</Text>
                <Text style={styles.emptyText}>No comparable products found in 2+ stores for this query.</Text>
              </View>
            ) : null}

            {!loading && filteredComparisonItems.length > 0 ? (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterRow}
                  nestedScrollEnabled
                >
                  {categoryOptions.map((category) => {
                    const active = category === selectedCategory;
                    return (
                      <TouchableOpacity
                        key={category}
                        style={[styles.filterChip, active && styles.filterChipActive]}
                        onPress={() => setSelectedCategory(category)}
                        activeOpacity={0.85}
                      >
                        <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{category}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            ) : null}

            {filteredComparisonItems.map((item) => {
              const expanded = expandedKey === item.comparisonKey;
              const isFav = selectedKeys.includes(item.comparisonKey);
              return (
                <View key={item.comparisonKey} style={styles.productCard}>
                  <TouchableOpacity
                    onPress={() => toggleSaved(item.comparisonKey)}
                    activeOpacity={0.7}
                    style={styles.heartFloat}
                    accessibilityRole="button"
                    accessibilityLabel="Favourite"
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Heart
                      size={18}
                      color={isFav ? "#EF4444" : "#CBD5E1"}
                      fill={isFav ? "#EF4444" : "none"}
                      strokeWidth={2}
                    />
                  </TouchableOpacity>
                  <Pressable
                    style={styles.productHeaderPress}
                    onPress={() => toggleExpanded(item.comparisonKey)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                  >
                    <View style={styles.storeIconWrap}>
                      <Store size={16} color="#166534" strokeWidth={2.2} />
                    </View>
                    <View style={styles.productTitleCol}>
                      <Text style={styles.productName} numberOfLines={2}>
                        {item.productName}
                      </Text>
                      <Text style={styles.productMeta} numberOfLines={1}>
                        Best: {item.bestOffer.storeName}
                      </Text>
                    </View>
                    <View style={styles.productHeaderRight}>
                      <LinearGradient
                        colors={["#166534", "#14532D"]}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={styles.bestPricePill}
                      >
                        <Text style={styles.bestPriceLabel}>Lowest</Text>
                        <Text style={styles.bestPriceValue} numberOfLines={1}>
                          {formatMoney(item.bestOffer.effectivePrice)}
                        </Text>
                      </LinearGradient>
                      {expanded ? (
                        <ChevronUp size={18} color="#94A3B8" strokeWidth={2.2} style={styles.chevron} />
                      ) : (
                        <ChevronDown size={18} color="#94A3B8" strokeWidth={2.2} style={styles.chevron} />
                      )}
                    </View>
                  </Pressable>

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
                </View>
              );
            })}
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
    backgroundColor: "#ECF4F0",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    width: "100%",
    flexDirection: "column",
    overflow: "hidden",
    shadowColor: "#064E3B",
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
    paddingTop: 10,
    paddingBottom: 8,
  },

  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  searchInputWrap: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInputWrapFocused: {
    borderColor: "#166534",
    borderWidth: 1.5,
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

  suggestBox: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#166534",
    borderRadius: 16,
    marginBottom: 12,
    overflow: "hidden",
    shadowColor: "#166534",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  suggestRowFirst: {},
  suggestRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#F1F5F9",
  },
  suggestIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  suggestTextCol: {
    flex: 1,
    minWidth: 0,
  },
  suggestTitle: {
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "600",
  },
  suggestHighlight: {
    color: "#166534",
    fontWeight: "800",
  },
  suggestMeta: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "500",
    marginTop: 1,
  },
  suggestPrice: {
    color: "#166534",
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
    borderColor: "#BBF7D0",
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 10,
    maxWidth: 220,
  },
  pickChipSelected: {
    backgroundColor: "#166534",
    borderColor: "#166534",
  },
  pickChipText: {
    color: "#166534",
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
    backgroundColor: "#166534",
    borderColor: "#166534",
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
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  heartFloat: {
    position: "absolute",
    top: -6,
    right: -4,
    zIndex: 10,
    padding: 4,
  },
  productHeaderPress: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 10,
  },
  storeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  productTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  productName: {
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
    lineHeight: 20,
  },
  productMeta: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 4,
  },
  productHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  bestPricePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    minWidth: 72,
    alignItems: "center",
  },
  bestPriceLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#D1FAE5",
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

  chevron: {
    marginLeft: 2,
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
    color: "#166534",
  },
});
