import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  DeviceEventEmitter,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';


import { ProductCardCarousel } from '@/components/product';
import { FyngoSearchBar } from '@/components/search';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { useDisplayCoinBalance } from '@/hooks/useDisplayCoinBalance';
import { AuthCardBackground, PrimaryCta } from '../Auth/authFigmaUi';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { HOME_STORES_EMPTY_COPY } from '@/components/common/emptyStateAssets';

import { getGreeting, getUserFirstName } from './dashboardHelpers';
import { mapCategoryToHomeChip, mapStationToHomeStoreCard } from './homeDataMappers';
import {
  HOME_ASSETS,
  HOME_LAYOUT,
  HOME_ICONS,
} from './figma/homeScreenAssets';
import {
  HomeBannerDots,
  HomeCategoryChip,
  HomeCoinBadge,
  HomeHeadline,
  HomeSectionHeader,
  HomeStoreCard,
} from './figma/homeFigmaUi';
import { TopDealsCarouselSkeleton, HomeCategoryRowSkeleton, HomeStoreCardListSkeleton, HomeBannerSkeleton } from '@/components/skeleton';
import { useDashboardData } from './useDashboardData';
import { useHomeStickyHeader } from './useHomeStickyHeader';
import { getBannerPlaceholder } from '../../utils/fallbackImages';
import { locationService } from '../../services';

/** Nearby stores revealed per scroll batch (client-side from home feed). */
const HOME_STORES_BATCH_SIZE = 5;
import { requestGpsLocation } from '../../services/locationHydration';
import { normalizeCategoryKey } from '../DealsHub/dealsHubScroll';
import { openProductDetail } from '@/utils/productDetailNav';

const HomeBannerItem = React.memo(({
  banner,
  index,
  contentWidth,
  navigation,
}: {
  banner: {
    id: string;
    source: any;
    link?: string;
    storeId?: string;
    origin: 'store' | 'global' | 'fallback';
  };
  index: number;
  contentWidth: number;
  navigation: any;
}) => {
  const [imageError, setImageError] = useState(false);

  let finalSource = banner.source;
  if (imageError || !banner.source || (typeof banner.source === 'object' && 'uri' in banner.source && !banner.source.uri)) {
    finalSource = getBannerPlaceholder(index);
  }

  return (
    <Pressable
      onPress={() => {
        if (banner.link) {
          Linking.openURL(banner.link).catch(() => { });
          return;
        }
        if (banner.storeId) {
          navigation.navigate('station-profile', { stationId: banner.storeId });
        }
      }}
      accessibilityRole="button"
      accessibilityLabel={
        banner.origin === 'store'
          ? `Special deal from nearby store (banner ${index + 1})`
          : `Promotional banner ${index + 1}`
      }
      style={{ width: contentWidth, height: '100%' }}
    >
      <Image
        source={finalSource}
        onError={() => {
          if (banner.source && typeof banner.source === 'object' && 'uri' in banner.source && banner.source.uri) {
            setImageError(true);
          }
        }}
        style={{ width: contentWidth, height: '100%' }}
        resizeMode="cover"
      />
    </Pressable>
  );
});

