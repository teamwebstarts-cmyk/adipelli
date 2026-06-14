import React from "react";
import { ScrollView, type StyleProp, type ViewStyle } from "react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";

import { StoreDealCarouselCard } from "./StoreDealCarouselCard";

export type StoreDealCardCarouselProps = {
  /**
   * The Figma scale (returned from `useFigmaScale()`). Required so the
   * carousel can scale padding/margins identically to the other deal rails
   * on the screen.
   */
  sx: number;
  /**
   * Figma-pt → scaled-pt helper returned from `useFigmaScale()`. Used to
   * scale the padding/margin values passed to this carousel.
   */
  u: (n: number) => number;
  /** Raw backend deal rows. */
  items: readonly IDealCard[];
  paddingLeft?: number;
  paddingRight?: number;
  /** Extra space below the cards so card shadows are not clipped. */
  paddingBottom?: number;
  marginBottom?: number;
  /** Tapping the card body invokes this handler. */
  onItemPress?: (item: IDealCard) => void;
  /** Tapping the basket button invokes this handler. */
  onAddToBasket?: (item: IDealCard) => void;
  /**
   * Set of `itemKey(item)` strings for every deal already in the user's
   * basket. When a card's key is in this set, its basket button is rendered
   * in the "in basket" state.
   */
  basketItems?: ReadonlySet<string>;
  /** When true, hides the orange "X% off" pill on the product image. */
  hideOfferBadge?: boolean;
  /**
   * Fixed width (in screen px, already Figma-scaled) of each card. If
   * omitted, a sensible default is used.
   */
  cardWidth?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Stable key for a deal row, matching the parent `DealsHubScreen`
 * `itemKey` helper. Kept local so this wrapper is self-contained and
 * doesn't depend on a non-exported function.
 */
export function dealItemKey(item: IDealCard): string {
  return `${item.source || "deal"}:${String(item.couponId || item.productId)}:${String(item.storeId)}`;
}

/**
 * Horizontal "Store Deals" card row — wraps `StoreDealCarouselCard` in
 * the grid variant. Mirrors the API of `ProductCardCarousel` so it can be
 * dropped into the existing `StoreDealsTab` "Top Deals" sections.
 */
export function StoreDealCardCarousel({
  sx,
  u,
  items,
  paddingLeft = 0,
  paddingRight = 0,
  paddingBottom = 35,
  marginBottom = 0,
  onItemPress,
  onAddToBasket,
  basketItems,
  hideOfferBadge = false,
  cardWidth,
  style,
}: StoreDealCardCarouselProps) {
  if (items.length === 0) return null;

  // Default card width is sized so two cards fit comfortably side-by-side
  // on a 428px Figma frame, matching the For-You rail footprint.
  const resolvedCardWidth = cardWidth ?? u(180);
  const adjustedMarginBottom = marginBottom - paddingBottom;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ marginBottom: u(adjustedMarginBottom), overflow: "visible" }, style]}
      contentContainerStyle={{
        paddingLeft: u(paddingLeft),
        paddingRight: u(paddingRight),
        paddingBottom: u(paddingBottom),
        overflow: "visible",
      }}
    >
      {items.map((item, index) => {
        const inBasket = basketItems ? basketItems.has(dealItemKey(item)) : false;
        return (
          <StoreDealCarouselCard
            key={`${dealItemKey(item)}-${index}`}
            item={item}
            cardWidth={resolvedCardWidth}
            variant="grid"
            inBasket={inBasket}
            hideOfferBadge={hideOfferBadge}
            onPress={onItemPress ? (next) => onItemPress(next) : () => undefined}
            onAddToBasket={onAddToBasket}
          />
        );
      })}
    </ScrollView>
  );
}
