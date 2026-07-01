import React from 'react';
import type { ListRenderItem, StyleProp, ViewStyle } from 'react-native';

import { resolveFavoriteProductId } from '@/utils/favoriteProductId';

import { ProductCard } from './ProductCard';
import { PRODUCT_CARD_LAYOUT, type ProductCardData } from './productCardAssets';

export type ProductCardGridHandlers = {
  onItemPress?: (item: ProductCardData) => void;
  onToggleFavorite?: (id: string, currentlyFavorited: boolean) => void;
};

export type ProductCardGridColumnStyle = {
  justifyContent: 'space-between';
  marginBottom: number;
};

/** Factory for FlatList `renderItem` — Top Deals grid and future 2-column layouts. */
export function createProductCardGridRenderer(
  sx: number,
  handlers: ProductCardGridHandlers,
): ListRenderItem<ProductCardData> {
  return function RenderProductCardGridItem({ item }) {
    return (
      <ProductCard
        sx={sx}
        variant="grid"
        {...item}
        onPress={handlers.onItemPress ? () => handlers.onItemPress!(item) : undefined}
        onToggleFavorite={
          handlers.onToggleFavorite
            ? () => handlers.onToggleFavorite!(resolveFavoriteProductId(item), !!item.favorited)
            : undefined
        }
      />
    );
  };
}

export function productCardGridColumnStyle(
  u: (n: number) => number,
  rowGap: number = PRODUCT_CARD_LAYOUT.gridRowGap,
): StyleProp<ViewStyle> {
  return {
    justifyContent: 'space-between',
    marginBottom: u(rowGap),
  };
}

// Suffix with the row index so two cards that happen to share the same
// `item.id` (e.g. seed data without `promoProductId`) still get distinct
// keys for FlatList's reconciliation.
export const productCardGridKeyExtractor = (item: ProductCardData, index: number) =>
  `${item.id ?? 'item'}-${index}`;
