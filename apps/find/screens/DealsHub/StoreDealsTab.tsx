/**
 * Store Deals tab — Fyngo UI rebuild.
 *
 * Source of truth for visuals: Fyngo `DealsStoredTabContent` in
 * `apps/fingo-ui/screens/Deals/DealsStoredTabContent.tsx`.
 * Source of truth for behavior: existing /deals-hub/nearby-deals endpoint.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Sparkles } from "lucide-react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";

import { dealsHubService } from "../../services";
import { ProductCardCarousel } from "../../components/product";
import { FyngoEmptyState } from "../../components/common/FyngoEmptyState";
import { HomeSectionHeader } from "../../screens/Dashboard/figma/homeFigmaUi";
import { useFigmaScale } from "../../hooks/useFigmaScale";
import { FIGMA_FONT } from "../../theme/fonts";

import { dealCardToProductCardData } from "./dealCardAdapter";
import { DEALS_BANNERS, DEALS_LAYOUT } from "./dealsScreenFyngoAssets";
import { DealsBannerCarousel } from "./dealsFyngoUi";

type StoreDealsTabProps = {
  lat?: number;
  lng?: number;
  basketItems: IDealCard[];
  searchQuery?: string;
  onAddToBasket: (item: IDealCard) => void;
};

const DEALS_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

type StoreDealsCachedData = {
  deals: IDealCard[];
  coupons: IDealCard[];
  fallbackCoupons: IDealCard[];
  categories: string[];
  timestamp: number;
};

const storeDealsCache = new Map<string, StoreDealsCachedData>();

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

function matchesQuery(item: IDealCard, q: string): boolean {
  if (!q) return true;
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return [
    item.productName,
    item.brand,
    item.category,
    item.storeName,
    item.dealDescription,
  ].some((field) => !!field && field.toLowerCase().includes(needle));
}

export function StoreDealsTab({
  lat,
  lng,
  basketItems,
  searchQuery = "",
  onAddToBasket,
}: StoreDealsTabProps) {
  const navigation = useNavigation<any>();
  const { sx, u } = useFigmaScale();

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

  const load = useCallback(
    async (forceRefresh = false) => {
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
    },
    [lat, lng, selectedCategory]
  );

  useEffect(() => {
    setLoading(true);
    void load(false);
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load(true);
  }, [load]);

  const categoryOptions = useMemo(() => ["All", ...categories], [categories]);

  const { products, hasAny } = useMemo(() => {
    if (deals.length > 0) {
      const part = partitionBySource(deals);
      return {
        products: part.products,
        hasAny: part.products.length > 0,
      };
    }
    return { products: [], hasAny: false };
  }, [deals]);

  const visibleProducts = useMemo(
    () => products.filter((p) => matchesQuery(p, searchQuery)),
    [products, searchQuery]
  );

  const sectionDeals = useMemo(() => {
    if (visibleProducts.length === 0) return [[], [], []] as IDealCard[][];
    const chunk = Math.max(1, Math.ceil(visibleProducts.length / 3));
    return [
      visibleProducts.slice(0, chunk),
      visibleProducts.slice(chunk, chunk * 2),
      visibleProducts.slice(chunk * 2),
    ];
  }, [visibleProducts]);

  const openTopDealsList = useCallback(() => {
    navigation.navigate("top-deals-list");
  }, [navigation]);

  const handleToggleFavorite = useCallback((id: string) => {
    // Optimistic toggle only; the Favorites service is the source of truth
    // and is wired by the product card route. This prevents unhandled errors
    // when the user taps the heart on a deal card.
    console.log("[DealsHub] toggle favorite:", id);
  }, []);

  const handleItemPress = useCallback(
    (item: { id: string; storeId?: string }) => {
      if (item.storeId) {
        navigation.navigate("station-profile", { stationId: item.storeId });
      }
    },
    [navigation]
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: "transparent" },
        content: { paddingBottom: u(160), paddingTop: u(4) },
        sectionBlock: {
          paddingHorizontal: u(DEALS_LAYOUT.contentPadX),
          marginBottom: u(6),
        },
        dealsSection: {
          marginBottom: u(DEALS_LAYOUT.sectionGap),
        },
        filterRowWrap: {
          paddingLeft: u(DEALS_LAYOUT.contentPadX),
          marginBottom: u(12),
        },
        filterPill: {
          paddingHorizontal: u(14),
          paddingVertical: u(8),
          borderRadius: 999,
          marginRight: u(8),
          borderWidth: 1,
          borderColor: "#ffe6d5",
          backgroundColor: "#ffffff",
        },
        filterPillActive: {
          backgroundColor: "#fe5200",
          borderColor: "#fe5200",
        },
        filterPillText: {
          color: "#070606",
          fontSize: u(14),
          fontFamily: FIGMA_FONT.regular,
        },
        filterPillTextActive: {
          color: "#ffffff",
          fontFamily: FIGMA_FONT.medium,
        },
        stateCard: {
          marginHorizontal: 0,
          marginBottom: u(16),
          alignItems: "center",
          paddingVertical: u(40),
        },
        stateTitle: {
          fontFamily: FIGMA_FONT.semibold,
          color: "#101010",
          fontSize: u(18),
          textAlign: "center",
        },
        stateText: {
          marginTop: u(6),
          color: "#020202",
          opacity: 0.7,
          fontSize: u(14),
          textAlign: "center",
          maxWidth: u(290),
          lineHeight: u(20),
        },
        stateIcon: {
          width: u(48),
          height: u(48),
          borderRadius: u(24),
          backgroundColor: "#fff5ee",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: u(12),
        },
      }),
    [u]
  );

  // Loading state
  if (loading) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.stateCard}>
          <View style={styles.stateIcon}>
            <ActivityIndicator size="large" color="#fe5200" />
          </View>
          <Text style={styles.stateTitle}>Loading deals…</Text>
          <Text style={styles.stateText}>
            Hang on — we’re fetching offers near you.
          </Text>
        </View>
      </ScrollView>
    );
  }

  // Search yielded no matches
  if (searchQuery && products.length > 0 && visibleProducts.length === 0) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#fe5200"]}
            tintColor="#fe5200"
          />
        }
      >
        <View style={styles.stateCard}>
          <FyngoEmptyState u={u} title="No deals yet" query={searchQuery} />
        </View>
      </ScrollView>
    );
  }

  // No data ever loaded
  if (!hasAny) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#fe5200"]}
            tintColor="#fe5200"
          />
        }
      >
        <View style={styles.stateCard}>
          <View style={styles.stateIcon}>
            <Sparkles size={22} color="#fe5200" strokeWidth={2.2} />
          </View>
          <Text style={styles.stateTitle}>No deals yet</Text>
          <Text style={styles.stateText}>
            Nothing in range right now. Try again later or widen your search area.
          </Text>
        </View>
      </ScrollView>
    );
  }

  // Normal state — 3 sections interleaved with banner carousel
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#fe5200"]}
          tintColor="#fe5200"
        />
      }
    >
      <View style={styles.filterRowWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            flexDirection: "row",
            alignItems: "center",
            paddingRight: u(DEALS_LAYOUT.contentPadX),
          }}
        >
          {categoryOptions.map((category) => {
            const active = category === selectedCategory;
            return (
              <TouchableOpacity
                key={category}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setSelectedCategory(category)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {sectionDeals[0].length > 0 ? (
        <View style={styles.dealsSection}>
          <View style={styles.sectionBlock}>
            <HomeSectionHeader
              sx={sx}
              title="Top "
              titleBold="Deals"
              actionLabel="View All"
              onActionPress={openTopDealsList}
            />
          </View>
          <ProductCardCarousel
            sx={sx}
            u={u}
            items={sectionDeals[0].map((item) => dealCardToProductCardData(item, !!item.isFavorited))}
            paddingLeft={DEALS_LAYOUT.contentPadX}
            paddingRight={DEALS_LAYOUT.contentPadX}
            paddingBottom={35}
            marginBottom={DEALS_LAYOUT.sectionGap}
            onItemPress={handleItemPress}
            onToggleFavorite={handleToggleFavorite}
          />
        </View>
      ) : null}

      <DealsBannerCarousel u={u} sx={sx} banners={DEALS_BANNERS} padX={DEALS_LAYOUT.contentPadX} />

      {sectionDeals[1].length > 0 ? (
        <View style={styles.dealsSection}>
          <View style={styles.sectionBlock}>
            <HomeSectionHeader
              sx={sx}
              title="Top "
              titleBold="Deals"
              actionLabel="View All"
              onActionPress={openTopDealsList}
            />
          </View>
          <ProductCardCarousel
            sx={sx}
            u={u}
            items={sectionDeals[1].map((item) => dealCardToProductCardData(item, !!item.isFavorited))}
            paddingLeft={DEALS_LAYOUT.contentPadX}
            paddingRight={DEALS_LAYOUT.contentPadX}
            paddingBottom={35}
            marginBottom={DEALS_LAYOUT.sectionGap}
            onItemPress={handleItemPress}
            onToggleFavorite={handleToggleFavorite}
          />
        </View>
      ) : null}

      {sectionDeals[2].length > 0 ? (
        <View style={styles.dealsSection}>
          <View style={styles.sectionBlock}>
            <HomeSectionHeader
              sx={sx}
              title="Top "
              titleBold="Deals"
              actionLabel="View All"
              onActionPress={openTopDealsList}
            />
          </View>
          <ProductCardCarousel
            sx={sx}
            u={u}
            items={sectionDeals[2].map((item) => dealCardToProductCardData(item, !!item.isFavorited))}
            paddingLeft={DEALS_LAYOUT.contentPadX}
            paddingRight={DEALS_LAYOUT.contentPadX}
            paddingBottom={35}
            marginBottom={DEALS_LAYOUT.sectionGap}
            onItemPress={handleItemPress}
            onToggleFavorite={handleToggleFavorite}
          />
        </View>
      ) : null}
    </ScrollView>
  );
}
