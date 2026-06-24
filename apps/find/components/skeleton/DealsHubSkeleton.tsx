/**
 * DealsHub skeleton loaders (Find app).
 *
 * Provides four pixel-perfect loading variants that mirror the shape of the
 * real screens in `apps/find/screens/DealsHub/` so the swap from skeleton →
 * content is visually continuous (no layout shift, no flicker):
 *
 *   1. `StoreDealsTabSkeleton`        — banner rail + category pills +
 *                                       deal-section carousels.
 *   2. `ForYouTabSkeleton`            — empty-state-style personalized list
 *                                       (mirrors `DealsForYouTabContent`).
 *   3. `SmartBasketHandPickedSkeleton`— Smart Basket Screen A (Hand-picked
 *                                       Exclusive Daily).
 *   4. `SmartBasketCartSkeleton`      — Smart Basket Screen B (Best Price /
 *                                       Cart with line-items + totals).
 *
 * Implementation notes:
 *   - Reuses `FyngoShimmerBone` (animated gradient sweep).
 *   - Brand-neutral greys (`#E2E8F0` / `#F1F5F9`) — orange accents come from
 *     the real content, not the skeleton.
 *   - Same `paddingHorizontal` / `paddingTop` as the live screen so the
 *     transition is seamless.
 *   - All dimensions come from `DEALS_LAYOUT` (Deals screen) or
 *     `SMART_BASKET_LAYOUT` (Smart Basket screen) so future Figma tweaks
 *     propagate without edits to this file.
 */

import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import { FyngoShimmerBone } from './FyngoShimmer';
import { DEALS_LAYOUT } from '../../screens/DealsHub/dealsScreenFyngoAssets';
import {
  SMART_BASKET_LAYOUT,
} from '../../screens/DealsHub/SmartBasket/smartBasketAssets';

const BONE_BASE = '#E2E8F0';
const BONE_SOFT = '#F1F5F9';
const CARD_BORDER = '#ffecdf';

type ScaleFn = (n: number) => number;

function StatusBarPlaceholder() {
  return null;
}

export function BannerRailSkeleton({ u, padX }: { u: ScaleFn; padX: number }) {
  const L = DEALS_LAYOUT;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{
        height: u(L.bannerHeight) + u(L.sectionMarginBottom) + u(4),
        marginBottom: u(L.sectionMarginBottom),
      }}
      contentContainerStyle={{
        paddingHorizontal: u(padX),
        paddingBottom: u(4),
      }}
    >
      {[0, 1, 2].map((i) => (
        <FyngoShimmerBone
          key={`banner-${i}`}
          width={u(L.bannerWidth)}
          height={u(L.bannerHeight)}
          borderRadius={u(L.bannerRadius)}
          style={{
            marginRight: i === 2 ? 0 : u(L.bannerGap),
          }}
        />
      ))}
    </ScrollView>
  );
}

function CategoryPillsSkeleton({ u, padX }: { u: ScaleFn; padX: number }) {
  return (
    <View
      style={{
        paddingHorizontal: u(padX),
        marginBottom: u(12),
        flexDirection: 'row',
        gap: u(8),
      }}
    >
      {[70, 90, 80, 100].map((w, i) => (
        <FyngoShimmerBone
          key={`cat-${i}`}
          width={u(w)}
          height={u(32)}
          borderRadius={999}
        />
      ))}
    </View>
  );
}

