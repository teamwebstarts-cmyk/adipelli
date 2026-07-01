/**
 * Store Deals product card carousel — Store Deals screen only.
 *
 * Renders a horizontal carousel of `StoreDealProductCard`s. Mirrors the
 * `ProductCardCarousel` API (`paddingLeft`, `paddingRight`, `marginBottom`,
 * `onItemPress`, `onToggleFavorite`) but is wired to the Store-Deals-only
 * card variant.
 */
import React from 'react';
import { ScrollView, type StyleProp, type ViewStyle } from 'react-native';

import { resolveFavoriteProductId } from '@/utils/favoriteProductId';
import { u } from '@/utils/figmaScale';

import {
  StoreDealProductCard,
  type StoreDealProductCardData,
  STORE_DEAL_PRODUCT_CARD_LAYOUT,
} from './StoreDealProductCard';

export type StoreDealProductCardCarouselProps = {
  sx: number;
  items: readonly StoreDealProductCardData[];
  paddingLeft?: number;
  paddingRight?: number;
  paddingBottom?: number;
  marginBottom?: number;
  onItemPress?: (item: StoreDealProductCardData) => void;
  onToggleFavorite?: (id: string, currentlyFavorited: boolean) => void;
  style?: StyleProp<ViewStyle>;
};

export function StoreDealProductCardCarousel({
  sx,
  items,
  paddingLeft = 0,
  paddingRight = 0,
  paddingBottom = 35, // default to 35 to allow space for shadow without clipping
  marginBottom = 0,
  onItemPress,
  onToggleFavorite,
  style,
}: StoreDealProductCardCarouselProps) {
  if (items.length === 0) return null;

  const adjustedMarginBottom = marginBottom - paddingBottom;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ marginBottom: u(adjustedMarginBottom, sx), overflow: 'visible' }, style]}
      contentContainerStyle={{
        paddingLeft: u(paddingLeft, sx),
        paddingRight: u(paddingRight, sx),
        paddingBottom: u(paddingBottom, sx),
        overflow: 'visible',
      }}
    >
      {items.map((item, index) => (
        <StoreDealProductCard
          key={`${item.id}-${index}`}
          sx={sx}
          {...item}
          onPress={onItemPress ? () => onItemPress(item) : undefined}
          onToggleFavorite={
            onToggleFavorite
              ? () => onToggleFavorite(resolveFavoriteProductId(item), !!item.favorited)
              : undefined
          }
        />
      ))}
    </ScrollView>
  );
}

// Re-export the layout so callers (StoreDealsTab) can use the same
// horizontal gap as the original product carousel.
export { STORE_DEAL_PRODUCT_CARD_LAYOUT };
