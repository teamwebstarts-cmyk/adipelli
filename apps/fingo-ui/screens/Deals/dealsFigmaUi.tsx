import React, { useEffect, useMemo, useRef } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import {
  DEALS_ICONS,
  DEALS_MAIN_COPY,
  DEALS_MAIN_LAYOUT,
  type DealsTabId,
} from './dealsScreenAssets';

type ScaleProps = { u: (n: number) => number; sx: number };

const BANNER_AUTO_SCROLL_MS = 4500;

export function DealsTabSwitcher({
  u,
  activeTab,
  onTabChange,
  width,
}: {
  u: (n: number) => number;
  activeTab: DealsTabId;
  onTabChange: (tab: DealsTabId) => void;
  width: number;
}) {
  const L = DEALS_MAIN_LAYOUT;
  const StoredIcon = DEALS_ICONS.stored;
  const ForYouIcon = DEALS_ICONS.forYou;

  return (
    <View
      style={[
        styles.tabOuter,
        {
          width: u(width),
          height: u(L.tabSwitcherHeight),
          borderRadius: u(L.tabSwitcherRadius),
          borderColor: L.tabSwitcherBorder,
          marginBottom: u(13.92),
        },
      ]}
    >
      <Pressable
        onPress={() => onTabChange('stored')}
        accessibilityRole="button"
        accessibilityLabel={DEALS_MAIN_COPY.tabStored}
        accessibilityState={{ selected: activeTab === 'stored' }}
        style={[
          styles.tabInner,
          activeTab === 'stored' && [
            styles.tabActive,
            {
              height: u(L.tabActiveHeight),
              borderRadius: u(L.tabSwitcherRadius),
              backgroundColor: L.tabActiveBg,
            },
          ],
        ]}
      >
        <StoredIcon
          width={u(20)}
          height={u(18)}
          color={activeTab === 'stored' ? '#ffffff' : '#070606'}
        />
        <Text
          style={[
            styles.tabLabel,
            {
              fontSize: u(14),
              marginLeft: u(6),
              color: activeTab === 'stored' ? '#ffffff' : '#070606',
              fontFamily: activeTab === 'stored' ? FIGMA_FONT.medium : FIGMA_FONT.regular,
            },
          ]}
        >
          {DEALS_MAIN_COPY.tabStored}
        </Text>
      </Pressable>

      <Pressable
        onPress={() => onTabChange('forYou')}
        accessibilityRole="button"
        accessibilityLabel={DEALS_MAIN_COPY.tabForYou}
        accessibilityState={{ selected: activeTab === 'forYou' }}
        style={[
          styles.tabInner,
          activeTab === 'forYou' && [
            styles.tabActive,
            {
              height: u(L.tabActiveHeight),
              borderRadius: u(L.tabSwitcherRadius),
              backgroundColor: L.tabActiveBg,
            },
          ],
        ]}
      >
        <ForYouIcon
          width={u(16)}
          height={u(19)}
          color={activeTab === 'forYou' ? '#ffffff' : '#070606'}
        />
        <Text
          style={[
            styles.tabLabel,
            {
              fontSize: u(14),
              marginLeft: u(6),
              color: activeTab === 'forYou' ? '#ffffff' : '#070606',
              fontFamily: activeTab === 'forYou' ? FIGMA_FONT.medium : FIGMA_FONT.regular,
            },
          ]}
        >
          {DEALS_MAIN_COPY.tabForYou}
        </Text>
      </Pressable>
    </View>
  );
}

export function DealsBannerCarousel({
  u,
  banners,
  padX,
}: {
  u: (n: number) => number;
  banners: readonly ImageSourcePropType[];
  padX: number;
}) {
  const L = DEALS_MAIN_LAYOUT;
  const scrollRef = useRef<ScrollView>(null);
  const activeIndexRef = useRef(0);
  const slideWidth = u(L.bannerWidth);
  const slideGap = u(L.bannerGap);
  const snapInterval = slideWidth + slideGap;

  useEffect(() => {
    if (banners.length <= 1) return undefined;

    const interval = setInterval(() => {
      const nextIndex = (activeIndexRef.current + 1) % banners.length;
      activeIndexRef.current = nextIndex;
      scrollRef.current?.scrollTo({
        x: nextIndex * snapInterval,
        animated: true,
      });
    }, BANNER_AUTO_SCROLL_MS);

    return () => clearInterval(interval);
  }, [banners.length, snapInterval]);

  const bannerSlides = useMemo(
    () =>
      banners.map((source, index) => (
        <Image
          key={`banner-${index}`}
          source={source}
          style={{
            width: slideWidth,
            height: u(L.bannerHeight),
            borderRadius: u(L.bannerRadius),
            marginRight: index < banners.length - 1 ? slideGap : 0,
          }}
          resizeMode="cover"
          accessibilityLabel={`Promotional banner ${index + 1}`}
        />
      )),
    [banners, slideGap, slideWidth, u, L.bannerHeight, L.bannerRadius],
  );

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={snapInterval}
      contentContainerStyle={{
        paddingHorizontal: u(padX),
        paddingBottom: u(4),
      }}
      style={{ marginBottom: u(L.sectionMarginBottom) }}
    >
      {bannerSlides}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tabOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    padding: 5,
  },
  tabInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  tabActive: {
    shadowColor: '#E9E9E9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 22.5,
    elevation: 6,
  },
  tabLabel: {
    textTransform: 'capitalize',
  },
});
