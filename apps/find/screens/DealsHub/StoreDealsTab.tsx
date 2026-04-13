import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { MapPin, Tag } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { dealsHubService } from "../../services";
import { DealCard } from "./DealCard";
import { DealsHubContextStrip } from "./DealsHubContextStrip";

type StoreDealsTabProps = {
  lat?: number;
  lng?: number;
  basketItems: IDealCard[];
  onAddToBasket: (item: IDealCard) => void;
};

function cardKey(item: IDealCard): string {
  return `${item.source || "deal"}:${String(item.couponId || item.productId)}:${String(item.storeId)}`;
}

function partitionBySource(rows: IDealCard[]) {
  const campaigns: IDealCard[] = [];
  const streaks: IDealCard[] = [];
  const coupons: IDealCard[] = [];
  const products: IDealCard[] = [];
  for (const row of rows) {
    switch (row.source) {
      case "campaign":
        campaigns.push(row);
        break;
      case "streak":
        streaks.push(row);
        break;
      case "coupon":
        coupons.push(row);
        break;
      default:
        products.push(row);
    }
  }
  return { campaigns, streaks, coupons, products };
}

function mergeCouponRows(fromDeals: IDealCard[], fromApi: IDealCard[] | undefined): IDealCard[] {
  const seen = new Set<string>();
  const out: IDealCard[] = [];
  for (const c of [...fromDeals, ...(fromApi || [])]) {
    if (c.source !== "coupon") continue;
    const k = `${String(c.couponId || c.productId)}:${String(c.storeId)}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(c);
  }
  return out;
}

export function StoreDealsTab({ lat, lng, basketItems, onAddToBasket }: StoreDealsTabProps) {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deals, setDeals] = useState<IDealCard[]>([]);
  const [apiCoupons, setApiCoupons] = useState<IDealCard[]>([]);
  const [fallbackCoupons, setFallbackCoupons] = useState<IDealCard[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const goToStore = useCallback(
    (item: IDealCard) => {
      navigation.navigate("station-profile", { stationId: item.storeId });
    },
    [navigation]
  );

  const load = useCallback(async () => {
    if (typeof lat !== "number" || typeof lng !== "number") {
      setDeals([]);
      setApiCoupons([]);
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
        sortBy: "savings",
      });
      setDeals(response.deals || []);
      setApiCoupons(response.coupons || []);
      setFallbackCoupons(response.fallbackCoupons || []);
      setCategories(response.categories || []);
    } catch (error) {
      console.warn("[DealsHub] nearby deals error:", error);
      setDeals([]);
      setApiCoupons([]);
      setFallbackCoupons([]);
      setCategories([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [lat, lng, selectedCategory]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load();
  }, [load]);

  const categoryOptions = useMemo(() => ["All", ...categories], [categories]);

  const { campaigns, streaks, couponRows, productDeals, hasAny } = useMemo(() => {
    if (deals.length > 0) {
      const part = partitionBySource(deals);
      const couponMerged = mergeCouponRows(part.coupons, apiCoupons);
      return {
        campaigns: part.campaigns,
        streaks: part.streaks,
        couponRows: couponMerged,
        productDeals: part.products,
        hasAny:
          part.campaigns.length +
            part.streaks.length +
            couponMerged.length +
            part.products.length >
          0,
      };
    }
    const fb = partitionBySource(fallbackCoupons);
    const couponMerged = mergeCouponRows(fb.coupons, []);
    const total =
      fb.campaigns.length + fb.streaks.length + couponMerged.length + fb.products.length;
    return {
      campaigns: fb.campaigns,
      streaks: fb.streaks,
      couponRows: couponMerged,
      productDeals: fb.products,
      hasAny: total > 0,
    };
  }, [deals, apiCoupons, fallbackCoupons]);

  const basketKeys = useMemo(
    () => new Set(basketItems.map((item) => `${item.productId}:${item.storeId}`)),
    [basketItems]
  );

  const renderSection = (title: string, items: IDealCard[], hideTitle = false) => {
    if (!items.length) return null;
    return (
      <View style={styles.section}>
        {!hideTitle ? <Text style={styles.sectionTitle}>{title}</Text> : null}
        {items.map((item) => (
          <DealCard
            key={cardKey(item)}
            item={item}
            compact
            storeDealsMode
            inBasket={basketKeys.has(`${item.productId}:${item.storeId}`)}
            onPress={goToStore}
            onAddToBasket={onAddToBasket}
          />
        ))}
      </View>
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#166534"]} />
      }
    >
      <DealsHubContextStrip
        eyebrow="STORE DEALS"
        description="Deals shops have posted, Coffee Streak partners, coupons, and per-product markdowns near you. Tap a card to open that store."
      >
        <Tag size={14} color="#166534" strokeWidth={2.2} />
      </DealsHubContextStrip>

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
      </View>

      {loading ? (
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>Loading nearby deals...</Text>
          <Text style={styles.stateText}>We’re matching store pricing, inventory, and nearby locations.</Text>
        </View>
      ) : null}

      {!loading && !hasAny ? (
        <View style={styles.stateCard}>
          <MapPin size={18} color="#166534" strokeWidth={2.2} />
          <Text style={styles.stateTitle}>No nearby deals yet</Text>
          <Text style={styles.stateText}>
            Once nearby stores add deal pricing or promotions, this screen will surface them here first.
          </Text>
        </View>
      ) : null}

      {!loading && hasAny ? (
        <>
          {renderSection("Deals from shops", campaigns)}
          {renderSection("Coffee Streak partners", streaks, true)}
          {renderSection("Coupons", couponRows)}
          {renderSection("Product deals", productDeals)}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 148,
  },
  section: {
    marginBottom: 4,
  },
  sectionTitle: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 10,
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: -0.2,
  },
  filtersBlock: {
    marginBottom: 8,
  },
  filtersLabel: {
    marginHorizontal: 16,
    marginBottom: 10,
    color: "#475569",
    fontSize: 13,
    fontWeight: "800",
  },
  filtersRow: {
    paddingHorizontal: 16,
    paddingBottom: 2,
  },
  filterPillActive: {
    backgroundColor: "#166534",
    borderColor: "#166534",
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
  filterPillText: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "800",
  },
  filterPillTextActive: {
    color: "#FFFFFF",
  },
  stateCard: {
    marginHorizontal: 16,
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
});
