import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MapPin, ShoppingBasket, Sparkles, Store, X } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { dealsHubService } from "../../services";

type SmartBasketSheetProps = {
  visible: boolean;
  lat?: number;
  lng?: number;
  addedItems: IDealCard[];
  onClose: () => void;
  onRemoveItem: (item: IDealCard) => void;
  onOpenDetail: (item: IDealCard) => void;
  onOpenStore: (storeId: string) => void;
};

function itemKey(item: IDealCard): string {
  return `${item.source || "deal"}:${String(item.couponId || item.productId)}:${String(item.storeId)}`;
}

function formatMoney(value?: number | null): string {
  if (value == null || !Number.isFinite(Number(value))) return "$0.00";
  return `$${Number(value).toFixed(2)}`;
}

function estimateCouponDiscount(item: IDealCard): number {
  if (item.source !== "coupon") return 0;

  const couponValue = Number(item.couponValue) || 0;
  if (couponValue <= 0) return 0;

  if (item.couponType === "fixed") {
    return couponValue;
  }

  if (item.couponType === "percentage") {
    const basePrice =
      item.originalPrice != null && Number.isFinite(Number(item.originalPrice))
        ? Number(item.originalPrice)
        : item.dealPrice != null && Number.isFinite(Number(item.dealPrice))
          ? Number(item.dealPrice)
          : 0;
    if (basePrice <= 0) return 0;
    return Math.round((basePrice * (couponValue / 100)) * 100) / 100;
  }

  return 0;
}

function estimateCheckoutPrice(item: IDealCard): number | null {
  if (item.source === "deal") {
    return item.dealPrice != null && Number.isFinite(Number(item.dealPrice))
      ? Number(item.dealPrice)
      : item.originalPrice != null && Number.isFinite(Number(item.originalPrice))
        ? Number(item.originalPrice)
        : null;
  }

  if (item.source === "coupon") {
    const basePrice =
      item.originalPrice != null && Number.isFinite(Number(item.originalPrice))
        ? Number(item.originalPrice)
        : item.dealPrice != null && Number.isFinite(Number(item.dealPrice))
          ? Number(item.dealPrice)
          : null;
    if (basePrice == null) return null;

    if (item.couponType === "fixed") {
      return Math.max(0, basePrice - (Number(item.couponValue) || 0));
    }

    if (item.couponType === "percentage") {
      return Math.max(0, basePrice * (1 - (Number(item.couponValue) || 0) / 100));
    }

    return basePrice;
  }

  if (item.originalPrice != null && Number.isFinite(Number(item.originalPrice))) {
    return Number(item.originalPrice);
  }

  return item.dealPrice != null && Number.isFinite(Number(item.dealPrice))
    ? Number(item.dealPrice)
    : null;
}

function estimateCashbackValue(item: IDealCard): number {
  const checkoutPrice = estimateCheckoutPrice(item);
  const cashbackRate = Number(item.cashbackRate) || 0;
  if (checkoutPrice == null || checkoutPrice <= 0 || cashbackRate <= 0) return 0;
  return Math.round((checkoutPrice * cashbackRate) * 100) / 100;
}

function estimateOfferValue(item: IDealCard): number {
  const directSavings =
    item.savingsAmount != null && Number.isFinite(Number(item.savingsAmount))
      ? Number(item.savingsAmount)
      : 0;
  const couponDiscount = estimateCouponDiscount(item);
  const cashbackValue = estimateCashbackValue(item);
  return Math.round((directSavings + couponDiscount + cashbackValue) * 100) / 100;
}

