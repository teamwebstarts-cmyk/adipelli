/**
 * Coffee Streak banner carousel — Store Deals tab.
 *
 * Renders a horizontally scrollable rail of Fyngo-style Coffee Streak
 * Deal banners, one per store that has an active Coffee Streak program.
 * The visual is intentionally identical to the Fyngo UI reference
 * (`apps/fingo-ui/components/coffee-streak-banner/CoffeeStreakDealsBanner.tsx`):
 *   - 385×152.236 card, 15px radius
 *   - Orange gradient + inner border decoration
 *   - Coffee image on the left
 *   - "Coffee Streak Deals" title + "Buy coffee. build your streak. Earn
 *     more coins every day!" body on the right
 *   - "View Stores" CTA (white background, brown text, no underline, no
 *     extra shadow)
 *
 * Why a Find-app wrapper instead of importing the Fyngo one directly:
 *   - The Find app needs an auto-scrolling carousel with snap paging,
 *     which the Fyngo static banner doesn't provide.
 *   - Keeping the markup local lets us pass live `IDealCard` items and
 *     press handlers without crossing the Fyngo / Find boundary.
 */
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";

import { FIGMA_FONT } from "../../theme/fonts";
import { PRODUCT_CARD_SHADOW } from "../../components/product/productCardAssets";
import {
  SHOP_DETAIL_ICONS,
  SHOP_DETAIL_IMAGES,
} from "../StoreDetail/figma/shopDetailScreenAssets";

import { DEALS_LAYOUT } from "./dealsScreenFyngoAssets";
import { buildLoopSnapSlides } from "./dealsFyngoUi";

const AUTO_SCROLL_MS = 5000;

/** Figma 550:7573 — positions relative to the banner box (385×152.236). */
const BANNER = {
  width: 385,
  height: 152.236,
  radius: 15,
  borderColor: "rgba(254,82,0,0.25)",
  innerLeft: 7.76,
  innerTop: 7.71,
  innerWidth: 369.486,
  innerHeight: 136.865,
  innerRadius: 10,
  innerBorderColor: "rgba(255,255,255,0.23)",
  coffeeLeft: 21.11,
  coffeeTop: 21.55,
  coffeeWidth: 122,
  coffeeHeight: 110,
  textLeft: 161.25,
  textTop: 25.09,
  textWidth: 192.773,
  titleSize: 17,
  titleLineHeight: 20,
  titleColor: "#431600",
  titleBodyGap: 5,
  bodySize: 12,
  bodyLineHeight: 15,
  bodyColor: "#401414",
  bodyButtonGap: 10,
  buttonWidth: 106.854,
  buttonHeight: 35.433,
  buttonRadius: 10,
  buttonTextColor: "#63270b",
  beansLeft: 318.54,
  beansTop: 101.89,
  beansWidth: 29.65,
  beansHeight: 29.66,
  gradientStart: { x: 0.08, y: 0.12 } as const,
  gradientEnd: { x: 0.92, y: 0.88 } as const,
  gradientLocations: [0.097, 1] as const,
} as const;

const androidFont = Platform.OS === "android" ? { includeFontPadding: false } : {};

type CoffeeStreakBannerCarouselProps = {
  /** The figma scale helper from `useFigmaScale`. */
  u: (n: number) => number;
  /**
   * Streak deals — one per store. Each entry drives the press handler
   * for the banner and its CTA.
   */
  items: readonly IDealCard[];
  /** Horizontal screen padding (matches the section's `contentPadX`). */
  padX: number;
  /** Tap handler — receives the deal card that was tapped. */
  onPressItem: (item: IDealCard) => void;
  /** Tap handler for the inline "View Stores" CTA on each banner. */
  onPressGetStarted?: (item: IDealCard) => void;
};

