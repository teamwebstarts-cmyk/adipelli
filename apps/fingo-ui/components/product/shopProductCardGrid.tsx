import React from 'react';
import type { ListRenderItem, StyleProp, ViewStyle } from 'react-native';

import { ShopProductCard } from './ShopProductCard';
import {
  SHOP_PRODUCT_CARD_LAYOUT,
  type ShopProductCardData,
} from './shopProductCardAssets';

export type ShopProductCardGridHandlers = {
  onItemPress?: (item: ShopProductCardData) => void;
};

export function createShopProductCardGridRenderer(
  sx: number,
  handlers: ShopProductCardGridHandlers,
): ListRenderItem<ShopProductCardData> {
  return function RenderShopProductCardGridItem({ item }) {
    return (
      <ShopProductCard
        sx={sx}
        {...item}
        onPress={handlers.onItemPress ? () => handlers.onItemPress!(item) : undefined}
      />
    );
  };
}

export function shopProductCardGridColumnStyle(
  u: (n: number) => number,
  rowGap: number = SHOP_PRODUCT_CARD_LAYOUT.rowGap,
): StyleProp<ViewStyle> {
  return {
    justifyContent: 'space-between',
    marginBottom: u(rowGap),
  };
}

export const shopProductCardGridKeyExtractor = (item: ShopProductCardData) => item.id;
