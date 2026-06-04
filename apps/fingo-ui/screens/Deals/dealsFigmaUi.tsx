import React, { useEffect, useMemo, useRef } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { EMPTY_STATE_ICONS } from '@/components/common/emptyStateAssets';
import { FIGMA_FONT } from '@/theme/fonts';
import { HOME_CARD_SHADOW } from '../Home/homeFigmaUi';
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

export function DealsSearchBar({
  u,
  value,
  onChangeText,
  width,
  marginBottom = 16,
}: {
  u: (n: number) => number;
  value: string;
  onChangeText: (text: string) => void;
  width: number;
  marginBottom?: number;
}) {
  const L = DEALS_MAIN_LAYOUT;
  const SearchIcon = EMPTY_STATE_ICONS.search;

  return (
    <View
      style={[
        styles.searchBar,
        HOME_CARD_SHADOW,
        {
          width: u(width),
          height: u(L.searchHeight),
          borderRadius: u(L.searchRadius),
          borderColor: L.searchBorder,
          marginBottom: u(marginBottom),
        },
      ]}
    >
      <View style={[styles.searchIconSlot, { left: u(21.5) }]}>
        <SearchIcon width={u(20)} height={u(20)} />
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={DEALS_MAIN_COPY.searchPlaceholder}
        placeholderTextColor="#c7c7c7"
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        style={[
          styles.searchInput,
          {
            left: u(59.7),
            right: u(16),
            fontSize: u(16),
            lineHeight: u(20),
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      />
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
  searchBar: {
    borderWidth: 1,
    backgroundColor: '#fefefe',
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchIconSlot: {
    position: 'absolute',
    justifyContent: 'center',
    height: '100%',
  },
  searchInput: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    fontFamily: FIGMA_FONT.regular,
    color: '#191818',
    paddingVertical: 0,
    textTransform: 'lowercase',
  },
});
