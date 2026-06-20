/**
 * Fyngo-styled Deals UI primitives (Find app).
 * Ported from `apps/fingo-ui/screens/Deals/dealsFigmaUi.tsx`.
 *
 * Visual source of truth: Figma node 527:1774 — orange #fe5200.
 * Data source: existing `IDealCard` rows from /deals-hub/* endpoints.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Image,
  type ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';

import { DEALS_ICONS, DEALS_LAYOUT } from './dealsScreenFyngoAssets';

const BANNER_AUTO_SCROLL_MS = 4500;

type DealsTabId = 'store' | 'forYou';

/** Orange, Fyngo-styled segmented switcher (Store Deals | For You). */
export function DealsTabSwitcher({
  u,
  activeTab,
  onTabChange,
  width,
}: {
  u: (n: number) => number;
  sx: number;
  activeTab: DealsTabId;
  onTabChange: (tab: DealsTabId) => void;
  width: number;
}) {
  const L = DEALS_LAYOUT;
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
        onPress={() => onTabChange('store')}
        accessibilityRole="button"
        accessibilityLabel={L.tabStored}
        accessibilityState={{ selected: activeTab === 'store' }}
        style={[
          styles.tabInner,
          activeTab === 'store' && [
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
          color={activeTab === 'store' ? '#ffffff' : '#070606'}
        />
        <Text
          style={[
            styles.tabLabel,
            {
              fontSize: u(14),
              marginLeft: u(6),
              color: activeTab === 'store' ? '#ffffff' : '#070606',
              fontFamily: activeTab === 'store' ? FIGMA_FONT.medium : FIGMA_FONT.regular,
            },
          ]}
        >
          {L.tabStored}
        </Text>
      </Pressable>

      <Pressable
        onPress={() => onTabChange('forYou')}
        accessibilityRole="button"
        accessibilityLabel={L.tabForYou}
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
          {L.tabForYou}
        </Text>
      </Pressable>
    </View>
  );
}

/** Auto-scrolling horizontal banner carousel (315×160, gap 12.52, 4.5s loop). */
export function DealsBannerCarousel({
  u,
  banners,
  padX,
}: {
  u: (n: number) => number;
  sx: number;
  banners: readonly ImageSourcePropType[];
  padX: number;
}) {
  const L = DEALS_LAYOUT;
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
    [banners, slideGap, slideWidth, u, L.bannerHeight, L.bannerRadius]
  );

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={snapInterval}
      // Pin the rail to the design height so the slot never collapses when
      // banners are still loading or empty. Without this, an empty array
      // would render zero-height blank space at this position.
      style={{
        height: u(L.bannerHeight) + u(L.sectionMarginBottom) + u(4),
        marginBottom: u(L.sectionMarginBottom),
      }}
      contentContainerStyle={{
        paddingHorizontal: u(padX),
        paddingBottom: u(4),
      }}
    >
      {bannerSlides}
    </ScrollView>
  );
}

/** Section header — matches Fyngo `HomeSectionHeader` exactly. */
export function DealsSectionHeader({
  u,
  sx,
  title,
  titleBold,
  actionLabel,
  onActionPress,
}: {
  u: (n: number) => number;
  sx: number;
  title: string;
  titleBold?: string;
  actionLabel?: string;
  onActionPress?: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: u(12),
        marginTop: u(6),
      }}
    >
      <Text
        style={{
          fontFamily: FIGMA_FONT.regular,
          fontSize: sx * 20,
          lineHeight: sx * 35,
          color: '#070606',
          textTransform: 'capitalize',
        }}
        accessibilityRole="header"
      >
        {title}
        {titleBold ? (
          <Text style={{ fontFamily: FIGMA_FONT.semibold }}>{titleBold}</Text>
        ) : null}
      </Text>

      {actionLabel ? (
        <Pressable
          onPress={onActionPress}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={8}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: sx * 14,
              lineHeight: sx * 33,
              color: '#fe5200',
              textTransform: 'capitalize',
            }}
          >
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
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
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 6,
  },
  tabLabel: {
    textTransform: 'capitalize',
  },
});
