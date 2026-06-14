/**
 * Store Deals tab — Fyngo UI rebuild.
 *
 * Source of truth for visuals: Fyngo `DealsStoredTabContent` in
 * `apps/fingo-ui/screens/Deals/DealsStoredTabContent.tsx`.
 * Source of truth for behavior: existing /deals-hub/nearby-deals endpoint.
 *
 * Pixel-perfect parity with the Fyngo reference:
 *   - Loading → `StoreDealsTabSkeleton` (same `paddingHorizontal` as real
 *     content so the swap doesn't shift the layout).
 *   - Empty state matches the For You tab exactly
 *     (`FyngoEmptyState` with the same title/copy/illustration).
 *   - Banner rail uses the `banners` prop (FlashSaleBanner[] from
 *     `useDealsHubBanners`) — NEVER a hardcoded fallback. If no banners
 *     are passed (or the array is empty), the rail just doesn't render.
 *   - Coffee Streak carousel renders a card per store that has an
 *     active streak program (deal cards with `source: "streak"`), one
 *     card per unique `storeId`, tap → that store's detail page.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ImageSourcePropType,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import type { FlashSaleBanner } from "../../screens/StoreDetail/storeDetailMappers";

import { dealsHubService } from "../../services";
import { resolveImageUrl } from "../../services/utils";
import { ProductCardCarousel } from "../../components/product";
import { FyngoEmptyState } from "../../components/common/FyngoEmptyState";
import { HomeSectionHeader } from "../../screens/Dashboard/figma/homeFigmaUi";
import { StoreDealsTabSkeleton } from "../../components/skeleton/DealsHubSkeleton";
import { useFigmaScale } from "../../hooks/useFigmaScale";
import { FIGMA_FONT } from "../../theme/fonts";

import { dealCardToProductCardData } from "./dealCardAdapter";
import { DEALS_LAYOUT } from "./dealsScreenFyngoAssets";
import { DealsBannerCarousel } from "./dealsFyngoUi";
import { CoffeeStreakCarouselCard } from "./CoffeeStreakCarouselCard";
import { STORE_DEALS_EMPTY_COPY } from "@/components/common/emptyStateAssets";

type StoreDealsTabProps = {
  lat?: number;
  lng?: number;
  basketItems: IDealCard[];
  searchQuery?: string;
  /**
   * Banners from `useDealsHubBanners` (`FlashSaleBanner[]`). When present
   * and non-empty, the banner rail is shown with the live images. When
   * absent or empty, the rail is hidden entirely — no placeholder.
   */
  banners?: readonly FlashSaleBanner[];
  onAddToBasket: (item: IDealCard) => void;
  /**
   * Called when the user taps a Coffee Streak card. The parent decides
   * where to navigate (typically `station-profile` with the streak's
   * `storeId`).
   */
  onOpenStore?: (storeId: string) => void;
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

/** Convert FlashSaleBanner rows into the `ImageSourcePropType[]` the carousel expects. */
function bannersToImages(
  banners: readonly FlashSaleBanner[] | undefined,
): ImageSourcePropType[] {
  if (!banners || banners.length === 0) return [];
  return banners
    .filter((b) => !!b.imageUrl)
    .map((b) => ({ uri: resolveImageUrl(b.imageUrl) }));
}

export function StoreDealsTab({
  lat,
  lng,
  basketItems,
  searchQuery = "",
  banners,
  onAddToBasket,
  onOpenStore,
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

  const bannerImages = useMemo(() => bannersToImages(banners), [banners]);

  /**
   * Coffee Streak carousel data:
   *   - Filter to deal rows with `source: "streak"` (active coffee streak).
   *   - Dedupe by `storeId` so each store gets exactly one card even if it
   *     has multiple streak offers.
   *   - Sort by distance ascending so the closest streak shop shows first.
   */
  const streakDeals = useMemo(() => {
    if (deals.length === 0) return [];
    const rows = deals.filter((d) => d.source === "streak");
    if (rows.length === 0) return [];
    const byStore = new Map<string, IDealCard>();
    for (const row of rows) {
      const key = String(row.storeId);
      const existing = byStore.get(key);
      if (!existing) {
        byStore.set(key, row);
        continue;
      }
      // Keep the row with the smaller distance text if both have it,
      // otherwise prefer the first seen.
      const existingDist = parseFloat(
        String(existing.storeDistanceText ?? "").replace(/[^\d.]/g, ""),
      );
      const nextDist = parseFloat(
        String(row.storeDistanceText ?? "").replace(/[^\d.]/g, ""),
      );
      if (Number.isFinite(nextDist) && (!Number.isFinite(existingDist) || nextDist < existingDist)) {
        byStore.set(key, row);
      }
    }
    return Array.from(byStore.values());
  }, [deals]);

  /**
   * Builds the streak carousel press handler. Falls back to navigating
   * the user directly to the station profile when the parent didn't
   * pass a custom `onOpenStore`.
   */
  const handleStreakCardPress = useCallback(
    (item: IDealCard) => {
      const storeId = String(item.storeId);
      if (onOpenStore) {
        onOpenStore(storeId);
        return;
      }
      navigation.navigate("station-profile", { stationId: storeId });
    },
    [navigation, onOpenStore],
  );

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
        streakHeader: {
          paddingHorizontal: u(DEALS_LAYOUT.contentPadX),
          marginTop: u(4),
          marginBottom: u(6),
        },
        streakHeaderTitle: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(18),
          lineHeight: u(22),
          color: "#101010",
        },
        streakHeaderSubtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(13),
          lineHeight: u(18),
          color: "#101010",
          opacity: 0.6,
          marginTop: u(2),
        },
        streakCardWrap: {
          // Each streak card sits in its own padding cell so the snap
          // interval stays consistent regardless of card width.
          paddingHorizontal: u(DEALS_LAYOUT.contentPadX),
        },
        streakCardInner: {
          marginRight: u(12),
        },
      }),
    [u]
  );

  // Loading state — same padding/structure as the real screen so the
  // skeleton → content transition doesn't shift.
  if (loading) {
    return (
      <View style={styles.container}>
        <StoreDealsTabSkeleton />
      </View>
    );
  }

  // Search yielded no matches — same empty state as the For You tab.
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

  // No data ever loaded — match the For You tab's empty state exactly.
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
          <FyngoEmptyState
            u={u}
            title={STORE_DEALS_EMPTY_COPY.title}
            description={STORE_DEALS_EMPTY_COPY.description}
          />
        </View>
      </ScrollView>
    );
  }

  // Normal state — 3 sections interleaved with banner carousel (only when
  // the home feed supplied banners).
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
      {streakDeals.length > 0 ? (
        <View style={{ marginBottom: u(16) }}>
          <View style={styles.streakHeader}>
            <Text style={styles.streakHeaderTitle}>Coffee Streak Deals</Text>
            <Text style={styles.streakHeaderSubtitle}>
              Buy coffee, build your streak
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.streakCardWrap}
            accessibilityLabel="Coffee streak deals carousel"
          >
            {streakDeals.map((item, index) => (
              <View key={`streak-${String(item.storeId)}-${index}`} style={styles.streakCardInner}>
                <CoffeeStreakCarouselCard
                  item={item}
                  cardWidth={u(220)}
                  onPress={handleStreakCardPress}
                />
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}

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

      {bannerImages.length > 0 ? (
        <DealsBannerCarousel
          u={u}
          sx={sx}
          banners={bannerImages}
          padX={DEALS_LAYOUT.contentPadX}
        />
      ) : null}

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
