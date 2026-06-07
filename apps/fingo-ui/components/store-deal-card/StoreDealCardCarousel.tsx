import React from 'react';
import { ScrollView, type StyleProp, type ViewStyle } from 'react-native';
import type { ImageSourcePropType } from 'react-native';

import { StoreDealCard } from './StoreDealCard';
import { type StoreDealCardData } from './storeDealCardAssets';

export type StoreDealCardCarouselProps = {
  u: (n: number) => number;
  coinImage: ImageSourcePropType;
  items: readonly StoreDealCardData[];
  paddingLeft?: number;
  paddingRight?: number;
  paddingBottom?: number;
  marginBottom?: number;
  onItemPress?: (item: StoreDealCardData) => void;
  onToggleFavorite?: (id: string) => void;
  style?: StyleProp<ViewStyle>;
};

/** Horizontal store deal card row — Store Deals screen sections. */
export function StoreDealCardCarousel({
  u,
  coinImage,
  items,
  paddingLeft = 0,
  paddingRight = 0,
  paddingBottom = 35,
  marginBottom = 0,
  onItemPress,
  onToggleFavorite,
  style,
}: StoreDealCardCarouselProps) {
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
      {items.map((item) => (
        <StoreDealCard
          key={item.id}
          u={u}
          coinImage={coinImage}
          {...item}
          onPress={onItemPress ? () => onItemPress(item) : undefined}
          onToggleFavorite={
            onToggleFavorite ? () => onToggleFavorite(item.id) : undefined
          }
        />
      ))}
    </ScrollView>
  );
}