function CoffeeStreakBanner({
  u,
  onPressItem,
  onPressGetStarted,
}: {
  u: (n: number) => number;
  onPressItem?: () => void;
  onPressGetStarted?: () => void;
}) {
  const Beans = SHOP_DETAIL_ICONS.rewardsBeans;
  const B = BANNER;
  const handlePress = onPressGetStarted ?? onPressItem;

  return (
    <View
      style={{
        width: u(B.width),
        height: u(B.height),
        position: "relative",
        overflow: "visible",
      }}
    >
      <View
        style={[
          styles.shadowLayer,
          PRODUCT_CARD_SHADOW,
          {
            borderRadius: u(B.radius),
            top: u(10),
            left: u(10),
            right: u(10),
            bottom: u(10),
          },
        ]}
      />

      <View
        style={[
          styles.outer,
          {
            width: u(B.width),
            height: u(B.height),
            borderRadius: u(B.radius),
            borderWidth: 1,
            borderColor: B.borderColor,
            zIndex: 1,
          },
        ]}
      >
        <LinearGradient
          colors={["#ffebe2", "#ff8246"]}
          locations={[...B.gradientLocations]}
          start={B.gradientStart}
          end={B.gradientEnd}
          style={[StyleSheet.absoluteFillObject, { borderRadius: u(B.radius) }]}
        />

        <View
          style={[
            styles.inner,
            {
              left: u(B.innerLeft),
              top: u(B.innerTop),
              width: u(B.innerWidth),
              height: u(B.innerHeight),
              borderRadius: u(B.innerRadius),
              borderColor: B.innerBorderColor,
            },
          ]}
        />

        <Image
          source={SHOP_DETAIL_IMAGES.rewardsCoffee}
          style={{
            position: "absolute",
            left: u(B.coffeeLeft),
            top: u(B.coffeeTop),
            width: u(B.coffeeWidth),
            height: u(B.coffeeHeight),
          }}
          resizeMode="contain"
          accessibilityLabel="Coffee reward"
        />

        <View
          style={{
            position: "absolute",
            left: u(B.beansLeft),
            top: u(B.beansTop),
          }}
          pointerEvents="none"
        >
          <Beans width={u(B.beansWidth)} height={u(B.beansHeight)} />
        </View>

        <View
          style={{
            position: "absolute",
            left: u(B.textLeft),
            top: u(B.textTop),
            width: u(B.textWidth),
          }}
        >
          <Text
            style={[
              styles.title,
              {
                fontSize: u(B.titleSize),
                lineHeight: u(B.titleLineHeight),
                color: B.titleColor,
                ...androidFont,
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            Coffee Streak Deals
          </Text>

          <Text
            style={[
              styles.body,
              {
                marginTop: u(B.titleBodyGap),
                fontSize: u(B.bodySize),
                lineHeight: u(B.bodyLineHeight),
                color: B.bodyColor,
                ...androidFont,
              },
            ]}
            numberOfLines={2}
          >
            Buy coffee. build your streak. Earn more coins every day!
          </Text>

          <Pressable
            onPress={handlePress}
            accessibilityRole="button"
            accessibilityLabel="View Stores"
            style={{
              marginTop: u(B.bodyButtonGap),
              width: u(B.buttonWidth),
              height: u(B.buttonHeight),
              borderRadius: u(B.buttonRadius),
              backgroundColor: "#ffffff",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              style={{
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(12),
                lineHeight: u(20),
                color: B.buttonTextColor,
                textTransform: "capitalize",
                ...androidFont,
              }}
            >
              View Stores
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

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

  // Each banner takes a fixed slide width of 385 (matches the Fyngo
  // `CoffeeStreakDealsBanner`). We compute the snap interval as
  // `width + gap` so scrolling lands cleanly on each card edge.
  const slideWidth = u(L.coffeeStreakBannerWidth);
  const slideGap = u(L.coffeeStreakBannerGap);
  const loops = items.length > 1;

  const { slides: loopItems, snapOffsets, realCount } = useMemo(
    () => buildLoopSnapSlides(items, slideWidth, slideGap),
    [items, slideGap, slideWidth],
  );

  useEffect(() => {
    if (!loops) return undefined;
    const interval = setInterval(() => {
      const nextIndex = activeIndexRef.current + 1;
      activeIndexRef.current = nextIndex;
      const targetX = snapOffsets[Math.min(nextIndex, snapOffsets.length - 1)] ?? 0;
      scrollRef.current?.scrollTo({ x: targetX, animated: true });
    }, AUTO_SCROLL_MS);
    return () => clearInterval(interval);
  }, [loops, snapOffsets]);

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      let best = 0;
      let bestDist = Infinity;
      const x = event.nativeEvent.contentOffset.x;
      for (let i = 0; i < snapOffsets.length; i++) {
        const dist = Math.abs(x - snapOffsets[i]!);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      if (loops && best >= realCount) {
        activeIndexRef.current = 0;
        scrollRef.current?.scrollTo({ x: snapOffsets[0] ?? 0, animated: false });
        return;
      }
      activeIndexRef.current = best;
    },
    [loops, realCount, snapOffsets]
  );

  const slides = useMemo(
    () =>
      loopItems.map((item, index) => {
        const isLoopJoin = loops && index === realCount - 1;
        const isLast = index === loopItems.length - 1;
        return (
          <View
            key={`streak-banner-${String(item.storeId)}-${index}`}
            style={{
              width: slideWidth,
              marginRight: isLast || isLoopJoin ? 0 : slideGap,
            }}
            accessibilityLabel={`Coffee Streak banner for ${item.storeName ?? "store"}`}
          >
            <CoffeeStreakBanner
              u={u}
              onPressItem={() => onPressItem(item)}
              onPressGetStarted={
                onPressGetStarted
                  ? () => onPressGetStarted(item)
                  : undefined
              }
            />
          </View>
        );
      }),
    [loopItems, loops, onPressGetStarted, onPressItem, realCount, slideGap, slideWidth, u]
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
        snapToOffsets={snapOffsets}
        snapToAlignment="start"
        disableIntervalMomentum
        bounces={false}
        overScrollMode="never"
        onMomentumScrollEnd={handleMomentumScrollEnd}
        onScrollEndDrag={handleMomentumScrollEnd}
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
  shadowLayer: {
    position: "absolute",
    backgroundColor: "#ffebe2",
    zIndex: 0,
  },
  outer: {
    overflow: "hidden",
    position: "relative",
  },
  inner: {
    position: "absolute",
    borderWidth: 1,
  },
  title: {
    fontFamily: FIGMA_FONT.semibold,
    textTransform: "capitalize",
  },
  body: {
    fontFamily: FIGMA_FONT.regular,
  },
});