export default function CustomerHomeScreen() {
  const { sx, u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();

  const {
    user,
    locationName,
    coordinates,
    displayedCategories,
    displayedStations,
    adBanners,
    storeSpecialBanners,
    topDeals,
    unreadNotificationCount,
    isStationLoading,
    isFeedRefreshing,
    needsLocation,
    refreshing,
    onRefresh,
    toggleDealFavorite,
  } = useDashboardData();
  const { coinAmount } = useDisplayCoinBalance();

  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const [locationPromptDismissed, setLocationPromptDismissed] = useState(false);
  const [isSettingGpsLocation, setIsSettingGpsLocation] = useState(false);
  const bannerScrollRef = useRef<ScrollView>(null);

  const padX = u(HOME_LAYOUT.contentPadX);
  const contentWidth = u(HOME_LAYOUT.contentWidth);
  const headerBgHeight = u(HOME_LAYOUT.headerBgHeight) + insets.top;

  const allStoreCards = useMemo(
    () => displayedStations.map(mapStationToHomeStoreCard),
    [displayedStations],
  );

  const [visibleStoreCount, setVisibleStoreCount] = useState(HOME_STORES_BATCH_SIZE);
  const [loadingMoreStores, setLoadingMoreStores] = useState(false);
  const loadingMoreStoresRef = useRef(false);
  const visibleStoreCountRef = useRef(visibleStoreCount);
  visibleStoreCountRef.current = visibleStoreCount;
  const allStoreCardsRef = useRef(allStoreCards);
  allStoreCardsRef.current = allStoreCards;

  useEffect(() => {
    setVisibleStoreCount(HOME_STORES_BATCH_SIZE);
    setLoadingMoreStores(false);
    loadingMoreStoresRef.current = false;
  }, [displayedStations]);

  const storeCards = useMemo(
    () => allStoreCards.slice(0, visibleStoreCount),
    [allStoreCards, visibleStoreCount],
  );

  const hasMoreStores = visibleStoreCount < allStoreCards.length;
  const hasMoreStoresRef = useRef(hasMoreStores);
  hasMoreStoresRef.current = hasMoreStores;

  const loadMoreStores = useCallback(() => {
    if (loadingMoreStoresRef.current || !hasMoreStoresRef.current) return;
    loadingMoreStoresRef.current = true;
    setLoadingMoreStores(true);
    // ponytail: client-side batch from cached feed — skeleton beat before reveal
    setTimeout(() => {
      const total = allStoreCardsRef.current.length;
      setVisibleStoreCount((count) => Math.min(count + HOME_STORES_BATCH_SIZE, total));
      setLoadingMoreStores(false);
      loadingMoreStoresRef.current = false;
    }, 180);
  }, []);

  const tryLoadMoreStores = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const distanceFromBottom =
      contentSize.height - layoutMeasurement.height - contentOffset.y;
    if (
      distanceFromBottom < 320 &&
      hasMoreStoresRef.current &&
      !loadingMoreStoresRef.current
    ) {
      loadMoreStores();
    }
  }, [loadMoreStores]);

  const {
    collapseHeight,
    titleTrailingGap,
    titleBlockTranslateY,
    titleBlockOpacity,
    titleClipHeight,
    titleBlockMarginBottom,
    foxOpacity,
    handleScroll,
  } = useHomeStickyHeader(u, tryLoadMoreStores);

  const [expandedHeaderHeight, setExpandedHeaderHeight] = useState<number | null>(null);
  const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    setExpandedHeaderHeight((prev) => prev ?? height);
  }, []);

  const expandedHeaderEstimate = useMemo(
    () =>
      insets.top +
      u(HOME_LAYOUT.headerContentTop) +
      u(22 + 6 + 20 + 24) +
      collapseHeight +
      titleTrailingGap +
      u(HOME_LAYOUT.searchHeight) +
      u(8),
    [collapseHeight, insets.top, titleTrailingGap, u],
  );
  const expandedHeader = expandedHeaderHeight ?? expandedHeaderEstimate;
  const collapsedHeaderBase = expandedHeader - collapseHeight - titleTrailingGap;
  const scrollSpacerHeight = expandedHeader + u(8);
  const headerOverlayHeight = useMemo(
    () =>
      Animated.add(
        collapsedHeaderBase,
        Animated.add(titleClipHeight, titleBlockMarginBottom),
      ),
    [collapsedHeaderBase, titleBlockMarginBottom, titleClipHeight],
  );

  const categoryChips = useMemo(
    () => displayedCategories.map((cat, index) => mapCategoryToHomeChip(cat, index)),
    [displayedCategories],
  );

  const banners = useMemo(() => {
    const merged: {
      id: string;
      source: any;
      link?: string;
      storeId?: string;
      origin: 'store' | 'global' | 'fallback';
    }[] = [];

    // 1) Store-specific special-deal banners first (most relevant to the user's area).
    for (const b of storeSpecialBanners) {
      if (!b.imageUrl) continue;
      merged.push({
        id: `store:${b.id}`,
        source: { uri: b.imageUrl },
        link: b.link,
        storeId: b.storeId,
        origin: 'store',
      });
    }

    // 2) Global admin-curated banners from the home feed.
    for (const b of adBanners) {
      merged.push({
        id: `global:${b.id}`,
        source: b.imageUrl ? { uri: b.imageUrl } : HOME_ASSETS.flashSaleBanner,
        link: b.link,
        origin: 'global',
      });
    }

    // 3) Fallback to the static image if neither source has anything to show.
    if (merged.length === 0) {
      return [
        { id: 'fallback-1', source: HOME_ASSETS.flashSaleBanner, link: undefined, storeId: undefined, origin: 'fallback' as const },
        { id: 'fallback-2', source: HOME_ASSETS.flashSaleBanner, link: undefined, storeId: undefined, origin: 'fallback' as const },
        { id: 'fallback-3', source: HOME_ASSETS.flashSaleBanner, link: undefined, storeId: undefined, origin: 'fallback' as const },
      ];
    }

    return merged;
  }, [adBanners, storeSpecialBanners]);

  // First load: fallbacks paint immediately; skeleton only on explicit feed refresh.
  const showBannerSkeleton =
    isFeedRefreshing &&
    adBanners.length === 0 &&
    storeSpecialBanners.length === 0;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        body: {
          flex: 1,
        },
        stickyHeader: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 2,
          backgroundColor: '#ffffff',
        },
        headerBg: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: headerBgHeight,
        },
        scrollContent: {
          flexGrow: 1,
          paddingBottom: insets.bottom + u(32),
        },
        headerBlock: {
          paddingTop: insets.top + u(HOME_LAYOUT.headerContentTop),
          paddingHorizontal: padX,
          position: 'relative',
          overflow: 'visible',
        },
        topRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: u(24),
        },
        homeLabel: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          lineHeight: u(22),
          color: '#ffffff',
          textTransform: 'uppercase',
          marginBottom: u(6),
        },
        locationRow: {
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          maxWidth: '100%',
        },
        locationAddressGroup: {
          flexDirection: 'row',
          alignItems: 'center',
          flexShrink: 1,
          minWidth: 0,
          marginLeft: u(6),
        },
        locationText: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(14),
          lineHeight: u(20),
          color: '#ffffff',
          textTransform: 'capitalize',
          flexShrink: 1,
          marginRight: u(4),
        },
        headerActions: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: u(10),
        },
        greeting: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(14),
          lineHeight: u(20),
          color: '#ffffff',
          textTransform: 'capitalize',
          marginBottom: u(8),
        },
        headerFox: {
          position: 'absolute',
          top: u(HOME_LAYOUT.headerFoxTop - HOME_LAYOUT.headerContentTop),
          left: u(HOME_LAYOUT.headerFoxLeft - HOME_LAYOUT.contentPadX),
          width: u(HOME_LAYOUT.headerFoxWidth),
          height: u(HOME_LAYOUT.headerFoxHeight),
          zIndex: 0,
        },
        bannerContainer: {
          width: contentWidth,
          alignSelf: 'center',
          position: 'relative',
          marginBottom: u(24),
        },
        bannerImageLayer: {
          width: contentWidth,
          height: u(HOME_LAYOUT.bannerHeight),
          borderRadius: u(HOME_LAYOUT.bannerRadius),
          position: 'relative',
          overflow: 'visible',
        },
        bannerClip: {
          ...StyleSheet.absoluteFillObject,
          borderRadius: u(HOME_LAYOUT.bannerRadius),
          overflow: 'hidden',
        },
        /**
         * White scallop curve at the bottom of the banner — restored from
         * the original design. The dots ride inside this curve, never
         * floating below the banner image.
         */
        whiteCurve: {
          position: 'absolute',
          // ponytail: 1px bleed kills hairline gap under tab on scaled layouts
          bottom: -1,
          left: '50%',
          marginLeft: u(-70.5),
          width: u(141),
          height: u(15) + 1,
          backgroundColor: '#ffffff',
          borderTopLeftRadius: u(15),
          borderTopRightRadius: u(15),
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2,
        },
        sectionBlock: {
          paddingHorizontal: padX,
        },
        horizontalList: {
          paddingLeft: padX,
        },
        notifBadge: {
          position: 'absolute',
          top: u(2),
          right: u(2),
          minWidth: u(16),
          height: u(16),
          borderRadius: u(8),
          backgroundColor: '#fe5200',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: u(4),
        },
        notifBadgeText: {
          color: '#fff',
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(9),
          lineHeight: u(11),
        },
        emptyStores: {
          paddingVertical: u(24),
          alignItems: 'center',
        },
        emptyText: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(14),
          color: '#888888',
        },
      }),
    [contentWidth, headerBgHeight, insets.bottom, insets.top, padX, screenWidth, u],
  );

  React.useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    const tick = () => {
      setActiveBannerIndex((prevIndex) => {
        const nextIndex = (prevIndex + 1) % banners.length;
        bannerScrollRef.current?.scrollTo({
          x: nextIndex * contentWidth,
          animated: true,
        });
        return nextIndex;
      });
    };
    const start = () => {
      if (interval || banners.length === 0) return;
      interval = setInterval(tick, 4500);
    };
    const stop = () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };
    const onAppState = (state: string) => {
      if (state === 'active') start();
      else stop();
    };
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', onAppState);
    return () => {
      stop();
      sub.remove();
    };
  }, [banners.length, contentWidth]);

  // Preload banner images as soon as the banners array is known so the first
  // paint shows the image rather than a blank slot. We only preload remote
  // URIs — local assets (the fallback banner) are already in the bundle.
  React.useEffect(() => {
    for (const banner of banners) {
      const uri = (banner.source as any)?.uri;
      if (typeof uri === 'string' && uri) {
        Image.prefetch(uri).catch(() => { });
      }
    }
  }, [banners]);

  const handleBannerScroll = useCallback((event: any) => {
    const slideSize = event.nativeEvent.layoutMeasurement.width;
    const offset = event.nativeEvent.contentOffset.x;
    setActiveBannerIndex(Math.round(offset / slideSize));
  }, []);

  const openSearch = useCallback(() => {
    navigation.navigate('search-screen');
  }, [navigation]);

  const openNotifications = useCallback(() => {
    navigation.navigate('alerts');
  }, [navigation]);

  const openLocation = useCallback(() => {
    navigation.navigate('location-select');
  }, [navigation]);

  const openMap = useCallback(() => {
    navigation.navigate('map-location', {
      mode: 'stores',
      initialStores: displayedStations,
      latitude: coordinates?.lat,
      longitude: coordinates?.lng,
      address: locationName,
    });
  }, [navigation, displayedStations, coordinates?.lat, coordinates?.lng, locationName]);

  const openTopDealsList = useCallback(() => {
    navigation.navigate('top-deals-list');
  }, [navigation]);

  const openDealsForYou = useCallback(
    (scrollToCategory?: string) => {
      navigation.navigate('deals', {
        tab: 'forYou',
        ...(scrollToCategory ? { scrollToCategory } : {}),
      });
    },
    [navigation],
  );

  const LocationPin = HOME_ICONS.locationPin;
  const LocationChevron = HOME_ICONS.locationChevron;
  const NotificationIcon = HOME_ICONS.notification;

  const greetingLine = `${getGreeting()} ${getUserFirstName(user?.name)}! 👋`;
  const locationDisplay = useMemo(() => {
    if (needsLocation) return 'Set your location';
    const raw = locationName && locationName !== 'Select Location' ? locationName : 'Choose your location';
    if (raw.length > 23) {
      let truncated = raw.substring(0, 22);
      while (truncated.endsWith(',') || truncated.endsWith(' ')) {
        truncated = truncated.slice(0, -1);
      }
      return truncated;
    }
    return raw;
  }, [locationName, needsLocation]);

  useEffect(() => {
    if (!needsLocation || locationPromptDismissed) {
      setShowLocationPrompt(false);
      return;
    }

    let cancelled = false;
    (async () => {
      const cached = await locationService.getCachedCurrentLocation();
      if (cancelled) return;
      if (cached) {
        setShowLocationPrompt(false);
        return;
      }
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status === 'denied') {
        setShowLocationPrompt(false);
        return;
      }
      setShowLocationPrompt(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [needsLocation, locationPromptDismissed]);

  const handleUseCurrentLocationFromHome = useCallback(async () => {
    setIsSettingGpsLocation(true);
    try {
      const addr = await requestGpsLocation();
      if (!addr) {
        Linking.openSettings().catch(() => { });
        return;
      }
      locationService.setCurrentLocation(addr);
      await locationService.addRecentLocation(addr);
      DeviceEventEmitter.emit('location_updated');
      setShowLocationPrompt(false);
      setLocationPromptDismissed(true);
    } finally {
      setIsSettingGpsLocation(false);
    }
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <Image
          source={HOME_ASSETS.headerBg}
          style={styles.headerBg}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View style={styles.body}>
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          onScroll={handleScroll}
          scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fe5200" />}
        >
          <View style={{ height: scrollSpacerHeight }} />
          {showBannerSkeleton ? (
            <HomeBannerSkeleton u={u} contentWidth={contentWidth} style={{ marginBottom: u(24) }} />
          ) : (
            <View style={styles.bannerContainer}>
              <View style={styles.bannerImageLayer}>
                <View style={styles.bannerClip}>
                  <ScrollView
                    ref={bannerScrollRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={handleBannerScroll}
                    style={{ width: '100%', height: '100%' }}
                  >
                    {banners.map((banner, index) => (
                      <HomeBannerItem
                        key={banner.id}
                        banner={banner}
                        index={index}
                        contentWidth={contentWidth}
                        navigation={navigation}
                      />
                    ))}
                  </ScrollView>
                </View>
                {banners.length > 0 ? (
                  <View style={styles.whiteCurve}>
                    <HomeBannerDots
                      sx={sx}
                      // Cap at 3 dots; modulo uses actual dot count so 1–2 banners don't show ghost dots.
                      activeIndex={activeBannerIndex % Math.min(3, banners.length)}
                      count={Math.min(3, banners.length)}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          )}

          <View style={styles.sectionBlock}>
            <HomeSectionHeader
              sx={sx}
              title="Shop by "
              titleBold="Categories"
              actionLabel="View All"
              onActionPress={() => openDealsForYou()}
            />
          </View>
          {categoryChips.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.horizontalList, { paddingRight: padX, marginBottom: u(24) }]}
            >
              {categoryChips.map((category) => (
                <HomeCategoryChip
                  key={String(category.id)}
                  sx={sx}
                  label={category.label}
                  image={category.image}
                  borderColor={category.borderColor}
                  gradient={category.gradient}
                  selected={false}
                  onPress={() =>
                    openDealsForYou(normalizeCategoryKey(category.filterKey || category.label))
                  }
                />
              ))}
            </ScrollView>
          ) : isStationLoading || isFeedRefreshing ? (
            <HomeCategoryRowSkeleton
              u={u}
              contentContainerStyle={[styles.horizontalList, { paddingRight: padX, marginBottom: u(24) }]}
            />
          ) : null}

          {topDeals.length > 0 ? (
            <>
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
                items={topDeals}
                paddingLeft={HOME_LAYOUT.contentPadX}
                paddingRight={HOME_LAYOUT.contentPadX}
                marginBottom={24}
                onItemPress={(deal) =>
                  openProductDetail(navigation, {
                    productId: deal.productId!,
                    storeId: deal.storeId,
                    productName: deal.title,
                    category: deal.category,
                    dealPrice: deal.dealPrice,
                    originalPrice: deal.originalPrice,
                    dealDescription: deal.dealDescription,
                    badgeLabel: deal.badge,
                    rewardPoints: deal.points,
                    promoProductId: deal.promoProductId,
                  })
                }
                onToggleFavorite={toggleDealFavorite}
              />
            </>
          ) : isFeedRefreshing || refreshing ? (
            // Manual pull-to-refresh: keep the existing platform-native
            // spinner (the user expects a small spinner when *they* pull).
            <View style={[styles.sectionBlock, styles.emptyStores, { marginBottom: u(24) }]}>
              <ActivityIndicator size="small" color="#fe5200" />
            </View>
          ) : (
            // First load (or post-refresh with no data yet): show skeleton
            // cards in the same horizontal row as the real carousel so
            // the layout doesn't shift when the data arrives.
            <>
              <View style={styles.sectionBlock}>
                <HomeSectionHeader
                  sx={sx}
                  title="Top "
                  titleBold="Deals"
                  actionLabel="View All"
                  onActionPress={openTopDealsList}
                />
              </View>
              <TopDealsCarouselSkeleton u={u} padX={padX} count={3} />
            </>
          )}

          <View style={styles.sectionBlock}>
            <HomeSectionHeader
              sx={sx}
              title="Nearby "
              titleBold="stores"
              actionLabel="View on Map"
              onActionPress={openMap}
            />
          </View>


          <View style={styles.sectionBlock}>
            {(isStationLoading || isFeedRefreshing) && storeCards.length === 0 ? (
              <HomeStoreCardListSkeleton u={u} count={2} />
            ) : storeCards.length === 0 ? (
              <View
                style={{
                  paddingVertical: u(24),
                  alignItems: 'center',
                }}
                accessibilityLabel={HOME_STORES_EMPTY_COPY.title}
              >
                <FyngoEmptyState
                  u={u}
                  title={HOME_STORES_EMPTY_COPY.title}
                  description={HOME_STORES_EMPTY_COPY.description}
                />
              </View>
            ) : (
              <>
                {storeCards.map((store) => (
                  <HomeStoreCard
                    key={store.id}
                    sx={sx}
                    onPress={() => navigation.navigate('station-profile', { stationId: store.id })}
                    onRatingPress={() =>
                      navigation.navigate('ratings-reviews', {
                        stationId: store.id,
                        storeName: store.name,
                        category: store.category,
                      })
                    }
                    {...store}
                  />
                ))}
                {loadingMoreStores ? (
                  <HomeStoreCardListSkeleton u={u} count={2} />
                ) : null}
              </>
            )}
          </View>
        </ScrollView>

        <Animated.View
          style={[styles.stickyHeader, { height: headerOverlayHeight, overflow: 'hidden' }]}
          pointerEvents="box-none"
        >
          <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
            <Image
              source={HOME_ASSETS.headerBg}
              style={styles.headerBg}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
            <AuthCardBackground screenW={screenWidth} sx={sx} />
          </View>

          <View style={[styles.headerBlock, { zIndex: 1 }]} onLayout={handleHeaderLayout}>
            <View style={styles.topRow}>
              <View style={{ flex: 1, paddingRight: u(8) }}>
                <Text style={styles.homeLabel}>HOME</Text>
                <Pressable
                  style={styles.locationRow}
                  accessibilityRole="button"
                  accessibilityLabel="Change location"
                  onPress={openLocation}
                >
                  <LocationPin width={u(18)} height={u(15)} />
                  <View style={styles.locationAddressGroup}>
                    <Text style={styles.locationText} numberOfLines={1} ellipsizeMode="clip">
                      {locationDisplay}
                    </Text>
                    <LocationChevron width={u(13)} height={u(8)} />
                  </View>
                </Pressable>
              </View>
              <View style={styles.headerActions}>
                <HomeCoinBadge sx={sx} amount={coinAmount} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Notifications"
                  hitSlop={8}
                  onPress={openNotifications}
                  style={{
                    width: u(35),
                    height: u(35),
                    borderRadius: u(17.5),
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'rgba(255,255,255,0.8)',
                    borderWidth: 1,
                    borderColor: '#ffffff',
                  }}
                >
                  <NotificationIcon width={u(17)} height={u(20)} />
                  {unreadNotificationCount > 0 ? (
                    <View style={styles.notifBadge}>
                      <Text style={styles.notifBadgeText}>
                        {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              </View>
            </View>

            <Animated.View
              style={{
                height: titleClipHeight,
                overflow: 'hidden',
                marginBottom: titleBlockMarginBottom,
              }}
            >
              <Animated.View
                style={{
                  opacity: titleBlockOpacity,
                  transform: [{ translateY: titleBlockTranslateY }],
                }}
              >
                <Text style={styles.greeting}>{greetingLine}</Text>
                <HomeHeadline sx={sx} />
              </Animated.View>
            </Animated.View>

            <Animated.View pointerEvents="none" style={[styles.headerFox, { opacity: foxOpacity }]}>
              <Image
                source={HOME_ASSETS.headerFoxMascot}
                style={{ width: '100%', height: '100%' }}
                resizeMode="contain"
                accessibilityLabel="Fyngo fox mascot"
              />
            </Animated.View>

            <FyngoSearchBar u={u} marginBottom={8} onPress={openSearch} hideShadow />
          </View>
        </Animated.View>
      </View>

      <Modal
        visible={showLocationPrompt}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLocationPrompt(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.45)',
            justifyContent: 'center',
            paddingHorizontal: u(24),
          }}
          onPress={() => setShowLocationPrompt(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: u(20),
              padding: u(24),
              borderWidth: 1,
              borderColor: '#ffe6d5',
            }}
          >
            <Text
              style={{
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(20),
                color: '#101010',
                marginBottom: u(8),
              }}
            >
              Set your location
            </Text>
            <Text
              style={{
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(14),
                color: '#8a8a8a',
                lineHeight: u(20),
                marginBottom: u(20),
              }}
            >
              Share your area to see nearby stores and deals. You can also browse featured offers below.
            </Text>
            <PrimaryCta
              sx={sx}
              label={isSettingGpsLocation ? 'Detecting…' : 'Use current location'}
              marginTop={0}
              loading={isSettingGpsLocation}
              onPress={handleUseCurrentLocationFromHome}
            />
            <PrimaryCta
              sx={sx}
              label="Search or pick on map"
              marginTop={u(12)}
              showGlow={false}
              onPress={() => {
                setShowLocationPrompt(false);
                openLocation();
              }}
            />
            <Pressable
              onPress={() => {
                setLocationPromptDismissed(true);
                setShowLocationPrompt(false);
              }}
              accessibilityRole="button"
              style={{ alignItems: 'center', marginTop: u(12), paddingVertical: u(8) }}
            >
              <Text style={{ fontFamily: FIGMA_FONT.medium, fontSize: u(14), color: '#8a8a8a' }}>
                Browse without location
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
