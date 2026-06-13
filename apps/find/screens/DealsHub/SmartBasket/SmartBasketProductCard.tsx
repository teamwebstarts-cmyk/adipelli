/**
 * Smart Basket (Find app) — Re-exports of the Fyngo UI product card components
 * plus a fyngo-geometry skeleton.
 *
 * Source of truth for visuals: Fyngo `SmartBasketProductCard` +
 * `SmartBasketExclusiveProductCard` in
 * `apps/fingo-ui/screens/Deals/smartBasketFigmaUi.tsx`.
 *
 * The components are implemented in `./smartBasketFigmaUi.tsx` (this folder) and
 * re-exported here so that the historical import path
 * `from './SmartBasketProductCard'` keeps working with the fyngo UI signature
 * (it accepts `SmartBasketProduct`, not the Find-app `ComparisonItem`). Screens
 * that need to adapt from `ComparisonItem` / `CartLine` / `IDealCard` shapes
 * should adapt at the screen boundary.
 *
 * The skeleton below mirrors the collapsed geometry of the Fyngo UI card and
 * uses the existing `FyngoShimmerBone` so loading states look identical.
 */
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { FyngoShimmerBone } from '../../../components/skeleton/FyngoShimmer';
import { FIGMA_FONT } from '../../../theme/fonts';

import { SMART_BASKET_LAYOUT } from './smartBasketAssets';

export {
  SmartBasketProductCard,
  SmartBasketExclusiveProductCard,
  SmartBasketExclusiveProductCard as SmartBasketExclusiveProductCardFyngo,
} from './smartBasketFigmaUi';

type ScaleProps = {
  u: (n: number) => number;
  sx: number;
};

/** Skeleton placeholder that mirrors the Fyngo UI card collapsed geometry. */
export function SmartBasketProductCardSkeleton({ u }: ScaleProps) {
  const L = SMART_BASKET_LAYOUT;
  const cardHeight = L.skeleton?.cardCollapsedHeight ?? L.cardCollapsedHeight;
  return (
    <View
      style={[
        styles.card,
        {
          width: u(L.cardWidth),
          minHeight: u(cardHeight),
          borderRadius: u(L.cardRadius),
          borderColor: L.cardBorder,
          marginBottom: u(L.cardGap),
          padding: u(L.cardImageLeft),
        },
      ]}
    >
      <View style={{ flexDirection: 'row' }}>
        <FyngoShimmerBone
          width={u(L.cardImageWidth)}
          height={u(L.cardImageHeight)}
          borderRadius={u(L.cardImageRadius)}
        />
        <View style={{ marginLeft: u(L.exclusiveContentGap), flex: 1 }}>
          <FyngoShimmerBone width="55%" height={u(L.storeNameSize)} borderRadius={6} />
          <FyngoShimmerBone
            width="90%"
            height={u(L.titleTextSize)}
            borderRadius={6}
            style={{ marginTop: u(8) }}
          />
          <FyngoShimmerBone
            width="50%"
            height={u(L.descTextSize)}
            borderRadius={6}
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
        <FyngoShimmerBone width={u(80)} height={u(L.lowestLabelSize)} borderRadius={4} />
        <FyngoShimmerBone
          width="40%"
          height={u(L.priceSize)}
          borderRadius={6}
          style={{ marginTop: u(10) }}
        />
      </View>
    </View>
  );
}

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fefefe',
    borderWidth: 1,
    overflow: 'hidden',
  },
});

// Suppress the unused-import lint for FIGMA_FONT (kept to align with siblings).
void FIGMA_FONT;
void androidFont;
