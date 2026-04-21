import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Platform,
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
import { ShopsDealsImageRail } from "./ShopsDealsImageRail";
import { StoreDealCarouselCard } from "./StoreDealCarouselCard";
import { DH, DH_RADIUS } from "./dealsHubTheme";

type StoreDealsTabProps = {
  lat?: number;
  lng?: number;
  basketItems: IDealCard[];
  onAddToBasket: (item: IDealCard) => void;
};

const CARD_GAP = 14;
const PRODUCT_CARD_RATIO = 0.84;
const DAY_DEALS_GRID_GAP = 10;
const DAY_DEALS_PAD = 16;
const DEALS_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

type StoreDealsCachedData = {
  deals: IDealCard[];
  coupons: IDealCard[];
  fallbackCoupons: IDealCard[];
  categories: string[];
  timestamp: number;
};

const storeDealsCache = new Map<string, StoreDealsCachedData>();

function cardKey(item: IDealCard): string {
  return `${item.source || "deal"}:${String(item.couponId || item.productId)}:${String(item.storeId)}`;
}

function chunkPairs<T>(items: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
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

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.sectionHeaderBlock}>
      <Text style={styles.sectionTitleMain}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );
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
  const streakCardW = Math.floor((screenW - 32 - 12) / 2);
  const dayDealCardW = Math.floor((screenW - DAY_DEALS_PAD * 2 - DAY_DEALS_GRID_GAP) / 2);
  const productSnap = productCardW + CARD_GAP;
  const streakSnap = streakCardW + 12;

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

  const load = useCallback(async (forceRefresh = false) => {
    if (typeof lat !== "number" || typeof lng !== "number") {
      setDeals([]);
      setApiCoupons([]);
      setFallbackCoupons([]);
      setCategories([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const cacheKey = `${lat.toFixed(3)}:${lng.toFixed(3)}:${selectedCategory}`;
    const cached = storeDealsCache.get(cacheKey);
    const now = Date.now();
    const isCacheFresh = !!cached && now - cached.timestamp < DEALS_CACHE_TTL_MS;

    if (!forceRefresh && isCacheFresh && cached) {
      setDeals(cached.deals);
      setApiCoupons(cached.coupons);
      setFallbackCoupons(cached.fallbackCoupons);
      setCategories(cached.categories);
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
      const nextDeals = response.deals || [];
      const nextCoupons = response.coupons || [];
      const nextFallbackCoupons = response.fallbackCoupons || [];
      const nextCategories = response.categories || [];

      setDeals(nextDeals);
      setApiCoupons(nextCoupons);
      setFallbackCoupons(nextFallbackCoupons);
      setCategories(nextCategories);

      storeDealsCache.set(cacheKey, {
        deals: nextDeals,
        coupons: nextCoupons,
        fallbackCoupons: nextFallbackCoupons,
        categories: nextCategories,
        timestamp: now,
      });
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
    void load(false);
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load(true);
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
      <View style={{ width: streakCardW, marginRight: 12 }}>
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
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[DH.primary]} tintColor={DH.primary} />
      }
    >
      <View style={styles.filtersSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          {categoryOptions.map((category) => {
            const active = selectedCategory === category;
            return (
              <TouchableOpacity
                key={category}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setSelectedCategory(category)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>{category}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.stateCard}>
          <View style={styles.stateIconCircle}>
            <ActivityIndicator size="large" color={DH.primary} />
          </View>
          <Text style={styles.stateTitle}>Loading deals…</Text>
          <Text style={styles.stateText}>Hang on — we’re fetching offers near you.</Text>
        </View>
      ) : null}

      {!loading && !hasAny ? (
        <View style={styles.stateCard}>
          <View style={styles.stateIconCircleMuted}>
            <MapPin size={22} color={DH.primary} strokeWidth={2.2} />
          </View>
          <Text style={styles.stateTitle}>No deals yet</Text>
          <Text style={styles.stateText}>
            Nothing in range right now. Try again later or widen your search area.
          </Text>
        </View>
      ) : null}

      {!loading && hasAny ? (
        <>
          {campaigns.length ? (
            <View style={styles.carouselSection}>
              <SectionHeader title="Deals from shops" subtitle="Stores with offers near you" />
              <ShopsDealsImageRail items={campaigns} onOpenStore={goToStore} />
            </View>
          ) : null}

          {streaks.length ? (
            <View style={styles.carouselSection}>
              <SectionHeader title="Free coffee nearby" subtitle="Coffee Streak partners" />
              <FlatList
                horizontal
                data={streaks}
                keyExtractor={cardKey}
                renderItem={renderStreak}
                showsHorizontalScrollIndicator={false}
                snapToInterval={streakSnap}
                decelerationRate="fast"
                snapToAlignment="start"
                contentContainerStyle={styles.hListContentTight}
              />
            </View>
          ) : null}

          {couponRows.length ? (
            <View style={styles.carouselSection}>
              <SectionHeader title="Coupons" subtitle="Use in store where available" />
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
              <SectionHeader title="Deals of the day" subtitle="Top savings today" />
              <View style={styles.dayDealsGrid}>
                {chunkPairs(productDeals).map((pair) => (
                  <View
                    key={`day-deals-row-${cardKey(pair[0])}`}
                    style={[styles.dayDealsRow, { gap: DAY_DEALS_GRID_GAP, paddingHorizontal: DAY_DEALS_PAD }]}
                  >
                    <StoreDealCarouselCard
                      item={pair[0]}
                      cardWidth={dayDealCardW}
                      variant="grid"
                      hideBasket
                      onPress={goToStore}
                    />
                    {pair[1] ? (
                      <StoreDealCarouselCard
                        item={pair[1]}
                        cardWidth={dayDealCardW}
                        variant="grid"
                        hideBasket
                        onPress={goToStore}
                      />
                    ) : (
                      <View style={{ width: dayDealCardW }} />
                    )}
                  </View>
                ))}
              </View>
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
    backgroundColor: "transparent",
  },
  content: {
    paddingBottom: 148,
    paddingTop: 0,
  },
  filtersSection: {
    marginHorizontal: 16,
    marginBottom: 18,
    marginTop: 8,
    backgroundColor: "transparent",
  },
  filtersRow: {
    paddingRight: 4,
    paddingLeft: 0,
    paddingBottom: 2,
    flexDirection: "row",
    alignItems: "center",
  },
  filterPillActive: {
    backgroundColor: DH.primary,
    borderColor: DH.primary,
    ...Platform.select({
      ios: {
        shadowColor: DH.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.22,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "rgba(12, 10, 9, 0.1)",
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  filterPillText: {
    color: DH.text,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  filterPillTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  carouselSection: {
    backgroundColor: "transparent",
    paddingTop: 6,
    paddingBottom: 8,
    marginBottom: 0,
  },
  sectionHeaderBlock: {
    marginHorizontal: 16,
    marginBottom: 10,
  },
  sectionTitleMain: {
    color: DH.ink,
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.35,
    lineHeight: 24,
  },
  sectionSubtitle: {
    marginTop: 2,
    color: DH.textMuted,
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
    maxWidth: "96%",
  },
  hListContent: {
    paddingLeft: 16,
    paddingRight: 16,
  },
  hListContentTight: {
    paddingLeft: 16,
    paddingRight: 16,
  },
  dayDealsGrid: {
    marginBottom: 4,
  },
  dayDealsRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  stateCard: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 16,
    backgroundColor: DH.surfaceCard,
    borderRadius: DH_RADIUS.sheet,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: DH.borderHair,
    ...Platform.select({
      ios: {
        shadowColor: DH.shadow,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.07,
        shadowRadius: 20,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  stateIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: DH.surfaceMint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DH.borderHair,
  },
  stateIconCircleMuted: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: DH.surfaceMint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: DH.borderLight,
  },
  stateTitle: {
    color: DH.ink,
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  stateText: {
    marginTop: 8,
    color: DH.textMuted,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: "600",
    textAlign: "center",
    maxWidth: 300,
  },
});
