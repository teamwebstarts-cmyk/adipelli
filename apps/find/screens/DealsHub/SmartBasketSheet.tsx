import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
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
import { ShoppingCart, Sparkles, Store, X } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { dealsHubService } from "../../services";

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

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.headerRow}>
          <View style={styles.headerTitleWrap}>
            <View style={styles.headerIcon}>
              <ShoppingCart size={18} color="#166534" strokeWidth={2.3} />
            </View>
            <View>
              <Text style={styles.headerTitle}>Smart Basket</Text>
              <Text style={styles.headerSubtitle}>Compare prices across stores and pick the lowest one</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <X size={18} color="#64748B" strokeWidth={2.3} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {loading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="small" color="#166534" />
              <Text style={styles.loadingText}>Building your smart basket...</Text>
            </View>
          ) : null}

          {!loading && comparisonItems.length === 0 ? (
            <View style={styles.emptyState}>
              <Sparkles size={22} color="#166534" strokeWidth={2.2} />
              <Text style={styles.emptyTitle}>No comparable products yet</Text>
              <Text style={styles.emptyText}>
                We could not find matching products across stores right now. Try again in a bit.
              </Text>
            </View>
          ) : null}

          {!loading && comparisonItems.length > 0 ? (
            <>
              <Text style={styles.summaryText}>
                Comparing {comparisonItems.length} products across {totalComparedOffers} store offers
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterRow}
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
                      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                        {category}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </>
          ) : null}

          {filteredComparisonItems.map((item) => {
            const expanded = expandedKey === item.comparisonKey;
            return (
              <TouchableOpacity
                key={item.comparisonKey}
                style={styles.storeCard}
                activeOpacity={0.95}
                onPress={() => toggleExpanded(item.comparisonKey)}
              >
                <View style={styles.storeHeader}>
                  <View style={styles.storeHeaderLeft}>
                    <View style={styles.storeDot}>
                      <Store size={14} color="#166534" strokeWidth={2.2} />
                    </View>
                    <View style={styles.headerTextWrap}>
                      <Text style={styles.storeName} numberOfLines={2}>{item.productName}</Text>
                      <Text style={styles.itemMeta} numberOfLines={1}>
                        Best at {item.bestOffer.storeName}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.bestPriceText} numberOfLines={1}>
                    {formatMoney(item.bestOffer.effectivePrice)}
                  </Text>
                </View>

                {expanded ? (
                  <View>
                    {item.offers.map((offer) => (
                      <TouchableOpacity
                        key={`${item.comparisonKey}:${offer.storeId}`}
                        style={styles.itemRow}
                        activeOpacity={0.8}
                        onPress={() => onOpenStore(String(offer.storeId))}
                      >
                        <View style={styles.itemTextWrap}>
                          <Text style={styles.itemName} numberOfLines={1}>{offer.storeName}</Text>
                        </View>
                        <Text style={styles.itemSavings}>{formatMoney(offer.effectivePrice)}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.35)",
  },
  sheet: {
    maxHeight: "82%",
    backgroundColor: "#F8FAFC",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  handle: {
    alignSelf: "center",
    width: 54,
    height: 6,
    borderRadius: 999,
    backgroundColor: "#CBD5E1",
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#0F172A",
    fontSize: 20,
    fontWeight: "900",
  },
  headerSubtitle: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "600",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  content: {
    paddingBottom: 24,
  },
  summaryText: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  filterRow: {
    paddingHorizontal: 4,
    paddingBottom: 12,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: "#FFFFFF",
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: "#166534",
    borderColor: "#166534",
  },
  filterChipText: {
    color: "#334155",
    fontSize: 12,
    fontWeight: "700",
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
  loadingState: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    gap: 10,
  },
  loadingText: {
    color: "#166534",
    fontWeight: "700",
  },
  emptyState: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  emptyTitle: {
    marginTop: 10,
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "900",
  },
  emptyText: {
    marginTop: 8,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
  },
  storeCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 14,
  },
  storeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  storeHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
    paddingRight: 10,
  },
  storeDot: {
    width: 36,
    height: 36,
    borderRadius: 14,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  storeName: {
    color: "#166534",
    fontSize: 15,
    fontWeight: "800",
  },
  bestPriceText: {
    color: "#166534",
    fontSize: 13,
    fontWeight: "900",
    flexShrink: 0,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  itemTextWrap: {
    flex: 1,
    marginRight: 12,
  },
  itemName: {
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "800",
  },
  itemMeta: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 4,
  },
  itemActions: {
    alignItems: "flex-end",
  },
  itemSavings: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "800",
  },
});
