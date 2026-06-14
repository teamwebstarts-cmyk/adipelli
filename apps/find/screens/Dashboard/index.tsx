import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import {
  LocationPermissionSheet,
} from '@/components/location/LocationPermissionSheet';
import { useLocationPermission } from '@/components/location/useLocationPermission';
import { RecentLocationsRow } from '@/components/location/RecentLocationsRow';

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
  HomeFilterChip,
  HomeSectionHeader,
  HomeStoreCard,
} from './figma/homeFigmaUi';
import { HomeScreenSkeleton } from '@/components/skeleton';
import { useDashboardData } from './useDashboardData';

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
    activeFilter,
    setActiveFilter,
    selectedCategoryId,
    selectCategory,
    storeFilters,
    isStationLoading,
    locationHydrated,
    needsLocation,
    refreshing,
    onRefresh,
    toggleDealFavorite,
    recentLocations,
    loadingRecents,
    pickLocation,
  } = useDashboardData();

  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const bannerScrollRef = React.useRef<ScrollView>(null);

  /**
   * Industry-standard GPS permission funnel.
   * - Returning users (hasRecents) skip the funnel entirely; their last
   *   location is already auto-hydrated by useDashboardData.
   * - New users get a soft-ask sheet after a short delay, escalating to
   *   "rational" copy after a soft-deny, and to a permanent "Open Settings"
   *   card once the OS reports `canAskAgain === false`.
   */
  const perm = useLocationPermission();

  /* First-time users: show the soft-ask after a short beat, so the home
     content is visible first and the prompt feels like a follow-up, not
     a blocker. Returning users are skipped because perm.hasRecents flips
     to true as soon as useDashboardData hydrates a stored location. */
  useEffect(() => {
    if (!locationHydrated) return;
    if (!needsLocation) return;
    if (perm.hasRecents) return;

    const firstShow = setTimeout(() => perm.show(), 8000);
    return () => clearTimeout(firstShow);
  }, [locationHydrated, needsLocation, perm]);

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

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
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
          zIndex: 1,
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
        bannerDotsLayer: {
          // Reserved height for the dot indicator. Dots are absolutely
          // positioned *inside this layer*, never overlapping the banner
          // image or the section below.
          width: contentWidth,
          height: u(20),
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: u(6),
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
    const interval = setInterval(() => {
      setActiveBannerIndex((prevIndex) => {
        const nextIndex = (prevIndex + 1) % banners.length;
        bannerScrollRef.current?.scrollTo({
          x: nextIndex * contentWidth,
          animated: true,
        });
        return nextIndex;
      });
    }, 4500);
    return () => clearInterval(interval);
  }, [banners.length, contentWidth]);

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

  const showInitialSkeleton =
    !locationHydrated ||
    (isStationLoading &&
      topDeals.length === 0 &&
      storeCards.length === 0 &&
      categoryChips.length === 0 &&
      !refreshing);

  if (showInitialSkeleton) {
    return (
      <View style={{ flex: 1 }}>
        <StatusBar barStyle="light-content" />
        <HomeScreenSkeleton />
      </View>
    );
  }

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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fe5200" />}
      >
        <View style={styles.headerBlock}>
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

          <Text style={styles.greeting}>{greetingLine}</Text>
          <Text style={styles.headline}>
            Discover stores <Text style={styles.headlineLight}>around you</Text>
          </Text>

          <View style={styles.searchBlock}>
            <View style={styles.searchBarLayer}>
              <FyngoSearchBar u={u} marginBottom={16} onPress={openSearch} />
            </View>
          </View>

          <RecentLocationsRow
            recents={recentLocations}
            currentLocation={
              coordinates
                ? {
                    id: 'current',
                    type: 'Other' as const,
                    label: locationName,
                    address: locationName,
                    lat: coordinates.lat,
                    lng: coordinates.lng,
                  }
                : null
            }
            loading={loadingRecents}
            onPick={pickLocation}
            onSeeAll={openLocation}
          />

          <View pointerEvents="none" style={styles.headerFox}>
            <Image
              source={HOME_ASSETS.headerFoxMascot}
              style={{ width: '100%', height: '100%' }}
              resizeMode="contain"
              accessibilityLabel="Fyngo fox mascot"
            />
          </View>
        </View>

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
                <Pressable
                  key={banner.id}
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
                    source={banner.source}
                    style={{ width: contentWidth, height: '100%' }}
                    resizeMode="cover"
                  />
                </Pressable>
              ))}
            </ScrollView>
          </View>
          <View style={styles.bannerDotsLayer}>
            <HomeBannerDots sx={sx} activeIndex={activeBannerIndex} count={banners.length} />
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <HomeSectionHeader sx={sx} title="Shop by " titleBold="Categories" actionLabel="View All" />
        </View>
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
                  productId: deal.id,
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
        ) : null}

        <View style={styles.sectionBlock}>
          <HomeSectionHeader
            sx={sx}
            title="Nearby "
            titleBold="stores"
            actionLabel="View on Map"
            onActionPress={openMap}
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.horizontalList, { paddingRight: padX, marginBottom: u(16) }]}
        >
          {storeFilters.map((filter) => (
            <HomeFilterChip
              key={filter.key}
              sx={sx}
              label={filter.label}
              selected={activeFilter === filter.key}
              onPress={() => setActiveFilter(filter.key)}
            />
          ))}
        </ScrollView>

        <View style={styles.sectionBlock}>
          {isStationLoading && storeCards.length === 0 ? (
            <View style={styles.emptyStores}>
              <ActivityIndicator size="small" color="#fe5200" />
            </View>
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
      </ScrollView>

      <LocationPermissionSheet
        visible={perm.visible}
        variant={perm.variant}
        onContinue={perm.request}
        onNotNow={perm.hide}
        onOpenSettings={perm.openSettings}
        onChangeManually={() => {
          perm.hide();
          openLocation();
        }}
        busy={perm.busy}
      />
    </View>
  );
}
