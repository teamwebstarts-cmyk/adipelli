/**
 * Store Deals tab — Fyngo UI rebuild.
 *
 * Screen 1 layout (filter = All):
 *   Coffee Streak → category pills → Top Deals (high offers, paginated) →
 *   banner rail → lazy category sections (Candy Deals, …).
 *
 * Filtered category: 2-column product grid (shop-detail style), paginated.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  ImageSourcePropType,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import type { FlashSaleBanner } from "../../screens/StoreDetail/storeDetailMappers";

import { dealsHubService, favoriteService } from "../../services";
import { resolveImageUrl } from "../../services/utils";
import { fetchWithCache, queryKeys, queryTTL, useQuery, useToggleFavoriteProduct } from "../../hooks/query";
import { collectFavoriteProductIds, isProductFavorited } from "../../utils/favoriteProductId";
import { StoreDealProductCardCarousel } from "../../components/product/StoreDealProductCardCarousel";
import { ShopProductCard } from "../../components/product/ShopProductCard";
import { SHOP_PRODUCT_CARD_LAYOUT } from "../../components/product/shopProductCardAssets";
import { FyngoEmptyState } from "../../components/common/FyngoEmptyState";
import { HomeSectionHeader } from "../../screens/Dashboard/figma/homeFigmaUi";
import { StoreDealsTabSkeleton, BannerRailSkeleton } from "../../components/skeleton/DealsHubSkeleton";
import { DelayedSkeleton } from "../../components/skeleton";
import { useFigmaScale } from "../../hooks/useFigmaScale";
import { FIGMA_FONT } from "../../theme/fonts";

import {
  dealCardToShopProductCardData,
  dealCardToStoreDealProductCardData,
} from "./dealCardAdapter";
import { DEALS_CAROUSEL_SPACING, DEALS_LAYOUT } from "./dealsScreenFyngoAssets";
import { DealsBannerCarousel, DealsSectionHeader } from "./dealsFyngoUi";
import { CoffeeStreakBannerCarousel } from "./CoffeeStreakBannerCarousel";
import { STORE_DEALS_EMPTY_COPY } from "@/components/common/emptyStateAssets";
import { filterOrphanDeals } from "../../utils/dealSanity";
import { hasDisplayableProductName } from "@adipeli/shared-types/src/productNameSanity";
import {
  buildCategoryDealSections,
  CATEGORY_SECTION_INITIAL,
  CATEGORY_SECTION_PAGE,
  filterStoreDealProducts,
  formatCategoryLabel,
  GRID_INITIAL,
  GRID_PAGE,
  LAZY_SECTIONS_INITIAL,
  sortDealsByOfferDesc,
  TOP_DEALS_INITIAL,
  TOP_DEALS_PAGE,
} from "./storeDealsLogic";

type StoreDealsTabProps = {
  isActive?: boolean;
  lat?: number;
  lng?: number;
  basketItems: IDealCard[];
  searchQuery?: string;
  bottomScrollPadding?: number;
  headerScrollY: Animated.Value;
  headerScrollYRef: React.MutableRefObject<number>;
  scrollSpacerHeight: number;
  banners?: readonly FlashSaleBanner[];
  bannersLoading?: boolean;
  onAddToBasket: (item: IDealCard) => void;
  onOpenStore?: (storeId: string) => void;
  scrollRef?: React.RefObject<ScrollView | null>;
  /** Keeps list offset aligned with the shared sticky header when tabs switch. */
  scrollAnchor?: number;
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

function bannersToImages(
  banners: readonly FlashSaleBanner[] | undefined,
): ImageSourcePropType[] {
  if (!banners || banners.length === 0) return [];
  return banners
    .filter((b) => !!b.imageUrl)
    .map((b) => ({ uri: resolveImageUrl(b.imageUrl) }));
}

