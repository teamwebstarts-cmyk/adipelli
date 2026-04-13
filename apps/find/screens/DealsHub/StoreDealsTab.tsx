import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  ListRenderItem,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { MapPin } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import { dealsHubService } from "../../services";
import { CoffeeStreakCarouselCard } from "./CoffeeStreakCarouselCard";
import { StoreDealCarouselCard } from "./StoreDealCarouselCard";
import { StoreDealsOffersHeader } from "./StoreDealsOffersHeader";

type StoreDealsTabProps = {
  lat?: number;
  lng?: number;
  basketItems: IDealCard[];
  onAddToBasket: (item: IDealCard) => void;
};

const CARD_GAP = 14;
const PRODUCT_CARD_RATIO = 0.84;
const STREAK_CARD_RATIO = 0.72;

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
  const { width: screenW } = useWindowDimensions();
  const productCardW = Math.round(screenW * PRODUCT_CARD_RATIO);
  const streakCardW = Math.round(screenW * STREAK_CARD_RATIO);
  const productSnap = productCardW + CARD_GAP;
  const streakSnap = streakCardW + CARD_GAP;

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

  const renderWideCarouselCard: ListRenderItem<IDealCard> = useCallback(
    ({ item }) => (
      <View style={{ width: productCardW, marginRight: CARD_GAP }}>
        <StoreDealCarouselCard
          item={item}
          cardWidth={productCardW}
          inBasket={basketKeys.has(`${item.productId}:${item.storeId}`)}
          onPress={goToStore}
          onAddToBasket={onAddToBasket}
        />
      </View>
    ),
    [basketKeys, goToStore, onAddToBasket, productCardW]
  );

  const renderStreak: ListRenderItem<IDealCard> = useCallback(
    ({ item }) => (
      <View style={{ width: streakCardW, marginRight: CARD_GAP }}>
        <CoffeeStreakCarouselCard item={item} cardWidth={streakCardW} onPress={goToStore} />
      </View>
    ),
    [goToStore, streakCardW]
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      nestedScrollEnabled
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#166534"]} />
      }
    >
      <StoreDealsOffersHeader
        canGoBack={typeof navigation.canGoBack === "function" ? navigation.canGoBack() : false}
        onBackPress={() => navigation.goBack()}
      />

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
          {campaigns.length ? (
            <View style={styles.carouselSection}>
              <Text style={styles.sectionLabel}>DEALS FROM SHOPS</Text>
              <FlatList
                horizontal
                data={campaigns}
                keyExtractor={cardKey}
                renderItem={renderWideCarouselCard}
                showsHorizontalScrollIndicator={false}
                snapToInterval={productSnap}
                decelerationRate="fast"
                snapToAlignment="start"
                contentContainerStyle={styles.hListContent}
              />
            </View>
          ) : null}

          {streaks.length ? (
            <View style={styles.carouselSection}>
              <Text style={styles.sectionLabelStrong}>COFFEE STREAK PARTNERS</Text>
              <FlatList
                horizontal
                data={streaks}
                keyExtractor={cardKey}
                renderItem={renderStreak}
                showsHorizontalScrollIndicator={false}
                snapToInterval={streakSnap}
                decelerationRate="fast"
                snapToAlignment="start"
                contentContainerStyle={styles.hListContent}
              />
            </View>
          ) : null}

          {couponRows.length ? (
            <View style={styles.carouselSection}>
              <Text style={styles.sectionLabel}>COUPONS NEAR YOU</Text>
              <FlatList
                horizontal
                data={couponRows}
                keyExtractor={cardKey}
                renderItem={renderWideCarouselCard}
                showsHorizontalScrollIndicator={false}
                snapToInterval={productSnap}
                decelerationRate="fast"
                snapToAlignment="start"
                contentContainerStyle={styles.hListContent}
              />
            </View>
          ) : null}

          {productDeals.length ? (
            <View style={styles.carouselSection}>
              <Text style={styles.sectionLabel}>DEALS OF THE DAY</Text>
              <FlatList
                horizontal
                data={productDeals}
                keyExtractor={cardKey}
                renderItem={renderWideCarouselCard}
                showsHorizontalScrollIndicator={false}
                snapToInterval={productSnap}
                decelerationRate="fast"
                snapToAlignment="start"
                contentContainerStyle={styles.hListContent}
              />
            </View>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  content: {
    paddingBottom: 148,
  },
  filtersBlock: {
    marginBottom: 8,
    paddingTop: 10,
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
  carouselSection: {
    backgroundColor: "#F1F5F9",
    paddingTop: 18,
    paddingBottom: 20,
    marginBottom: 8,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  sectionLabel: {
    marginHorizontal: 16,
    marginBottom: 12,
    color: "#64748B",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  sectionLabelStrong: {
    marginHorizontal: 16,
    marginBottom: 12,
    color: "#166534",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  hListContent: {
    paddingLeft: 16,
    paddingRight: 16,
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
