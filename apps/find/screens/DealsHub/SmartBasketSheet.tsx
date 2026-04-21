import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronDown, ChevronUp, ShoppingCart, Sparkles, Store, X } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { dealsHubService } from "../../services";

const WINDOW_H = Dimensions.get("window").height;
/** ~72% — shorter sheet, more backdrop visible. */
const SHEET_HEIGHT = Math.round(WINDOW_H * 0.72);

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
  const [comparisonItems, setComparisonItems] = useState<
    Array<{
      comparisonKey: string;
      productName: string;
      brand?: string;
      category?: string;
      bestOffer: IDealCard & { effectivePrice: number };
      offers: Array<IDealCard & { effectivePrice: number }>;
    }>
  >([]);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  useEffect(() => {
    if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  useEffect(() => {
    if (!visible || typeof lat !== "number" || typeof lng !== "number") {
      setComparisonItems([]);
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    setComparisonItems([]);
    setExpandedKey(null);
    setSelectedCategory("All");
    dealsHubService
      .getSmartBasket({
        lat,
        lng,
        excludeProductIds: addedItems.map((item) => String(item.productId)),
      })
      .then((response) => {
        if (!mounted) return;
        setComparisonItems(response.comparisonItems || []);
      })
      .catch((error) => {
        console.warn("[DealsHub] smart basket error:", error);
        if (mounted) setComparisonItems([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [visible, lat, lng, addedItems]);

  const totalComparedOffers = useMemo(
    () => comparisonItems.reduce((sum, item) => sum + item.offers.length, 0),
    [comparisonItems]
  );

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
    if (selectedCategory === "All") return comparisonItems;
    return comparisonItems.filter((item) => item.category === selectedCategory);
  }, [comparisonItems, selectedCategory]);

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
              <ShoppingCart size={22} color="#166534" strokeWidth={2.1} />
            </View>
            <View style={styles.headTextBlock}>
              <Text style={styles.headKicker}>Compare nearby</Text>
              <Text style={styles.headTitle} numberOfLines={1}>
                Smart Basket
              </Text>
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
            {loading ? (
              <View style={styles.loadingCard}>
                <ActivityIndicator size="small" color="#166534" />
                <Text style={styles.loadingText}>Finding best prices…</Text>
              </View>
            ) : null}

            {!loading && comparisonItems.length === 0 ? (
              <View style={styles.emptyCard}>
                <LinearGradient colors={["#ECFDF5", "#D1FAE5"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyIconRing}>
                  <Sparkles size={26} color="#166534" strokeWidth={2} />
                </LinearGradient>
                <Text style={styles.emptyTitle}>Nothing to compare yet</Text>
                <Text style={styles.emptyText}>No matching products across stores right now. Try again later.</Text>
              </View>
            ) : null}

            {!loading && comparisonItems.length > 0 ? (
              <>
                <View style={styles.summaryPill}>
                  <Text style={styles.summaryPillText}>
                    {comparisonItems.length} products · {totalComparedOffers} offers
                  </Text>
                </View>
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
              return (
                <View key={item.comparisonKey} style={styles.productCard}>
                  <View style={styles.productCardAccent} />
                  <View style={styles.productCardInner}>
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
                          colors={["#DCFCE7", "#BBF7D0"]}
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
    fontSize: 11,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.85,
    textTransform: "uppercase",
    marginBottom: 4,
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
  loadingCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 28,
    paddingHorizontal: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#D1FAE5",
    marginBottom: 12,
  },
  loadingText: {
    color: "#166534",
    fontSize: 14,
    fontWeight: "700",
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
  summaryPill: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#D1FAE5",
    marginBottom: 12,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  summaryPillText: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.2,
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
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  productCardAccent: {
    width: 5,
    backgroundColor: "#166534",
  },
  productCardInner: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 4,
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
    borderWidth: 1,
    borderColor: "rgba(22, 101, 52, 0.15)",
    minWidth: 72,
    alignItems: "center",
  },
  bestPriceLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#166534",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  bestPriceValue: {
    fontSize: 14,
    fontWeight: "900",
    color: "#14532D",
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
