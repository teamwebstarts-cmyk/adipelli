import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Filter, MapPin, Tag } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { dealsHubService } from "../../services";
import { DealCard } from "./DealCard";

type StoreDealsTabProps = {
  lat?: number;
  lng?: number;
  basketItems: IDealCard[];
  onOpenDetail: (item: IDealCard) => void;
  onAddToBasket: (item: IDealCard) => void;
};

export function StoreDealsTab({
  lat,
  lng,
  basketItems,
  onOpenDetail,
  onAddToBasket,
}: StoreDealsTabProps) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deals, setDeals] = useState<IDealCard[]>([]);
  const [fallbackCoupons, setFallbackCoupons] = useState<IDealCard[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"savings" | "distance">("savings");

  const load = useCallback(async () => {
    if (typeof lat !== "number" || typeof lng !== "number") {
      setDeals([]);
      setFallbackCoupons([]);
      setCategories([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const response = await dealsHubService.getNearbyDeals({
        lat,
        lng,
        category: selectedCategory !== "All" ? selectedCategory : undefined,
        sortBy,
      });
      setDeals(response.deals || []);
      setFallbackCoupons(response.fallbackCoupons || []);
      setCategories(response.categories || []);
    } catch (error) {
      console.warn("[DealsHub] nearby deals error:", error);
      setDeals([]);
      setFallbackCoupons([]);
      setCategories([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [lat, lng, selectedCategory, sortBy]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load();
  }, [load]);

  const categoryOptions = useMemo(() => ["All", ...categories], [categories]);
  const cards = deals.length > 0 ? deals : fallbackCoupons;
  const isFallbackMode = deals.length === 0 && fallbackCoupons.length > 0;
  const basketKeys = useMemo(
    () => new Set(basketItems.map((item) => `${item.productId}:${item.storeId}`)),
    [basketItems]
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#166534"]} />
      }
    >
      <View style={styles.sectionCard}>
        <View style={styles.sectionIcon}>
          <Tag size={18} color="#166534" strokeWidth={2.2} />
        </View>
        <View style={styles.sectionTextWrap}>
          <Text style={styles.sectionTitle}>Store Discovery</Text>
          <Text style={styles.sectionText}>
            Nearby products with the strongest savings, shortest trips, and store-level deal descriptions.
          </Text>
        </View>
      </View>

      <View style={styles.filtersBlock}>
        <Text style={styles.filtersLabel}>Browse by category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
          {categoryOptions.map((category) => {
            const active = selectedCategory === category;
            return (
              <TouchableOpacity
                key={category}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>{category}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.sortRow}>
          <View style={styles.sortLabelWrap}>
            <Filter size={14} color="#64748B" strokeWidth={2.2} />
            <Text style={styles.filtersLabel}>Sort by</Text>
          </View>
          <View style={styles.sortButtons}>
            {([
              ["savings", "Biggest savings"],
              ["distance", "Closest first"],
            ] as const).map(([value, label]) => {
              const active = sortBy === value;
              return (
                <TouchableOpacity
                  key={value}
                  style={[styles.sortPill, active && styles.sortPillActive]}
                  onPress={() => setSortBy(value)}
                >
                  <Text style={[styles.sortPillText, active && styles.sortPillTextActive]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      {loading ? (
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>Loading nearby deals...</Text>
          <Text style={styles.stateText}>We’re matching store pricing, inventory, and nearby locations.</Text>
        </View>
      ) : null}

      {!loading && cards.length === 0 ? (
        <View style={styles.stateCard}>
          <MapPin size={18} color="#166534" strokeWidth={2.2} />
          <Text style={styles.stateTitle}>No nearby deals yet</Text>
          <Text style={styles.stateText}>
            Once nearby stores add deal pricing, this screen will surface them here first.
          </Text>
        </View>
      ) : null}

      {!loading && isFallbackMode ? (
        <View style={styles.fallbackBanner}>
          <Text style={styles.fallbackTitle}>Showing nearby coupon-backed offers</Text>
          <Text style={styles.fallbackText}>
            We didn’t find direct deal pricing nearby, so we’re highlighting the best active coupon matches instead.
          </Text>
        </View>
      ) : null}

      {cards.map((item) => (
        <DealCard
          key={`${item.productId}:${item.storeId}:${item.couponId || "deal"}`}
          item={item}
          inBasket={basketKeys.has(`${item.productId}:${item.storeId}`)}
          onPress={onOpenDetail}
          onAddToBasket={onAddToBasket}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 120,
  },
  sectionCard: {
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "flex-start",
  },
  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  sectionTextWrap: {
    flex: 1,
  },
  sectionTitle: {
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "900",
  },
  sectionText: {
    color: "#64748B",
    marginTop: 6,
    lineHeight: 20,
    fontSize: 13,
    fontWeight: "600",
  },
  filtersBlock: {
    marginBottom: 8,
  },
  filtersLabel: {
    marginHorizontal: 20,
    marginBottom: 10,
    color: "#475569",
    fontSize: 13,
    fontWeight: "800",
  },
  filtersRow: {
    paddingHorizontal: 20,
    paddingBottom: 6,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  filterPillActive: {
    backgroundColor: "#166534",
    borderColor: "#166534",
  },
  filterPillText: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "800",
  },
  filterPillTextActive: {
    color: "#FFFFFF",
  },
  sortRow: {
    marginTop: 4,
    marginHorizontal: 20,
    marginBottom: 10,
  },
  sortLabelWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  sortButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  sortPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "#E2E8F0",
  },
  sortPillActive: {
    backgroundColor: "#DCFCE7",
  },
  sortPillText: {
    color: "#475569",
    fontSize: 12,
    fontWeight: "800",
  },
  sortPillTextActive: {
    color: "#166534",
  },
  stateCard: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  stateTitle: {
    marginTop: 10,
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  stateText: {
    marginTop: 8,
    color: "#64748B",
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
    textAlign: "center",
  },
  fallbackBanner: {
    marginHorizontal: 20,
    marginBottom: 14,
    padding: 16,
    borderRadius: 18,
    backgroundColor: "#EEF2FF",
  },
  fallbackTitle: {
    color: "#3730A3",
    fontSize: 14,
    fontWeight: "900",
  },
  fallbackText: {
    color: "#4338CA",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 18,
    marginTop: 6,
  },
});
