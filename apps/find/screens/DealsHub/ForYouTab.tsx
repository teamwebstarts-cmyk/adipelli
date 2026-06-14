/**
 * For You tab — Fyngo UI rebuild.
 *
 * Source of truth for visuals: Fyngo `DealsForYouTabContent` in
 * `apps/fingo-ui/screens/Deals/DealsMain/index.tsx`.
 * Source of truth for behavior: existing /deals-hub/personalized endpoint.
 *
 * Pixel-perfect parity with the Fyngo reference:
 *   - Loading → `ForYouTabSkeleton` (no `ActivityIndicator`).
 *   - Empty states use the shared `FyngoEmptyState` — the Store Deals tab
 *     now reuses the same component/copy, so the two tabs match exactly.
 *   - Banner rail uses the `banners` prop (FlashSaleBanner[] from
 *     `useDealsHubBanners`); if none, the rail is hidden (never a
 *     hardcoded default).
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ImageSourcePropType,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import type { FlashSaleBanner } from "../../screens/StoreDetail/storeDetailMappers";

import { useFigmaScale } from "../../hooks/useFigmaScale";
import { resolveImageUrl } from "../../services/utils";
import { fetchWithCache, queryKeys, queryTTL } from "../../hooks/query";
import { ProductCardCarousel } from "../../components/product/ProductCardCarousel";
import { FyngoEmptyState } from "../../components/common/FyngoEmptyState";
import { ForYouTabSkeleton } from "../../components/skeleton/DealsHubSkeleton";
import { DelayedSkeleton } from "../../components/skeleton";
import { HomeSectionHeader } from "../../screens/Dashboard/figma/homeFigmaUi";
import { dealsHubService } from "../../services";

import { dealCardToProductCardData } from "./dealCardAdapter";
import { DealsBannerCarousel } from "./dealsFyngoUi";
import { DEALS_LAYOUT } from "./dealsScreenFyngoAssets";

type ForYouTabProps = {
  lat?: number;
  lng?: number;
  searchQuery?: string;
  /** Store-special-deal banners, filtered to the user's favorite stores. */
  banners?: readonly FlashSaleBanner[];
  onOpenStore: (storeId: string) => void;
};

/** Score used to filter the personalized feed by free-text query. */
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

function bannersToImages(
  banners: readonly FlashSaleBanner[] | undefined,
): ImageSourcePropType[] {
  if (!banners || banners.length === 0) return [];
  return banners
    .filter((b) => !!b.imageUrl)
    .map((b) => ({ uri: resolveImageUrl(b.imageUrl) }));
}

export function ForYouTab({
  lat,
  lng,
  searchQuery = "",
  banners,
  onOpenStore,
}: ForYouTabProps) {
  const navigation = useNavigation<any>();
  const { sx, u } = useFigmaScale();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [allDeals, setAllDeals] = useState<IDealCard[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    if (typeof lat !== "number" || typeof lng !== "number") {
      setAllDeals([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const response = await fetchWithCache(
        queryKeys.personalizedDeals({ lat, lng, category: undefined }),
        () => dealsHubService.getPersonalized({ lat, lng }),
        { staleTime: queryTTL.long },
      );
      const basedOnPurchases = response.sections?.basedOnPurchases || [];
      const favoriteStores = response.sections?.favoriteStores || [];
      setAllDeals([...basedOnPurchases, ...favoriteStores]);
    } catch (error) {
      console.warn("[DealsHub] personalized error:", error);
      setAllDeals([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load();
  }, [load]);

  const visibleDeals = useMemo(
    () => allDeals.filter((d) => matchesQuery(d, searchQuery)),
    [allDeals, searchQuery]
  );

  const sectionDeals = useMemo(() => {
    if (visibleDeals.length === 0) return [[], [], []] as IDealCard[][];
    const chunk = Math.max(1, Math.ceil(visibleDeals.length / 3));
    return [
      visibleDeals.slice(0, chunk),
      visibleDeals.slice(chunk, chunk * 2),
      visibleDeals.slice(chunk * 2),
    ];
  }, [visibleDeals]);

  const bannerImages = useMemo(() => bannersToImages(banners), [banners]);

  const handleItemPress = useCallback(
    (item: { id: string; storeId?: string }) => {
      if (item.storeId) onOpenStore(item.storeId);
    },
    [onOpenStore]
  );

  const handleToggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const openTopDealsList = useCallback(() => {
    if (navigation.getParent) {
      navigation.getParent()?.navigate("top-deals-list");
    } else {
      navigation.navigate("top-deals-list");
    }
  }, [navigation]);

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
        loadingWrap: {
          flex: 1,
          minHeight: u(360),
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: u(DEALS_LAYOUT.contentPadX),
        },
        emptyWrap: {
          paddingHorizontal: u(DEALS_LAYOUT.contentPadX),
          paddingVertical: u(60),
          minHeight: u(350),
          alignItems: "center",
          justifyContent: "center",
        },
      }),
    [u]
  );

  // Loading state — skeleton, not spinner.
  if (loading) {
    return (
      <View style={styles.container}>
        <DelayedSkeleton isLoading delay={300}>
          <ForYouTabSkeleton />
        </DelayedSkeleton>
      </View>
    );
  }

  // No data ever loaded — same FyngoEmptyState as the Store Deals tab.
  if (allDeals.length === 0) {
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
        <View style={styles.emptyWrap}>
          <FyngoEmptyState
            u={u}
            title="No deals yet"
            description="Nothing in range right now. Try again later or widen your search area."
          />
        </View>
      </ScrollView>
    );
  }

  // Search yielded no matches — same FyngoEmptyState as the Store Deals tab.
  if (searchQuery && visibleDeals.length === 0) {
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
        <View style={styles.emptyWrap}>
          <FyngoEmptyState
            u={u}
            title="No deals yet"
            query={searchQuery}
          />
        </View>
      </ScrollView>
    );
  }

  // Normal state — 3 sections (split for-yous) interleaved with banner
  // carousel (only when the home feed supplied banners).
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
            items={sectionDeals[0].map((item) =>
              dealCardToProductCardData(
                item,
                favorites.has(`${String(item.storeId)}:${String(item.productId)}`),
              ),
            )}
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
            items={sectionDeals[1].map((item) =>
              dealCardToProductCardData(
                item,
                favorites.has(`${String(item.storeId)}:${String(item.productId)}`),
              ),
            )}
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
            items={sectionDeals[2].map((item) =>
              dealCardToProductCardData(
                item,
                favorites.has(`${String(item.storeId)}:${String(item.productId)}`),
              ),
            )}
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
