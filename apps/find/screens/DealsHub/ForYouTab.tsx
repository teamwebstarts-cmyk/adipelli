/**
 * For You tab — Fyngo UI rebuild.
 *
 * Source of truth for visuals: Fyngo `DealsForYouTabContent` in
 * `apps/fingo-ui/screens/Deals/DealsMain/index.tsx`.
 *
 * Source of truth for behavior: existing `/promo-products/top-deals`
 * endpoint (same one `TopDealsList` uses). The previous personalized
 * (`/deals-hub/personalized`) feed was removed — this tab now shows
 * the active promo products grouped by category, reusing the exact
 * `ProductCardCarousel` UI as the rest of the Deals surface so cards
 * stay identical to the dedicated Top Deals screen.
 *
 * Pixel-perfect parity with the Fyngo reference:
 *   - Loading → `ForYouTabSkeleton` (no `ActivityIndicator`).
 *   - Empty states use the shared `FyngoEmptyState` — the Store Deals tab
 *     reuses the same component/copy, so the two tabs match exactly.
 *   - Banner rail uses the `banners` prop (FlashSaleBanner[] from
 *     `useDealsHubBanners`); if none, the rail is hidden (never a
 *     hardcoded default).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  ImageSourcePropType,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import type { FlashSaleBanner } from "../../screens/StoreDetail/storeDetailMappers";

import { useFigmaScale } from "../../hooks/useFigmaScale";
import { resolveImageUrl } from "../../services/utils";
import { fetchWithCache, queryKeys, queryTTL, useQuery, useToggleFavoriteProduct } from "../../hooks/query";
import { favoriteService } from "../../services";
import { collectFavoriteProductIds, isProductFavorited } from "../../utils/favoriteProductId";
import { ProductCardCarousel } from "../../components/product/ProductCardCarousel";
import { FyngoEmptyState } from "../../components/common/FyngoEmptyState";
import { ForYouTabSkeleton, BannerRailSkeleton } from "../../components/skeleton/DealsHubSkeleton";
import { DelayedSkeleton } from "../../components/skeleton";
import { HomeSectionHeader } from "../../screens/Dashboard/figma/homeFigmaUi";
import { promoProductService } from "../../services";

import { dealCardToProductCardData } from "./dealCardAdapter";
import type { ProductCardData } from "../../components/product/productCardAssets";
import { DealsBannerCarousel } from "./dealsFyngoUi";
import { DEALS_CAROUSEL_SPACING, DEALS_LAYOUT } from "./dealsScreenFyngoAssets";
import { filterOrphanDeals } from "../../utils/dealSanity";
import { findCategoryBucketKey } from "./dealsHubScroll";

type ForYouTabProps = {
  isActive?: boolean;
  lat?: number;
  lng?: number;
  searchQuery?: string;
  bottomScrollPadding?: number;
  headerScrollY: Animated.Value;
  headerScrollYRef: React.MutableRefObject<number>;
  scrollSpacerHeight: number;
  banners?: readonly FlashSaleBanner[];
  bannersLoading?: boolean;
  onOpenStore: (storeId: string) => void;
  scrollRef?: React.RefObject<ScrollView | null>;
  /** Keeps list offset aligned with the shared sticky header when tabs switch. */
  scrollAnchor?: number;
  /** When set, scroll to the matching category section after promos load. */
  scrollToCategory?: string;
};

/** Score used to filter the promo feed by free-text query. */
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