export function SmartBasketSheet({
  visible,
  lat,
  lng,
  addedItems,
  onClose,
  onRemoveItem,
  onOpenDetail,
  onOpenStore,
}: SmartBasketSheetProps) {
  const [loading, setLoading] = useState(false);
  const [suggestedItems, setSuggestedItems] = useState<IDealCard[]>([]);

  useEffect(() => {
    if (!visible || typeof lat !== "number" || typeof lng !== "number") {
      setSuggestedItems([]);
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    setSuggestedItems([]);
    dealsHubService
      .getSmartBasket({
        lat,
        lng,
        excludeProductIds: addedItems.map((item) => String(item.productId)),
      })
      .then((response) => {
        if (!mounted) return;
        setSuggestedItems(response.basketItems || []);
      })
      .catch((error) => {
        console.warn("[DealsHub] smart basket error:", error);
        if (mounted) setSuggestedItems([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [visible, lat, lng, addedItems]);

  const addedKeys = useMemo(() => new Set(addedItems.map((item) => itemKey(item))), [addedItems]);

  const combinedItems = useMemo(() => {
    const map = new Map<string, IDealCard>();
    for (const item of addedItems) {
      map.set(itemKey(item), item);
    }
    for (const item of suggestedItems) {
      const key = itemKey(item);
      if (!map.has(key)) {
        map.set(key, item);
      }
    }
    return [...map.values()];
  }, [addedItems, suggestedItems]);

  const groupedByStore = useMemo(() => {
    const map = new Map<
      string,
      {
        storeId: string;
        storeName: string;
        storeDistanceText?: string;
        storeDistanceMeters?: number;
        items: IDealCard[];
      }
    >();

    for (const item of combinedItems) {
      const key = String(item.storeId);
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
        continue;
      }
      map.set(key, {
        storeId: key,
        storeName: item.storeName,
        storeDistanceText: item.storeDistanceText,
        storeDistanceMeters: item.storeDistanceMeters,
        items: [item],
      });
    }

    return [...map.values()].sort(
      (a, b) => (a.storeDistanceMeters ?? Infinity) - (b.storeDistanceMeters ?? Infinity)
    );
  }, [combinedItems]);

  const totalSavings = useMemo(
    () => combinedItems.reduce((sum, item) => sum + estimateOfferValue(item), 0),
    [combinedItems]
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.headerRow}>
          <View style={styles.headerTitleWrap}>
            <View style={styles.headerIcon}>
              <ShoppingBasket size={18} color="#166534" strokeWidth={2.3} />
            </View>
            <View>
              <Text style={styles.headerTitle}>Smart Basket</Text>
              <Text style={styles.headerSubtitle}>Best-value nearby basket from savings, coupons, and cashback</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <X size={18} color="#64748B" strokeWidth={2.3} />
          </TouchableOpacity>
        </View>

        <LinearGradient colors={["#064E3B", "#166534", "#22C55E"]} style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Projected basket value</Text>
          <Text style={styles.summaryValue}>{formatMoney(totalSavings)}</Text>
          <Text style={styles.summaryHint}>
            {combinedItems.length} item{combinedItems.length === 1 ? "" : "s"} across {groupedByStore.length} nearby store
            {groupedByStore.length === 1 ? "" : "s"}, ranked for the best money outcome
          </Text>
        </LinearGradient>

        <ScrollView contentContainerStyle={styles.content}>
          {loading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="small" color="#166534" />
              <Text style={styles.loadingText}>Building your smart basket...</Text>
            </View>
          ) : null}

          {!loading && combinedItems.length === 0 ? (
            <View style={styles.emptyState}>
              <Sparkles size={22} color="#166534" strokeWidth={2.2} />
              <Text style={styles.emptyTitle}>Nothing here yet</Text>
              <Text style={styles.emptyText}>
                Add nearby deals from Store Deals or For You and we’ll turn them into a higher-value basket.
              </Text>
            </View>
          ) : null}

          {groupedByStore.map((group) => (
            <View key={group.storeId} style={styles.storeCard}>
              <View style={styles.storeHeader}>
                <View style={styles.storeHeaderLeft}>
                  <View style={styles.storeDot}>
                    <Store size={14} color="#166534" strokeWidth={2.2} />
                  </View>
                  <View>
                    <Text style={styles.storeName}>{group.storeName}</Text>
                    {group.storeDistanceText ? (
                      <View style={styles.distanceRow}>
                        <MapPin size={12} color="#64748B" strokeWidth={2.2} />
                        <Text style={styles.distanceText}>{group.storeDistanceText}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <TouchableOpacity style={styles.storeButton} onPress={() => onOpenStore(group.storeId)}>
                  <Text style={styles.storeButtonText}>Open store</Text>
                </TouchableOpacity>
              </View>

              {group.items.map((item) => {
                const added = addedKeys.has(itemKey(item));
                return (
                  <TouchableOpacity
                    key={itemKey(item)}
                    style={styles.itemRow}
                    activeOpacity={0.92}
                    onPress={() => onOpenDetail(item)}
                  >
                    <View style={styles.itemTextWrap}>
                      <Text style={styles.itemName} numberOfLines={1}>
                        {item.productName}
                      </Text>
                      <Text style={styles.itemMeta} numberOfLines={1}>
                        {added ? "Added by you" : "Top value pick"}
                      </Text>
                    </View>
                    <View style={styles.itemActions}>
                      <Text style={styles.itemSavings}>
                        {estimateOfferValue(item) > 0
                          ? `Value ${formatMoney(estimateOfferValue(item))}`
                          : item.storeDistanceText || "Nearby"}
                      </Text>
                      {added ? (
                        <TouchableOpacity style={styles.removeChip} onPress={() => onRemoveItem(item)}>
                          <Text style={styles.removeChipText}>Remove</Text>
                        </TouchableOpacity>
                      ) : (
                        <View style={styles.suggestedChip}>
                          <Text style={styles.suggestedChipText}>Suggested</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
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
  summaryCard: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
  },
  summaryLabel: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  summaryValue: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "900",
    marginTop: 6,
    letterSpacing: -0.6,
  },
  summaryHint: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 6,
  },
  content: {
    paddingBottom: 24,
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
  distanceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  distanceText: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
  },
  storeButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "#166534",
  },
  storeButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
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
    marginBottom: 6,
  },
  removeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#FEF2F2",
  },
  removeChipText: {
    color: "#DC2626",
    fontSize: 11,
    fontWeight: "800",
  },
  suggestedChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#DCFCE7",
  },
  suggestedChipText: {
    color: "#166534",
    fontSize: 11,
    fontWeight: "800",
  },
});