function DealCarouselSkeleton({ u, padX }: { u: ScaleFn; padX: number }) {
  const L = DEALS_LAYOUT;
  return (
    <View style={{ marginBottom: u(L.sectionGap) }}>
      <View
        style={{
          paddingHorizontal: u(padX),
          marginBottom: u(6),
        }}
      >
        <FyngoShimmerBone width="40%" height={u(20)} borderRadius={u(6)} />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: u(padX),
          gap: u(12),
        }}
      >
        {[0, 1, 2].map((i) => (
          <FyngoShimmerBone
            key={`deal-${i}`}
            width={u(180)}
            height={u(L.dealsRowHeight)}
            borderRadius={u(15)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

/**
 * Skeleton for the Store Deals tab — banner rail + category pills + 3
 * deal-section carousels. Matches `StoreDealsTab.tsx` exactly.
 */
export function StoreDealsTabSkeleton() {
  const { u } = useFigmaScale(DEALS_LAYOUT.frameWidth);
  const padX = DEALS_LAYOUT.contentPadX;
  return (
    <View style={styles.root}>
      <StatusBarPlaceholder />
      <CategoryPillsSkeleton u={u} padX={padX} />
      <DealCarouselSkeleton u={u} padX={padX} />
      <BannerRailSkeleton u={u} padX={padX} />
      <DealCarouselSkeleton u={u} padX={padX} />
      <DealCarouselSkeleton u={u} padX={padX} />
    </View>
  );
}

/**
 * Skeleton for the For You tab — same shape as the Store Deals tab but
 * without the banner rail mid-list (matches `ForYouTab.tsx`).
 */
export function ForYouTabSkeleton() {
  const { u } = useFigmaScale(DEALS_LAYOUT.frameWidth);
  const padX = DEALS_LAYOUT.contentPadX;
  return (
    <View style={styles.root}>
      <StatusBarPlaceholder />
      <DealCarouselSkeleton u={u} padX={padX} />
      <BannerRailSkeleton u={u} padX={padX} />
      <DealCarouselSkeleton u={u} padX={padX} />
      <DealCarouselSkeleton u={u} padX={padX} />
    </View>
  );
}

function SmartBasketHeaderSkeleton({ u, padX }: { u: ScaleFn; padX: number }) {
  const L = SMART_BASKET_LAYOUT;
  return (
    <View style={{ paddingHorizontal: u(padX) }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: u(20),
        }}
      >
        <FyngoShimmerBone
          width={u(L.backButtonSize)}
          height={u(L.backButtonSize)}
          borderRadius={u(L.backButtonRadius)}
        />
        <View style={{ flexDirection: 'row', gap: u(10) }}>
          <FyngoShimmerBone
            width={u(L.coinBadgeWidth)}
            height={u(L.coinBadgeHeight)}
            borderRadius={u(L.headerActionRadius)}
          />
          <FyngoShimmerBone
            width={u(L.headerActionSize)}
            height={u(L.headerActionSize)}
            borderRadius={u(L.headerActionRadius)}
          />
        </View>
      </View>

      <FyngoShimmerBone
        width="50%"
        height={u(L.titleSize)}
        borderRadius={u(6)}
        style={{ marginBottom: u(4) }}
      />
      <FyngoShimmerBone
        width="75%"
        height={u(L.subtitleSize - 4)}
        borderRadius={u(4)}
        style={{ marginBottom: u(16) }}
      />

      <FyngoShimmerBone
        width="100%"
        height={u(L.searchHeight)}
        borderRadius={u(L.searchRadius)}
      />
    </View>
  );
}

function CategoryRowSkeleton({ u }: { u: ScaleFn }) {
  const L = SMART_BASKET_LAYOUT;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: u(L.categoryChipGap), paddingHorizontal: 0 }}
    >
      {[80, 110, 70, 90].map((w, i) => (
        <FyngoShimmerBone
          key={`cat-chip-${i}`}
          width={u(w)}
          height={u(L.categoryChipHeight)}
          borderRadius={u(L.categoryChipRadius)}
        />
      ))}
    </ScrollView>
  );
}

function SubCategoryRowSkeleton({ u }: { u: ScaleFn }) {
  const L = SMART_BASKET_LAYOUT;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: u(L.subCategoryPillGap) }}
    >
      {[0, 1, 2, 3].map((i) => (
        <FyngoShimmerBone
          key={`subcat-${i}`}
          width={u(L.subCategoryPillWidth)}
          height={u(L.subCategoryPillHeight)}
          borderRadius={u(L.subCategoryPillRadius)}
        />
      ))}
    </ScrollView>
  );
}

function SmartBasketCardSkeleton({ u }: { u: ScaleFn }) {
  const L = SMART_BASKET_LAYOUT;
  const cardHeight = L.skeleton?.cardCollapsedHeight ?? L.cardCollapsedHeight;
  return (
    <View
      style={{
        width: u(L.cardWidth),
        minHeight: u(cardHeight),
        borderRadius: u(L.cardRadius),
        borderWidth: 1,
        borderColor: L.cardBorder,
        backgroundColor: '#fefefe',
        padding: u(L.cardImageLeft),
        marginBottom: u(L.cardGap),
      }}
    >
      <View style={{ flexDirection: 'row' }}>
        <FyngoShimmerBone
          width={u(L.cardImageWidth)}
          height={u(L.cardImageHeight)}
          borderRadius={u(L.cardImageRadius)}
        />
        <View style={{ flex: 1, marginLeft: u(L.cardContentGap) }}>
          <FyngoShimmerBone
            width="55%"
            height={u(L.storeNameSize)}
            borderRadius={u(4)}
          />
          <FyngoShimmerBone
            width="80%"
            height={u(L.titleTextSize)}
            borderRadius={u(4)}
            style={{ marginTop: u(8) }}
          />
          <FyngoShimmerBone
            width="50%"
            height={u(L.descTextSize)}
            borderRadius={u(4)}
            style={{ marginTop: u(8) }}
          />
        </View>
      </View>
      <View
        style={{
          height: StyleSheet.hairlineWidth,
          backgroundColor: L.dividerColor,
          marginTop: u(14),
        }}
      />
      <View style={{ paddingTop: u(12) }}>
        <FyngoShimmerBone
          width={u(80)}
          height={u(L.lowestLabelSize)}
          borderRadius={u(4)}
          style={{ marginBottom: u(10) }}
        />
        <FyngoShimmerBone
          width="40%"
          height={u(L.priceSize)}
          borderRadius={u(4)}
        />
      </View>
    </View>
  );
}