/** Capitalize the first letter of a category string for the section header. */
function titleCaseCategory(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "Other";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function ForYouTab({
  isActive = true,
  lat,
  lng,
  searchQuery = "",
  bottomScrollPadding = 0,
  headerScrollY,
  headerScrollYRef,
  scrollSpacerHeight,
  banners,
  bannersLoading,
  onOpenStore,
  scrollRef,
  scrollAnchor = 0,
  scrollToCategory,
}: ForYouTabProps) {
  const navigation = useNavigation<any>();
  const { sx, u } = useFigmaScale();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [allPromos, setAllPromos] = useState<IDealCard[]>([]);
  const toggleFavoriteMutation = useToggleFavoriteProduct();
  const favoriteProductsQuery = useQuery({
    queryKey: queryKeys.favoriteProducts(),
    queryFn: () => favoriteService.listProducts(),
    staleTime: queryTTL.medium,
  });
  const favoriteIdSet = useMemo(
    () => collectFavoriteProductIds(favoriteProductsQuery.data),
    [favoriteProductsQuery.data],
  );
  const scrollYRef = useRef(0);
  const sectionOffsetsRef = useRef<Record<string, number>>({});
  const lastScrolledCategoryRef = useRef<string | null>(null);

  const handleScrollListener = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nativeEvent = event.nativeEvent;
      if (!nativeEvent) return;
      const y = nativeEvent.contentOffset.y;
      scrollYRef.current = y;
      if (isActive) headerScrollYRef.current = y;
    },
    [headerScrollYRef, isActive],
  );

  const onScroll = useMemo(
    () =>
      isActive
        ? Animated.event([{ nativeEvent: { contentOffset: { y: headerScrollY } } }], {
            useNativeDriver: false,
            listener: handleScrollListener,
          })
        : undefined,
    [handleScrollListener, headerScrollY, isActive],
  );

  useEffect(() => {
    if (!isActive || loading) return;
    // ponytail: category deep-link wins over tab-switch scroll anchor
    if (scrollToCategory) return;
    scrollRef?.current?.scrollTo({ y: scrollAnchor, animated: false });
    scrollYRef.current = scrollAnchor;
  }, [isActive, loading, scrollAnchor, scrollRef, scrollToCategory]);
  const load = useCallback(async () => {
    try {
      // Locked decision: this tab mirrors TopDealsList — same source, same
      // 24-item limit, same coordinate-or-no-coordinate fallback.
      const params: { lat?: number; lng?: number; limit: number } = {
        limit: 24,
      };
      if (typeof lat === "number" && typeof lng === "number") {
        params.lat = lat;
        params.lng = lng;
      }
      const promos = await fetchWithCache(
        queryKeys.promoTopDeals(params),
        () => promoProductService.getTopDeals(params),
        { staleTime: queryTTL.long },
      );
      setAllPromos(filterOrphanDeals(promos ?? []));
    } catch (error) {
      console.warn("[DealsHub] promo top deals error:", error);
      setAllPromos([]);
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
    () => allPromos.filter((d) => matchesQuery(d, searchQuery)),
    [allPromos, searchQuery]
  );

  /**
   * Group the visible promos by their `category` field, preserving the
   * backend's relative order inside each bucket. Categories without a
   * value fall into a single trailing "Other" section.
   */
  const categoryBuckets = useMemo(() => {
    if (visibleDeals.length === 0) {
      return [] as Array<{ key: string; label: string; items: IDealCard[] }>;
    }
    const order: string[] = [];
    const grouped = new Map<string, IDealCard[]>();
    for (const item of visibleDeals) {
      const raw = (item.category ?? "").trim();
      const key = raw ? raw.toLowerCase() : "__other__";
      if (!grouped.has(key)) {
        grouped.set(key, []);
        order.push(key);
      }
      grouped.get(key)!.push(item);
    }
    return order.map((key) => {
      const bucket = grouped.get(key) ?? [];
      const label = key === "__other__" ? "Other" : titleCaseCategory(bucket[0]?.category ?? key);
      return { key, label, items: bucket };
    });
  }, [visibleDeals]);

  const tryScrollToCategory = useCallback(() => {
    if (!scrollToCategory || !isActive || loading) return;
    if (scrollToCategory === lastScrolledCategoryRef.current) return;
    const bucketKey = findCategoryBucketKey(categoryBuckets, scrollToCategory);
    if (!bucketKey) return;
    const y = sectionOffsetsRef.current[bucketKey];
    if (y == null) return;
    lastScrolledCategoryRef.current = scrollToCategory;
    requestAnimationFrame(() => {
      scrollRef?.current?.scrollTo({ y: Math.max(0, y - u(8)), animated: true });
    });
  }, [scrollToCategory, isActive, loading, categoryBuckets, scrollRef, u]);

  useEffect(() => {
    if (scrollToCategory !== lastScrolledCategoryRef.current) {
      lastScrolledCategoryRef.current = null;
    }
  }, [scrollToCategory]);

  useEffect(() => {
    tryScrollToCategory();
  }, [tryScrollToCategory]);

  const bannerImages = useMemo(() => bannersToImages(banners), [banners]);

  const handleItemPress = useCallback(
    (item: ProductCardData) => {
      // ponytail: For You promos → product detail (same route as Home Top Deals),
      // not store profile.
      const productId =
        item.productId ||
        (item.id.includes(":") ? item.id.split(":")[1] : item.id);
      navigation.navigate("top-deals-detail", {
        productId,
        storeId: item.storeId,
        productName: item.title,
        category: item.category,
        dealPrice: item.dealPrice,
        originalPrice: item.originalPrice,
        dealDescription: item.dealDescription,
        badgeLabel: item.badge,
        rewardPoints: item.points,
        favorited: item.favorited,
      });
    },
    [navigation],
  );

  const handleToggleFavorite = useCallback(
    (productKey: string) => {
      toggleFavoriteMutation.mutate(productKey);
    },
    [toggleFavoriteMutation],
  );

  const openTopDealsList = useCallback(() => {
    if (navigation.getParent) {
      navigation.getParent()?.navigate("top-deals-list");
    } else {
      navigation.navigate("top-deals-list");
    }
  }, [navigation]);

  const scrollProps = {
    onScroll,
    scrollEventThrottle: 16 as const,
    scrollEnabled: true as const,
  };

  const scrollSpacer = <View style={{ height: scrollSpacerHeight }} />;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: "transparent" },
        content: { paddingBottom: bottomScrollPadding + u(16) },
        sectionBlock: {
          paddingHorizontal: u(DEALS_LAYOUT.contentPadX),
          marginBottom: u(DEALS_LAYOUT.sectionBlockMarginBottom),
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
    [bottomScrollPadding, u]
  );

  // Loading state — skeleton, not spinner.
  if (loading) {
    return (
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={styles.content}
        scrollEnabled={false}
        showsVerticalScrollIndicator={false}
      >
        {scrollSpacer}
        <DelayedSkeleton isLoading delay={300}>
          <ForYouTabSkeleton />
        </DelayedSkeleton>
      </ScrollView>
    );
  }

  // No data ever loaded — same FyngoEmptyState as the Store Deals tab.
  if (allPromos.length === 0) {
    return (
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        {...scrollProps}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#fe5200"]}
            tintColor="#fe5200"
          />
        }
      >
        {scrollSpacer}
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
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        {...scrollProps}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#fe5200"]}
            tintColor="#fe5200"
          />
        }
      >
        {scrollSpacer}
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

  // Normal state — one category section per promo bucket. Banner rail is
  // dropped between the first two sections when the home feed supplied
  // banners (mirrors the previous For You visual rhythm).
  return (
    <ScrollView
      ref={scrollRef}
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      {...scrollProps}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#fe5200"]}
          tintColor="#fe5200"
        />
      }
    >
      {scrollSpacer}
      {categoryBuckets.map((bucket, index) => (
        <View
          key={bucket.key}
          style={styles.dealsSection}
          onLayout={(event) => {
            const y = event.nativeEvent?.layout?.y;
            if (y == null || !Number.isFinite(y)) return;
            sectionOffsetsRef.current[bucket.key] = y;
            tryScrollToCategory();
          }}
        >
          <View style={styles.sectionBlock}>
            <HomeSectionHeader
              sx={sx}
              title="Top "
              titleBold={bucket.label}
              actionLabel="View All"
              onActionPress={openTopDealsList}
              style={{ marginBottom: u(DEALS_LAYOUT.sectionHeaderMarginBottom) }}
            />
          </View>
          <ProductCardCarousel
            sx={sx}
            u={u}
            items={bucket.items.map((item) =>
              dealCardToProductCardData(
                item,
                isProductFavorited(
                  favoriteIdSet,
                  { productId: item.productId, id: item.productId },
                  !!item.isFavorited,
                ),
              ),
            )}
            paddingLeft={DEALS_LAYOUT.contentPadX}
            paddingRight={DEALS_LAYOUT.contentPadX}
            paddingBottom={DEALS_CAROUSEL_SPACING.paddingBottom}
            marginBottom={DEALS_CAROUSEL_SPACING.marginBottom}
            onItemPress={handleItemPress}
            onToggleFavorite={handleToggleFavorite}
          />
          {index === 0 && (
            bannerImages.length > 0 ? (
              <DealsBannerCarousel
                u={u}
                sx={sx}
                banners={bannerImages}
                padX={DEALS_LAYOUT.contentPadX}
              />
            ) : bannersLoading ? (
              <BannerRailSkeleton u={u} padX={DEALS_LAYOUT.contentPadX} />
            ) : null
          )}
        </View>
      ))}
    </ScrollView>
  );
}