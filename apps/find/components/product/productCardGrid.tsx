import React from 'react';
import type { ListRenderItem, StyleProp, ViewStyle } from 'react-native';

import { ProductCard } from './ProductCard';
import { PRODUCT_CARD_LAYOUT, type ProductCardData } from './productCardAssets';

export type ProductCardGridHandlers = {
  onItemPress?: (item: ProductCardData) => void;
  onToggleFavorite?: (id: string) => void;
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
            ? () => handlers.onToggleFavorite!(item.id)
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
    // `alignItems: 'flex-start'` so cards in the same row size to
    // their own content and top-align. With the new content-driven
    // `ProductCard` height (no fixed `height`), cards may vary in
    // height depending on whether the coin row is rendered; the
    // default `stretch` would pull short cards up to the height of
    // the tallest neighbour and reintroduce the empty gap below the
    // title we just removed. `flex-start` keeps each card's own
    // internal padding balanced.
    alignItems: 'flex-start',
    marginBottom: u(rowGap),
  };
}

export const productCardGridKeyExtractor = (item: ProductCardData) => item.id;
