import React from 'react';
import { ScrollView, type StyleProp, type ViewStyle } from 'react-native';

import { resolveFavoriteProductId } from '@/utils/favoriteProductId';

import { ProductCard } from './ProductCard';
import { type ProductCardData } from './productCardAssets';

export type ProductCardCarouselProps = {
  sx: number;
  u: (n: number) => number;
  items: readonly ProductCardData[];
  paddingLeft?: number;
  paddingRight?: number;
  paddingBottom?: number;
  marginBottom?: number;
  onItemPress?: (item: ProductCardData) => void;
  onToggleFavorite?: (id: string, currentlyFavorited: boolean) => void;
  style?: StyleProp<ViewStyle>;
};

/** Horizontal product card row — Home, Deals, and future carousel sections. */
export function ProductCardCarousel({
  sx,
  u,
  items,
  paddingLeft = 0,
  paddingRight = 0,
  paddingBottom = 35, // default to 35 to allow space for shadow without clipping
  marginBottom = 0,
  onItemPress,
  onToggleFavorite,
  style,
}: ProductCardCarouselProps) {
  if (items.length === 0) return null;

  const adjustedMarginBottom = marginBottom - paddingBottom;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ marginBottom: u(adjustedMarginBottom), overflow: 'visible' }, style]}
      contentContainerStyle={{
        paddingLeft: u(paddingLeft),
        paddingRight: u(paddingRight),
        paddingBottom: u(paddingBottom),
        overflow: 'visible',
      }}
    >
      {items.map((item, index) => (
        <ProductCard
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