/**
 * Skeleton for the Smart Basket "Hand-picked" screen
 * (Fyngo `SmartDeals` — Figma 534:2363). Mirrors: header + search + category
 * chips + product list. Used while search/typeahead loads.
 */
export function SmartBasketHandPickedSkeleton() {
  const { u } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const L = SMART_BASKET_LAYOUT;
  const padX = L.contentPadX;

  return (
    <View style={styles.root}>
      <StatusBarPlaceholder />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + u(16),
          paddingBottom: insets.bottom + u(24),
        }}
        showsVerticalScrollIndicator={false}
      >
        <SmartBasketHeaderSkeleton u={u} padX={padX} />
        <View style={{ paddingHorizontal: u(padX), marginTop: u(L.exclusiveCategoryMarginTop) }}>
          <CategoryRowSkeleton u={u} />
        </View>
        <View style={{ paddingHorizontal: u(padX), marginTop: u(L.listMarginTop) }}>
          <SmartBasketCardSkeleton u={u} />
          <SmartBasketCardSkeleton u={u} />
          <SmartBasketCardSkeleton u={u} />
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * Skeleton for the Smart Basket "Best Price / Cart" screen
 * (Fyngo `SmartBasketBestPrice` — Figma 850:3037). Mirrors: header + search
 * + sub-category + category rows + product cards (line-items + totals).
 */
export function SmartBasketCartSkeleton() {
  const { u } = useFigmaScale(SMART_BASKET_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const L = SMART_BASKET_LAYOUT;
  const padX = L.contentPadX;
  const skel = L.skeleton;

  return (
    <View style={styles.root}>
      <StatusBarPlaceholder />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + u(16),
          paddingBottom: insets.bottom + u(120),
        }}
        showsVerticalScrollIndicator={false}
      >
        <SmartBasketHeaderSkeleton u={u} padX={padX} />
        <View
          style={{
            paddingHorizontal: u(padX),
            marginTop: u(L.subCategoryMarginTop),
          }}
        >
          <SubCategoryRowSkeleton u={u} />
        </View>
        <View
          style={{
            paddingHorizontal: u(padX),
            marginTop: u(L.categoryMarginTop),
          }}
        >
          <CategoryRowSkeleton u={u} />
        </View>
        <View style={{ paddingHorizontal: u(padX), marginTop: u(L.listMarginTop) }}>
          <SmartBasketCardSkeleton u={u} />
          <SmartBasketCardSkeleton u={u} />
        </View>
        <View
          style={{
            paddingHorizontal: u(padX),
            marginTop: u(16),
          }}
        >
          <View
            style={{
              width: u(L.cardWidth),
              minHeight: u(skel.cartRowHeight),
              borderRadius: u(skel.cartRowRadius),
              borderWidth: 1,
              borderColor: skel.cartRowBorder,
              backgroundColor: '#ffffff',
              padding: u(12),
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: u(12),
            }}
          >
            <FyngoShimmerBone
              width={u(skel.cartRowImageSize)}
              height={u(skel.cartRowImageSize)}
              borderRadius={u(12)}
            />
            <View style={{ flex: 1, marginLeft: u(12) }}>
              <FyngoShimmerBone
                width="50%"
                height={u(11)}
                borderRadius={u(4)}
                style={{ marginBottom: u(8) }}
              />
              <FyngoShimmerBone
                width="80%"
                height={u(15)}
                borderRadius={u(4)}
                style={{ marginBottom: u(8) }}
              />
              <FyngoShimmerBone
                width="40%"
                height={u(15)}
                borderRadius={u(4)}
              />
            </View>
            <FyngoShimmerBone
              width={u(64)}
              height={u(24)}
              borderRadius={u(12)}
            />
          </View>

          <View
            style={{
              backgroundColor: L.cartSummaryBg,
              borderRadius: u(L.cartSummaryRadius),
              borderWidth: 1,
              borderColor: L.cartSummaryBorder,
              padding: u(16),
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginBottom: u(10),
              }}
            >
              <FyngoShimmerBone width="40%" height={u(12)} borderRadius={u(4)} />
              <FyngoShimmerBone width="20%" height={u(12)} borderRadius={u(4)} />
            </View>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginBottom: u(10),
              }}
            >
              <FyngoShimmerBone width="35%" height={u(12)} borderRadius={u(4)} />
              <FyngoShimmerBone width="20%" height={u(12)} borderRadius={u(4)} />
            </View>
            <View
              style={{
                height: StyleSheet.hairlineWidth,
                backgroundColor: '#E2E8F0',
                marginVertical: u(8),
              }}
            />
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginBottom: u(14),
              }}
            >
              <FyngoShimmerBone width="30%" height={u(14)} borderRadius={u(4)} />
              <FyngoShimmerBone width="35%" height={u(20)} borderRadius={u(4)} />
            </View>
            <FyngoShimmerBone
              width="100%"
              height={u(L.cartCtaHeight)}
              borderRadius={u(L.cartCtaRadius)}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: FIGMA_COLORS.screenBg,
  },
});
