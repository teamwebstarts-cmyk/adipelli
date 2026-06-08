import React, { useCallback, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@/navigation/types';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import {
  HOME_ASSETS,
  HOME_CATEGORIES,
  HOME_DEALS,
  HOME_ICONS,
  HOME_LAYOUT,
  HOME_STORES,
  HOME_STORE_FILTERS,
} from '../homeScreenAssets';
import { ProductCardCarousel } from '@/components/product';
import { FyngoSearchBar } from '@/components/search';
import {
  HomeBannerDots,
  HomeCategoryChip,
  HomeCoinBadge,
  HomeFilterChip,
  HomeSectionHeader,
  HomeStoreCard,
} from '../homeFigmaUi';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'Home'>;

export default function HomeScreen() {
  const { sx, u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();
  const [activeFilter, setActiveFilter] = useState<string>('Convenience Store');

  const padX = u(HOME_LAYOUT.contentPadX);
  const contentWidth = u(HOME_LAYOUT.contentWidth);
  const headerBgHeight = u(HOME_LAYOUT.headerBgHeight) + insets.top;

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
          paddingTop: insets.top + u(28),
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
          maxWidth: u(260),
        },
        locationText: {
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(14),
          lineHeight: u(20),
          color: '#ffffff',
          textTransform: 'capitalize',
          flexShrink: 1,
          marginLeft: u(6),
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
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(30),
          lineHeight: u(35),
          color: '#ffffff',
          textTransform: 'capitalize',
          marginBottom: u(16),
          maxWidth: u(283),
        },
        headlineLight: {
          fontFamily: FIGMA_FONT.semibold,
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
          zIndex: 0,
        },
        bannerContainer: {
          width: contentWidth,
          height: u(HOME_LAYOUT.bannerHeight),
          borderRadius: u(HOME_LAYOUT.bannerRadius),
          overflow: 'hidden',
          alignSelf: 'center',
          position: 'relative',
          marginBottom: u(24),
        },
        banner: {
          width: '100%',
          height: '100%',
        },
        sectionBlock: {
          paddingHorizontal: padX,
        },
        horizontalList: {
          paddingLeft: padX,
        },
        whiteCurve: {
          position: 'absolute',
          bottom: 0,
          alignSelf: 'center',
          width: u(141),
          height: u(14.96),
          backgroundColor: '#ffffff',
          borderTopLeftRadius: u(15),
          borderTopRightRadius: u(15),
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1,
        },
      }),
    [contentWidth, headerBgHeight, insets.top, padX, screenWidth, sx, u],
  );

  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const scrollViewRef = React.useRef<ScrollView>(null);

  const banners = useMemo(() => [
    HOME_ASSETS.flashSaleBanner,
    HOME_ASSETS.flashSaleBanner,
    HOME_ASSETS.flashSaleBanner,
  ], []);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setActiveBannerIndex((prevIndex) => {
        const nextIndex = (prevIndex + 1) % banners.length;
        scrollViewRef.current?.scrollTo({
          x: nextIndex * contentWidth,
          animated: true,
        });
        return nextIndex;
      });
    }, 4500);

    return () => clearInterval(interval);
  }, [banners.length, contentWidth]);

  const handleScroll = useCallback((event: any) => {
    const slideSize = event.nativeEvent.layoutMeasurement.width;
    const offset = event.nativeEvent.contentOffset.x;
    const activeIndex = Math.round(offset / slideSize);
    setActiveBannerIndex(activeIndex);
  }, []);

  const openSearch = useCallback(() => {
    navigation.navigate('Search');
  }, [navigation]);

  const openNotifications = useCallback(() => {
    navigation.navigate('Notifications');
  }, [navigation]);

  const LocationPin = HOME_ICONS.locationPin;
  const LocationChevron = HOME_ICONS.locationChevron;
  const NotificationIcon = HOME_ICONS.notification;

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
      >
        <View style={styles.headerBlock}>
          <View style={styles.topRow}>
            <View style={{ flex: 1, paddingRight: u(8) }}>
              <Text style={styles.homeLabel}>HOME</Text>
              <Pressable
                style={styles.locationRow}
                accessibilityRole="button"
                accessibilityLabel="Change location"
                onPress={() => navigation.navigate('SelectLocation')}
              >
                <LocationPin width={u(18)} height={u(15)} />
                <Text style={styles.locationText} numberOfLines={1} ellipsizeMode="clip">
                  14 Victoria Rd, Nottingham, UK
                </Text>
                <LocationChevron width={u(13)} height={u(8)} />
              </Pressable>
            </View>
            <View style={styles.headerActions}>
              <HomeCoinBadge sx={sx} amount="2000" />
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
              </Pressable>
            </View>
          </View>

          <Text style={styles.greeting}>Good Morning Anurag! 👋</Text>
          <Text style={styles.headline}>
            Discover stores <Text style={styles.headlineLight}>around you</Text>
          </Text>

          <View style={styles.searchBlock}>
            <View
              pointerEvents="none"
              style={[
                styles.headerFox,
                {
                  left: u(HOME_LAYOUT.headerFoxLeft),
                  bottom: u(HOME_LAYOUT.searchHeight - HOME_LAYOUT.headerFoxSearchOverlap),
                  width: u(HOME_LAYOUT.headerFoxWidth),
                  height: u(HOME_LAYOUT.headerFoxHeight),
                },
              ]}
            >
              <Image
                source={HOME_ASSETS.headerFoxMascot}
                style={{ width: '100%', height: '100%' }}
                resizeMode="contain"
                accessibilityLabel="Fyngo fox mascot"
              />
            </View>
            <View style={styles.searchBarLayer}>
              <FyngoSearchBar u={u} marginBottom={16} onPress={openSearch} />
            </View>
          </View>
        </View>

        <View style={styles.bannerContainer}>
          <ScrollView
            ref={scrollViewRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScroll}
            style={{ width: '100%', height: '100%' }}
          >
            {banners.map((banner, index) => (
              <Image
                key={index}
                source={banner}
                style={{ width: contentWidth, height: '100%' }}
                resizeMode="cover"
                accessibilityLabel={`Flash sale banner ${index + 1}`}
              />
            ))}
          </ScrollView>
          <View style={styles.whiteCurve}>
            <HomeBannerDots sx={sx} activeIndex={activeBannerIndex} count={banners.length} />
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <HomeSectionHeader
            sx={sx}
            title="Shop by "
            titleBold="Categories"
            actionLabel="View All"
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.horizontalList, { paddingRight: padX, marginBottom: u(24) }]}
        >
          {HOME_CATEGORIES.map((category) => (
            <HomeCategoryChip
              key={category.id}
              sx={sx}
              label={category.label}
              image={category.image}
              borderColor={category.borderColor}
              gradient={category.gradient}
            />
          ))}
        </ScrollView>

        <View style={styles.sectionBlock}>
          <HomeSectionHeader
            sx={sx}
            title="Top "
            titleBold="Deals"
            actionLabel="View All"
            onActionPress={() => navigation.navigate('TopDealsList')}
          />
        </View>
        <ProductCardCarousel
          sx={sx}
          u={u}
          items={HOME_DEALS}
          paddingLeft={HOME_LAYOUT.contentPadX}
          paddingRight={HOME_LAYOUT.contentPadX}
          marginBottom={24}
          onItemPress={(deal) =>
            navigation.navigate('TopDealsDetail', { dealId: deal.id })
          }
        />

        <View style={styles.sectionBlock}>
          <HomeSectionHeader
            sx={sx}
            title="Nearby "
            titleBold="stores"
            actionLabel="View on Map"
            onActionPress={() => navigation.navigate('SelectLocationMap')}
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.horizontalList, { paddingRight: padX, marginBottom: u(16) }]}
        >
          {HOME_STORE_FILTERS.map((filter) => (
            <HomeFilterChip
              key={filter}
              sx={sx}
              label={filter}
              selected={activeFilter === filter}
              onPress={() => setActiveFilter(filter)}
            />
          ))}
        </ScrollView>

        <View style={styles.sectionBlock}>
          {HOME_STORES.map((store) => (
            <HomeStoreCard
              key={store.id}
              sx={sx}
              onPress={() => navigation.navigate('ShopDetail', { storeId: store.id })}
              {...store}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
