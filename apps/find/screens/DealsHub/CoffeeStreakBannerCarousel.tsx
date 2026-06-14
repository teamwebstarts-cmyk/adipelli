/**
 * Coffee Streak banner carousel — Fyngo UI.
 *
 * Renders a horizontally scrollable rail of `ShopDetailRewardsBanner`s,
 * one per store that has an active Coffee Streak program. Each banner
 * displays the store name between the "REWARDS PROGRAM" eyebrow and
 * the "Coffee Streak" title, exactly like the Store Detail screen.
 *
 * Why this exists:
 *   - The Store Detail screen renders a single, static
 *     `ShopDetailRewardsBanner` (no store name) for its own store.
 *   - The Store Deals tab needs a personalized banner for *each* store
 *     participating in the streak program, with the store name inserted
 *     in the middle of the existing banner layout.
 *
 * This component is intentionally minimal — it composes the same banner
 * primitive (`ShopDetailRewardsBanner`) so the visual stays consistent.
 */
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";

import { ShopDetailRewardsBanner } from "../StoreDetail/figma/shopDetailFigmaUi";

import { DEALS_LAYOUT } from "./dealsScreenFyngoAssets";

const AUTO_SCROLL_MS = 5000;

type CoffeeStreakBannerCarouselProps = {
  /** The figma scale helper from `useFigmaScale`. */
  u: (n: number) => number;
  /**
   * Streak deals — one per store. Each entry is used to build the banner's
   * store-name row and to drive the press handler.
   */
  items: readonly IDealCard[];
  /** Horizontal screen padding (matches the section's `contentPadX`). */
  padX: number;
  /** Tap handler — receives the deal card that was tapped. */
  onPressItem: (item: IDealCard) => void;
  /** Tap handler for the inline "Get Started" link on each banner. */
  onPressGetStarted?: (item: IDealCard) => void;
};

/**
 * Coffee Streak banner carousel — one banner per store, side by side.
 * Auto-scrolls to the next banner every `AUTO_SCROLL_MS` when there's
 * more than one.
 */
export function CoffeeStreakBannerCarousel({
  u,
  items,
  padX,
  onPressItem,
  onPressGetStarted,
}: CoffeeStreakBannerCarouselProps) {
  const L = DEALS_LAYOUT;
  const scrollRef = useRef<ScrollView>(null);
  const activeIndexRef = useRef(0);

  // Each banner takes a fixed slide width (matches the Store Detail banner
  // width via `rewardsWidth: 385`). We compute the snap interval as
  // `width + gap` so scrolling lands cleanly on each card edge.
  const slideWidth = u(L.coffeeStreakBannerWidth);
  const slideGap = u(L.coffeeStreakBannerGap);
  const snapInterval = slideWidth + slideGap;

  useEffect(() => {
    if (items.length <= 1) return undefined;
    const interval = setInterval(() => {
      const nextIndex = (activeIndexRef.current + 1) % items.length;
      activeIndexRef.current = nextIndex;
      scrollRef.current?.scrollTo({ x: nextIndex * snapInterval, animated: true });
    }, AUTO_SCROLL_MS);
    return () => clearInterval(interval);
  }, [items.length, snapInterval]);

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = event.nativeEvent.contentOffset.x;
      const idx = Math.max(0, Math.round(x / snapInterval));
      activeIndexRef.current = Math.min(items.length - 1, Math.max(0, idx));
    },
    [items.length, snapInterval]
  );

  const slides = useMemo(
    () =>
      items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <View
            key={`streak-banner-${String(item.storeId)}-${index}`}
            style={{
              width: slideWidth,
              marginRight: isLast ? 0 : slideGap,
            }}
            accessibilityLabel={`Coffee Streak banner for ${item.storeName ?? "store"}`}
          >
            <ShopDetailRewardsBanner
              u={u}
              storeName={item.storeName}
              // The carousel already provides the screen's `contentPadX`,
              // so the banner's internal padding must be disabled to keep
              // each slide at exactly `slideWidth`.
              contentPadX={0}
              onGetStarted={
                onPressGetStarted
                  ? () => onPressGetStarted(item)
                  : () => onPressItem(item)
              }
            />
          </View>
        );
      }),
    [items, onPressGetStarted, onPressItem, slideGap, slideWidth, u]
  );

  if (items.length === 0) return null;

  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        // Snap each banner into view one at a time, with the `slideGap`
        // between adjacent cards matching the `contentPadX` rhythm.
        snapToInterval={snapInterval}
        snapToAlignment="start"
        onMomentumScrollEnd={handleMomentumScrollEnd}
        contentContainerStyle={{
          paddingHorizontal: u(padX),
        }}
        accessibilityLabel="Coffee streak store banners"
      >
        {slides}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
  },
});