function chunkProducts<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export function StoreDealsTab({
  isActive = true,
  lat,
  lng,
  basketItems: _basketItems,
  searchQuery = "",
  bottomScrollPadding = 0,
  headerScrollY,
  headerScrollYRef,
  scrollSpacerHeight,
  banners,
  bannersLoading,
  onAddToBasket: _onAddToBasket,
  onOpenStore,
  scrollRef,
  scrollAnchor = 0,
}: StoreDealsTabProps) {
  const navigation = useNavigation<any>();
  const { sx, u } = useFigmaScale();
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

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deals, setDeals] = useState<IDealCard[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [topDealsVisible, setTopDealsVisible] = useState(TOP_DEALS_INITIAL);
  const [sectionItemLimit, setSectionItemLimit] = useState(CATEGORY_SECTION_INITIAL);
  const [visibleSectionCount, setVisibleSectionCount] = useState(LAZY_SECTIONS_INITIAL);
  const [gridVisibleCount, setGridVisibleCount] = useState(GRID_INITIAL);
  const scrollYRef = useRef(0);

  useEffect(() => {
    if (!isActive) return;
    scrollRef?.current?.scrollTo({ y: scrollAnchor, animated: false });
    scrollYRef.current = scrollAnchor;
  }, [isActive, scrollAnchor, scrollRef]);

  const isAllFilter = selectedCategory === "All";

  useEffect(() => {
    setTopDealsVisible(TOP_DEALS_INITIAL);
    setSectionItemLimit(CATEGORY_SECTION_INITIAL);
    setVisibleSectionCount(LAZY_SECTIONS_INITIAL);
    setGridVisibleCount(GRID_INITIAL);
  }, [selectedCategory, lat, lng]);

  const load = useCallback(
    async (forceRefresh = false) => {
      if (typeof lat !== "number" || typeof lng !== "number") {
        setDeals([]);
        setCategories([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const apiCategory = isAllFilter ? undefined : selectedCategory;
      const cacheKey = `v2:${lat.toFixed(3)}:${lng.toFixed(3)}:${apiCategory ?? "all"}`;
      const cached = storeDealsCache.get(cacheKey);
      const now = Date.now();
      const isCacheFresh = !!cached && now - cached.timestamp < DEALS_CACHE_TTL_MS;

      if (!forceRefresh && isCacheFresh && cached) {
        setDeals(filterOrphanDeals(cached.deals));
        setCategories(cached.categories);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      try {
        const response = await fetchWithCache(
          queryKeys.nearbyDeals({
            lat,
            lng,
            category: apiCategory,
          }),
          () =>
            dealsHubService.getNearbyDeals({
              lat,
              lng,
              category: apiCategory,
              sortBy: "savings",
              limit: 40, // max nearby stores — backend returns all limited deals at those stores
            }),
          { staleTime: queryTTL.long },
        );
        const nextDeals = filterOrphanDeals(response.deals || []);
        const nextCategories = response.categories || [];

        setDeals(nextDeals);
        setCategories(nextCategories);

        storeDealsCache.set(cacheKey, {
          deals: nextDeals,
          coupons: filterOrphanDeals(response.coupons || []),
          fallbackCoupons: filterOrphanDeals(response.fallbackCoupons || []),
          categories: nextCategories,
          timestamp: now,
        });
      } catch (error) {
        console.warn("[DealsHub] nearby deals error:", error);
        setDeals([]);
        setCategories([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAllFilter, lat, lng, selectedCategory],
  );

  useEffect(() => {
    setLoading(true);
    void load(false);
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load(true);
  }, [load]);

  const categoryOptions = useMemo(() => {
    const fromApi = categories.map((c) => formatCategoryLabel(c));
    const unique = Array.from(new Set(fromApi.filter(Boolean)));
    return ["All", ...unique];
  }, [categories]);

  const { products } = useMemo(() => {
    if (deals.length > 0) {
      const part = partitionBySource(deals);
      return { products: part.products };
    }
    return { products: [] as IDealCard[] };
  }, [deals]);

  const visibleProducts = useMemo(
    () => products.filter((p) => matchesQuery(p, searchQuery)),
    [products, searchQuery],
  );

  const dealProducts = useMemo(
    () => filterStoreDealProducts(visibleProducts),
    [visibleProducts],
  );

  const topDealsPool = useMemo(
    () => sortDealsByOfferDesc(dealProducts),
    [dealProducts],
  );

  const topDealsShown = useMemo(
    () => topDealsPool.slice(0, topDealsVisible),
    [topDealsPool, topDealsVisible],
  );

  const categorySections = useMemo(
    () => buildCategoryDealSections(visibleProducts),
    [visibleProducts],
  );

  const visibleCategorySections = useMemo(
    () => categorySections.slice(0, visibleSectionCount),
    [categorySections, visibleSectionCount],
  );

  const filteredGridDeals = useMemo(() => {
    if (isAllFilter) return [];
    const needle = selectedCategory.toLowerCase();
    return sortDealsByOfferDesc(
      dealProducts.filter(
        (row) => formatCategoryLabel(row.category || "").toLowerCase() === needle,
      ),
    );
  }, [dealProducts, isAllFilter, selectedCategory]);

  const gridDealsShown = useMemo(
    () => filteredGridDeals.slice(0, gridVisibleCount),
    [filteredGridDeals, gridVisibleCount],
  );

  const bannerImages = useMemo(() => bannersToImages(banners), [banners]);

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

  const hasAny = dealProducts.length > 0 || streakDeals.length > 0;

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

  const handleToggleFavorite = useCallback(
    (productKey: string) => {
      toggleFavoriteMutation.mutate(productKey);
    },
    [toggleFavoriteMutation],
  );

  const handleCarouselPress = useCallback(
    (item: { id: string; storeId?: string }) => {
      if (item.storeId) {
        navigation.navigate("station-profile", { stationId: item.storeId });
      }
    },
    [navigation],
  );

  const handleGridProductPress = useCallback(
    (item: { id: string }) => {
      const productId = item.id.split(":").pop();
      if (productId) {
        navigation.navigate("top-deals-detail", { productId });
      }
    },
    [navigation],
  );

  const handleCombinedScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const nativeEvent = event.nativeEvent;
      if (!nativeEvent) return;
      const y = nativeEvent.contentOffset.y;
      scrollYRef.current = y;
      if (isActive) headerScrollYRef.current = y;
      const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
      const nearBottom =
        layoutMeasurement.height + contentOffset.y >= contentSize.height - u(220);

      if (!nearBottom) return;

      if (isAllFilter) {
        if (topDealsVisible < topDealsPool.length) {
          setTopDealsVisible((prev) =>
            Math.min(prev + TOP_DEALS_PAGE, topDealsPool.length),
          );
        }
        if (visibleSectionCount < categorySections.length) {
          setVisibleSectionCount((prev) => Math.min(prev + 1, categorySections.length));
        }
        setSectionItemLimit((prev) => prev + CATEGORY_SECTION_PAGE);
      } else if (gridVisibleCount < filteredGridDeals.length) {
        setGridVisibleCount((prev) =>
          Math.min(prev + GRID_PAGE, filteredGridDeals.length),
        );
      }
    },
    [
      categorySections.length,
      filteredGridDeals.length,
      gridVisibleCount,
      headerScrollYRef,
      isActive,
      isAllFilter,
      topDealsPool.length,
      topDealsVisible,
      u,
      visibleSectionCount,
    ],
  );

  const onScroll = useMemo(
    () =>
      isActive
        ? Animated.event([{ nativeEvent: { contentOffset: { y: headerScrollY } } }], {
            useNativeDriver: false,
            listener: handleCombinedScroll,
          })
        : undefined,
    [handleCombinedScroll, headerScrollY, isActive],
  );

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
        filterRowWrap: {
          paddingLeft: u(DEALS_LAYOUT.contentPadX),
          marginBottom: u(8),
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
        gridWrap: {
          paddingHorizontal: u(DEALS_LAYOUT.contentPadX),
          marginTop: u(8),
        },
        gridRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: u(SHOP_PRODUCT_CARD_LAYOUT.rowGap),
        },
        loadMoreHint: {
          textAlign: "center",
          color: "#808080",
          fontSize: u(12),
          fontFamily: FIGMA_FONT.regular,
          marginVertical: u(12),
        },
      }),
    [bottomScrollPadding, u],
  );

  const mapToStoreCard = useCallback(
    (item: IDealCard) => {
      if (!hasDisplayableProductName(item.productName)) return null;
      return dealCardToStoreDealProductCardData(
        item,
        isProductFavorited(
          favoriteIdSet,
          { productId: item.productId, id: item.productId },
          !!item.isFavorited,
        ),
      );
    },
    [favoriteIdSet],
  );

  const toStoreCards = useCallback(
    (items: IDealCard[]) =>
      items
        .map(mapToStoreCard)
        .filter((card): card is NonNullable<ReturnType<typeof mapToStoreCard>> => card != null),
    [mapToStoreCard],
  );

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
          <StoreDealsTabSkeleton />
        </DelayedSkeleton>
      </ScrollView>
    );
  }

  if (searchQuery && products.length > 0 && visibleProducts.length === 0) {
    return (
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        {...scrollProps}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#fe5200"]} tintColor="#fe5200" />
        }
      >
        {scrollSpacer}
        <View style={styles.stateCard}>
          <FyngoEmptyState u={u} title="No deals yet" query={searchQuery} />
        </View>
      </ScrollView>
    );
  }

  if (!hasAny) {
    return (
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        {...scrollProps}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#fe5200"]} tintColor="#fe5200" />
        }
      >
        {scrollSpacer}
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

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      {...scrollProps}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#fe5200"]} tintColor="#fe5200" />
      }
    >
      {scrollSpacer}
      {streakDeals.length > 0 ? (
        <View style={{ marginBottom: u(16) }}>
          <CoffeeStreakBannerCarousel
            u={u}
            items={streakDeals}
            padX={DEALS_LAYOUT.contentPadX}
            onPressItem={handleStreakCardPress}
            onPressGetStarted={handleStreakCardPress}
          />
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
            const active = category === selectedCategory || (category === "All" && isAllFilter);
            const firstWord = category.trim().split(/\s+/)[0] || "";
            return (
              <TouchableOpacity
                key={category}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setSelectedCategory(category)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[styles.filterPillText, active && styles.filterPillTextActive]}
                  numberOfLines={1}
                  ellipsizeMode="clip"
                >
                  {firstWord}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {isAllFilter ? (
        <>
          {topDealsShown.length > 0 ? (
            <View style={styles.dealsSection}>
              <View style={styles.sectionBlock}>
                <HomeSectionHeader
                  sx={sx}
                  title="Top "
                  titleBold="Deals"
                  actionLabel="View All"
                  onActionPress={openTopDealsList}
                  style={{ marginBottom: u(DEALS_LAYOUT.sectionHeaderMarginBottom) }}
                />
              </View>
              <StoreDealProductCardCarousel
                sx={sx}
                items={toStoreCards(topDealsShown)}
                paddingLeft={DEALS_LAYOUT.contentPadX}
                paddingRight={DEALS_LAYOUT.contentPadX}
                paddingBottom={DEALS_CAROUSEL_SPACING.paddingBottom}
                marginBottom={DEALS_CAROUSEL_SPACING.marginBottom}
                onItemPress={handleCarouselPress}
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
          ) : bannersLoading ? (
            <BannerRailSkeleton u={u} padX={DEALS_LAYOUT.contentPadX} />
          ) : null}

          {visibleCategorySections.map((section) => {
            const slice = section.items.slice(0, sectionItemLimit);
            if (slice.length === 0) return null;
            return (
              <View key={section.category} style={styles.dealsSection}>
                <View style={styles.sectionBlock}>
                  <DealsSectionHeader
                    u={u}
                    sx={sx}
                    title={
                      section.title.endsWith(" Deals")
                        ? `${section.title.slice(0, -" Deals".length)} `
                        : `${section.title} `
                    }
                    titleBold="Deals"
                  />
                </View>
                <StoreDealProductCardCarousel
                  sx={sx}
                  items={toStoreCards(slice)}
                  paddingLeft={DEALS_LAYOUT.contentPadX}
                  paddingRight={DEALS_LAYOUT.contentPadX}
                  paddingBottom={DEALS_CAROUSEL_SPACING.paddingBottom}
                  marginBottom={DEALS_CAROUSEL_SPACING.marginBottom}
                  onItemPress={handleCarouselPress}
                  onToggleFavorite={handleToggleFavorite}
                />
              </View>
            );
          })}

          {visibleSectionCount < categorySections.length ? (
            <Text style={styles.loadMoreHint}>Scroll for more categories…</Text>
          ) : null}
        </>
      ) : (
        <>
          {gridDealsShown.length === 0 ? (
            <View style={styles.stateCard}>
              <FyngoEmptyState
                u={u}
                title={`No ${selectedCategory} deals`}
                description="Try another category or check back later."
              />
            </View>
          ) : (
            <View style={styles.gridWrap}>
              {chunkProducts(
                gridDealsShown
                  .filter((item) => hasDisplayableProductName(item.productName))
                  .map((item) =>
                    dealCardToShopProductCardData(
                      item,
                      isProductFavorited(
                        favoriteIdSet,
                        { productId: item.productId, id: item.productId },
                        !!item.isFavorited,
                      ),
                    ),
                  ),
                2,
              ).map((row, rowIndex) => (
                <View key={`grid-row-${rowIndex}`} style={styles.gridRow}>
                  {row.map((item) => (
                    <ShopProductCard
                      key={item.id}
                      sx={sx}
                      {...item}
                      onPress={() => handleGridProductPress(item)}
                    />
                  ))}
                  {row.length === 1 ? (
                    <View style={{ width: u(SHOP_PRODUCT_CARD_LAYOUT.width) }} />
                  ) : null}
                </View>
              ))}
            </View>
          )}
          {gridVisibleCount < filteredGridDeals.length ? (
            <Text style={styles.loadMoreHint}>Scroll for more products…</Text>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
