import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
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
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';


import { ProductCardCarousel } from '@/components/product';
import { FyngoSearchBar } from '@/components/search';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';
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
  HomeSectionHeader,
  HomeStoreCard,
} from './figma/homeFigmaUi';
import { TopDealsCarouselSkeleton, HomeCategoryRowSkeleton, HomeStoreCardListSkeleton, HomeBannerSkeleton } from '@/components/skeleton';
import { useDashboardData } from './useDashboardData';
import { getBannerPlaceholder } from '../../utils/fallbackImages';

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
    coinAmount,
    unreadNotificationCount,
    selectedCategoryId,
    selectCategory,
    isStationLoading,
    isFeedRefreshing,
    needsLocation,
    refreshing,
    onRefresh,
    toggleDealFavorite,
  } = useDashboardData();

  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const bannerScrollRef = useRef<ScrollView>(null);

  const scrollY = useRef(new Animated.Value(0)).current;

  const titleOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  // Collapses greeting+headline height to 0 as user scrolls — same pattern as
  // the Deals screen. This lets the banner rise up cleanly with no blank gap.
  const greetingLineH = u(20 + 8);          // greeting lineHeight + marginBottom
  const headlineLineH = u(35 * 2 + 16);     // headline ~2 lines + marginBottom
  const titleBlockNaturalH = greetingLineH + headlineLineH;
  const titleBlockTranslateY = scrollY.interpolate({
    inputRange: [0, 120],
    outputRange: [0, -titleBlockNaturalH],
    extrapolate: 'clamp',
  });

  const foxOpacity = scrollY.interpolate({
    inputRange: [30, 150],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const collapsedHeight = insets.top + u(160);

  const searchBarTranslateY = scrollY.interpolate({
    inputRange: [0, titleBlockNaturalH],
    outputRange: [titleBlockNaturalH, 0],
    extrapolateRight: 'clamp',
  });

  const headerBgOpacity = scrollY.interpolate({
    inputRange: [0, titleBlockNaturalH],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const handleDashboardScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.setValue(event.nativeEvent.contentOffset.y);
    },
    [scrollY],
  );

  const padX = u(HOME_LAYOUT.contentPadX);
  const contentWidth = u(HOME_LAYOUT.contentWidth);
  const headerBgHeight = u(HOME_LAYOUT.headerBgHeight) + insets.top;

  const storeCards = useMemo(
    () => displayedStations.slice(0, 2).map(mapStationToHomeStoreCard),
    [displayedStations],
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
        stickyHeaderContainer: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 10,
          paddingHorizontal: padX,
          paddingBottom: u(8),
        },
        headerBg: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: headerBgHeight,
        },
        scrollContent: {
          paddingBottom: u(32),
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
        headline: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(30),
          lineHeight: u(35),
          color: '#ffffff',
          textTransform: 'capitalize',
          marginBottom: u(16),
          maxWidth: u(283),
        },
        headlineLight: {
          fontFamily: FIGMA_FONT.regular,
        },
        searchBlock: {
          position: 'relative',
          overflow: 'visible',
          zIndex: 1,
        },
        searchBarLayer: {
          position: 'relative',
          zIndex: 2,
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
          overflow: 'hidden',
          position: 'relative',
        },
        /**
         * White scallop curve at the bottom of the banner — restored from
         * the original design. The dots ride inside this curve, never
         * floating below the banner image.
         */
        whiteCurve: {
          position: 'absolute',
          bottom: 0,
          left: '50%',
          marginLeft: u(-70.5),
          width: u(141),
          height: u(15),
          backgroundColor: '#ffffff',
          borderTopLeftRadius: u(15),
          borderTopRightRadius: u(15),
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1,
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
    [contentWidth, headerBgHeight, insets.top, padX, screenWidth, u],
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
        Image.prefetch(uri).catch(() => {});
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

  const LocationPin = HOME_ICONS.locationPin;
  const LocationChevron = HOME_ICONS.locationChevron;
  const NotificationIcon = HOME_ICONS.notification;

  const greetingLine = `${getGreeting()} ${getUserFirstName(user?.name)}! 👋`;
  const locationDisplay = useMemo(() => {
    const raw = locationName && locationName !== 'Select Location' ? locationName : 'Choose your location';
    if (raw.length > 23) {
      let truncated = raw.substring(0, 22);
      while (truncated.endsWith(',') || truncated.endsWith(' ')) {
        truncated = truncated.slice(0, -1);
      }
      return truncated;
    }
    return raw;
  }, [locationName]);

  useEffect(() => {
    if (!needsLocation) {
      setShowLocationPrompt(false);
      return;
    }

    const firstPrompt = setTimeout(() => setShowLocationPrompt(true), 8000);
    const interval = setInterval(() => setShowLocationPrompt(true), 60_000);

    return () => {
      clearTimeout(firstPrompt);
      clearInterval(interval);
    };
  }, [needsLocation]);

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

      {/* Sticky Header Overlay */}
      <View
        style={[
          styles.stickyHeaderContainer,
          {
            paddingTop: insets.top + u(HOME_LAYOUT.headerContentTop),
            height: collapsedHeight + titleBlockNaturalH,
          },
        ]}
        pointerEvents="box-none"
      >
        {/* Background Image of the Sticky Header — aligned pixel-perfectly with main screen bg */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: collapsedHeight,
            opacity: headerBgOpacity,
            overflow: 'hidden',
          }}
          pointerEvents="none"
        >
          <Image
            source={HOME_ASSETS.headerBg}
            style={{
              width: screenWidth,
              height: headerBgHeight,
              position: 'absolute',
              top: 0,
              left: 0,
            }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </Animated.View>

        <View style={[styles.topRow, { marginBottom: u(12) }]}>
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

        {/* Sticky Search Bar - translated inside the fixed header for 100% clickable iOS compliance */}
        <Animated.View
          style={{
            transform: [{ translateY: searchBarTranslateY }],
            width: '100%',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <FyngoSearchBar u={u} marginBottom={8} onPress={openSearch} hideShadow />
        </Animated.View>
      </View>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        onScroll={handleDashboardScroll}
        scrollEventThrottle={16}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fe5200" />}
      >
        <View style={styles.headerBlock}>
          {/* Spacer to push greeting below the fixed top header */}
          <View style={{ height: u(64) }} />

          {/* Collapses via translateY clip — height must not be animated with native driver */}
          <View style={{ height: titleBlockNaturalH, overflow: 'hidden' }}>
            <Animated.View
              style={{
                opacity: titleOpacity,
                transform: [{ translateY: titleBlockTranslateY }],
              }}
            >
              <Text style={styles.greeting}>{greetingLine}</Text>
              <Text style={styles.headline}>
                Discover stores <Text style={styles.headlineLight}>around you</Text>
              </Text>
            </Animated.View>
          </View>

          {/* Spacer/Placeholder for the search bar which is now in the fixed header */}
          <View style={{ height: u(HOME_LAYOUT.searchHeight) + u(16) }} />

          <Animated.View pointerEvents="none" style={[styles.headerFox, { opacity: foxOpacity }]}>
            <Image
              source={HOME_ASSETS.headerFoxMascot}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
              accessibilityLabel="Fyngo fox mascot"
            />
          </Animated.View>
        </View>

        {showBannerSkeleton ? (
          <HomeBannerSkeleton u={u} contentWidth={contentWidth} style={{ marginBottom: u(24) }} />
        ) : (
          <View style={styles.bannerContainer}>
            <View style={styles.bannerImageLayer}>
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
        )}

        <View style={styles.sectionBlock}>
          <HomeSectionHeader sx={sx} title="Shop by " titleBold="Categories" actionLabel="View All" />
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
                selected={selectedCategoryId === String(category.id)}
                onPress={() => selectCategory(String(category.id))}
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
                navigation.navigate('top-deals-detail', {
                  productId: deal.productId || deal.id,
                  storeId: deal.storeId,
                  productName: deal.title,
                  category: deal.category,
                  dealPrice: deal.dealPrice,
                  originalPrice: deal.originalPrice,
                  dealDescription: deal.dealDescription,
                  badgeLabel: deal.badge,
                  rewardPoints: deal.points,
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
            storeCards.map((store, index) => (
              <HomeStoreCard
                key={`${store.id}-${index}`}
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
            ))
          )}
        </View>
      </Animated.ScrollView>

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
              Choose your area to see nearby stores and personalized deals around you.
            </Text>
            <PrimaryCta
              sx={sx}
              label="Choose location"
              marginTop={0}
              onPress={() => {
                setShowLocationPrompt(false);
                openLocation();
              }}
            />
            <Pressable
              onPress={() => setShowLocationPrompt(false)}
              accessibilityRole="button"
              style={{ alignItems: 'center', marginTop: u(12), paddingVertical: u(8) }}
            >
              <Text style={{ fontFamily: FIGMA_FONT.medium, fontSize: u(14), color: '#8a8a8a' }}>
                Not now
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
