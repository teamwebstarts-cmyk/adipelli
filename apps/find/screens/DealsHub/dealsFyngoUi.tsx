/**
 * Fyngo-styled Deals UI primitives (Find app).
 * Ported from `apps/fingo-ui/screens/Deals/dealsFigmaUi.tsx`.
 *
 * Visual source of truth: Figma node 527:1774 — orange #fe5200.
 * Data source: existing `IDealCard` rows from /deals-hub/* endpoints.
 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Image,
  type ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';

import { DEALS_ICONS, DEALS_LAYOUT } from './dealsScreenFyngoAssets';

const BANNER_AUTO_SCROLL_MS = 4500;

/** Build loop slides + per-slide snap offsets (no gap before trailing clone). */
export function buildLoopSnapSlides<T>(
  items: readonly T[],
  slideWidth: number,
  slideGap: number,
): { slides: T[]; snapOffsets: number[]; realCount: number } {
  if (items.length <= 1) {
    const step = slideWidth + slideGap;
    return {
      slides: [...items],
      snapOffsets: items.map((_, i) => i * step),
      realCount: items.length,
    };
  }
  const slides = [...items, items[0]];
  const realCount = items.length;
  const snapOffsets: number[] = [];
  let x = 0;
  for (let i = 0; i < slides.length; i++) {
    snapOffsets.push(x);
    if (i < slides.length - 1) {
      // ponytail: zero gap between last real slide and its clone so the
      // loop transition doesn't flash empty space between last ↔ first.
      x += slideWidth + (i === realCount - 1 ? 0 : slideGap);
    }
  }
  return { slides, snapOffsets, realCount };
}

function nearestSnapIndex(x: number, snapOffsets: number[]): number {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < snapOffsets.length; i++) {
    const dist = Math.abs(x - snapOffsets[i]!);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return best;
}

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

  const { slides, snapOffsets } = useMemo(() => {
    if (banners.length === 0) {
      return { slides: [], snapOffsets: [] };
    }
    if (banners.length === 1) {
      return {
        slides: [...banners],
        snapOffsets: [0],
      };
    }
    return {
      slides: [...banners, banners[0]!],
      snapOffsets: [...banners, banners[0]!].map((_, i) => i * (slideWidth + slideGap)),
    };
  }, [banners, slideWidth, slideGap]);

  const handleLoopScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = event.nativeEvent?.contentOffset?.x;
      if (x == null || !Number.isFinite(x)) return;
      let idx = nearestSnapIndex(x, snapOffsets);
      if (banners.length > 1 && idx >= banners.length) {
        // We reached the clone, jump back to the first banner
        scrollRef.current?.scrollTo({ x: 0, animated: false });
        idx = 0;
      }
      activeIndexRef.current = idx;
    },
    [banners.length, snapOffsets],
  );

  useEffect(() => {
    if (banners.length <= 1) return undefined;

    const interval = setInterval(() => {
      let nextIndex = activeIndexRef.current + 1;
      if (nextIndex > banners.length) {
        nextIndex = 1;
      }
      activeIndexRef.current = nextIndex;
      const targetX = snapOffsets[nextIndex] ?? 0;
      scrollRef.current?.scrollTo({ x: targetX, animated: true });
    }, BANNER_AUTO_SCROLL_MS);

    return () => clearInterval(interval);
  }, [banners.length, snapOffsets]);

  const bannerSlides = useMemo(
    () =>
      slides.map((source, index) => {
        const isLast = index === slides.length - 1;
        return (
          <Image
            key={`banner-${index}`}
            source={source}
            style={{
              width: slideWidth,
              height: u(L.bannerHeight),
              borderRadius: u(L.bannerRadius),
              marginRight: isLast ? 0 : slideGap,
            }}
            resizeMode="cover"
            accessibilityLabel={`Promotional banner ${index + 1}`}
          />
        );
      }),
    [slides, slideWidth, u, L.bannerHeight, L.bannerRadius, slideGap]
  );

  if (banners.length === 0) return null;

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToOffsets={snapOffsets}
      snapToAlignment="start"
      disableIntervalMomentum
      bounces={false}
      overScrollMode="never"
      onMomentumScrollEnd={handleLoopScrollEnd}
      onScrollEndDrag={handleLoopScrollEnd}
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
        marginBottom: u(DEALS_LAYOUT.sectionHeaderMarginBottom),
        marginTop: u(DEALS_LAYOUT.sectionHeaderMarginTop),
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
