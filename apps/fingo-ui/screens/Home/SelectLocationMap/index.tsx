import React, { useCallback, useMemo } from 'react';
import {
  FlatList,
  Image,
  ImageBackground,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@/navigation/types';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { ViewOnMapLocationPill, ViewOnMapStoreCard } from '../viewOnMapFigmaUi';
import {
  VIEW_ON_MAP_ICONS,
  VIEW_ON_MAP_LAYOUT,
  VIEW_ON_MAP_STORES,
  VIEW_ON_MAP_ASSETS,
} from '../viewOnMapScreenAssets';

type NavProp = NativeStackNavigationProp<HomeStackParamList, 'SelectLocationMap'>;

export default function SelectLocationMapScreen() {
  const navigation = useNavigation<NavProp>();
  const { u, screenWidth, screenHeight } = useFigmaScale();
  const insets = useSafeAreaInsets();

  const ActionButtons = VIEW_ON_MAP_ICONS.actionButtons;
  const CenterGlow = VIEW_ON_MAP_ICONS.centerGlow;
  const PinsOverlay = VIEW_ON_MAP_ICONS.pinsOverlay;

  const topControlsTop = insets.top + u(VIEW_ON_MAP_LAYOUT.locationPillTop - 47);

  const carouselBottom = useMemo(() => {
    const figmaBottom = VIEW_ON_MAP_LAYOUT.frameHeight - VIEW_ON_MAP_LAYOUT.carouselTop - VIEW_ON_MAP_LAYOUT.carouselHeight;
    return Math.max(insets.bottom + u(figmaBottom), u(16));
  }, [insets.bottom, u]);

  const renderStore = useCallback(
    ({ item }: { item: (typeof VIEW_ON_MAP_STORES)[number] }) => (
      <ViewOnMapStoreCard
        u={u}
        name={item.name}
        image={item.image}
        rating={item.rating}
        distance={item.distance}
        status={item.status}
        promo={item.promo}
        price={item.price}
        onPress={() => navigation.navigate('ShopDetail', { storeId: item.id })}
      />
    ),
    [navigation, u],
  );

  const keyExtractor = useCallback((item: (typeof VIEW_ON_MAP_STORES)[number]) => item.id, []);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ImageBackground
        source={VIEW_ON_MAP_ASSETS.mapBackground}
        style={[styles.mapBg, { width: screenWidth, height: screenHeight }]}
        resizeMode="cover"
        accessibilityLabel="Map"
      >
        <Image
          source={VIEW_ON_MAP_ASSETS.searchRadius}
          style={{
            position: 'absolute',
            left: u(VIEW_ON_MAP_LAYOUT.radiusCircleLeft),
            top: u(VIEW_ON_MAP_LAYOUT.radiusCircleTop),
            width: u(VIEW_ON_MAP_LAYOUT.radiusCircleSize),
            height: u(VIEW_ON_MAP_LAYOUT.radiusCircleSize),
          }}
          resizeMode="contain"
          accessibilityLabel="Search radius"
        />

        <View
          style={{
            position: 'absolute',
            left: (screenWidth - u(VIEW_ON_MAP_LAYOUT.centerGlowSize)) / 2 - u(37),
            top: u(VIEW_ON_MAP_LAYOUT.centerGlowTop),
          }}
          pointerEvents="none"
        >
          <CenterGlow width={u(VIEW_ON_MAP_LAYOUT.centerGlowSize)} height={u(VIEW_ON_MAP_LAYOUT.centerGlowSize)} />
        </View>

        <View
          style={{
            position: 'absolute',
            left: u(VIEW_ON_MAP_LAYOUT.pinsOverlayLeft),
            top: u(VIEW_ON_MAP_LAYOUT.pinsOverlayTop),
          }}
          pointerEvents="none"
        >
          <PinsOverlay
            width={u(VIEW_ON_MAP_LAYOUT.pinsOverlayWidth)}
            height={u(VIEW_ON_MAP_LAYOUT.pinsOverlayHeight)}
          />
        </View>

        <View style={[styles.topRow, { top: topControlsTop }]}>
          <View style={{ position: 'absolute', left: u(VIEW_ON_MAP_LAYOUT.locationPillLeft), top: 0 }}>
            <ViewOnMapLocationPill
              u={u}
              onPress={() => navigation.navigate('SelectLocation')}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Current location and filters"
            style={[
              styles.actionButtonsHit,
              { left: u(VIEW_ON_MAP_LAYOUT.actionButtonsLeft) },
            ]}
          >
            <ActionButtons
              width={u(VIEW_ON_MAP_LAYOUT.actionButtonsWidth)}
              height={u(VIEW_ON_MAP_LAYOUT.actionButtonsHeight)}
            />
          </Pressable>
        </View>

        <View style={[styles.carouselWrap, { bottom: carouselBottom }]}>
          <FlatList
            data={VIEW_ON_MAP_STORES}
            renderItem={renderStore}
            keyExtractor={keyExtractor}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingLeft: u(VIEW_ON_MAP_LAYOUT.cardPaddingLeft),
              paddingRight: u(VIEW_ON_MAP_LAYOUT.cardPaddingLeft),
            }}
            ItemSeparatorComponent={() => <View style={{ width: u(VIEW_ON_MAP_LAYOUT.cardGap) }} />}
            snapToInterval={u(VIEW_ON_MAP_LAYOUT.cardWidth + VIEW_ON_MAP_LAYOUT.cardGap)}
            decelerationRate="fast"
          />
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  mapBg: {
    flex: 1,
  },
  topRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 50,
  },
  actionButtonsHit: {
    position: 'absolute',
    top: 0,
  },
  carouselWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
