/**
 * Coffee Streak screen skeleton — mirrors the layout of the real screen so
 * users see a familiar shape while streak/history/guide data is loading.
 *
 * Layout (top → bottom):
 *   1. Header block (back button, title, subtitle lines)
 *   2. Hero card (icon + headline + body + scan CTA)
 *   3. Tab bar (Overview / History / Guide)
 *   4. Stats row (3 columns)
 *   5. Journey card (7 day circles + legend)
 *   6. Content list rows (2 placeholder history items)
 *
 * Reuses `FyngoShimmerBone` for the primitives (it already provides the
 * animated gradient sweep). The only custom animation is a subtle 1.2s
 * opacity loop on the active tab pill and the hero-icon glow, per the
 * design language: 0.5 → 1 → 0.5, 1.2s.
 *
 * Skeleton colours are brand-neutral greys (`#E2E8F0`, `#F1F5F9`); the
 * real content provides the orange accents once it lands.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FIGMA_COLORS } from '@/theme/figmaTheme';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';

import { FyngoShimmerBone } from './FyngoShimmer';
import {
  COFFEE_STREAK_LAYOUT,
} from '@/screens/CoffeeStreak/coffeeStreakScreenAssets';

/* Brand-neutral skeleton greys (no orange here — the real content owns that). */
const BONE_BASE = '#E2E8F0';
const BONE_SOFT = '#F1F5F9';
const BONE_TAB_ACTIVE_BG = '#FFE6D5'; /* soft peach hint on the active tab */
const CARD_BORDER = '#ffecdf';

type ScaleFn = (n: number) => number;

function TabPillSkeleton({
  u,
  active,
}: {
  u: ScaleFn;
  active: boolean;
}) {
  /* Subtle 0.5 → 1 → 0.5 opacity loop, 1.2s, only on the "active" tab so it
     reads as a live placeholder without being noisy. */
  const pulse = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.55,
          duration: 600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);

  if (!active) {
    return (
      <View
        style={{
          flex: 1,
          height: u(COFFEE_STREAK_LAYOUT.tabBarHeight - 10),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <FyngoShimmerBone
          width="55%"
          height={u(12)}
          borderRadius={u(4)}
        />
      </View>
    );
  }

  return (
    <Animated.View
      style={{
        flex: 1,
        height: u(COFFEE_STREAK_LAYOUT.tabActiveHeight),
        borderRadius: u(COFFEE_STREAK_LAYOUT.tabBarRadius),
        backgroundColor: BONE_TAB_ACTIVE_BG,
        opacity: pulse,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <FyngoShimmerBone
        width="50%"
        height={u(12)}
        borderRadius={u(4)}
      />
    </Animated.View>
  );
}

function HeroIconSkeleton({ u }: { u: ScaleFn }) {
  /* Soft pulsing circle to suggest the flame/coin hero icon. */
  const pulse = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.55,
          duration: 600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        right: u(24),
        top: u(24),
        width: u(96),
        height: u(96),
        borderRadius: u(48),
        backgroundColor: BONE_SOFT,
        opacity: pulse,
      }}
    />
  );
}

/**
 * Full-screen skeleton for the Coffee Streak screen.
 * Defaults to the "Overview" tab variant.
 */
export function CoffeeStreakSkeleton() {
  const { u, sx, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const layout = COFFEE_STREAK_LAYOUT;
  const contentWidth = u(layout.contentWidth);
  const padX = u(layout.contentPadX);

  return (
    <View style={styles.root}>
      <StatusBarPlaceholder />

      {/* Same header gradient + auth card chrome as the real screen so
         the skeleton feels like a continuation, not a swap. */}
      <View
        style={[
          StyleSheet.absoluteFillObject,
          { backgroundColor: '#ffffff' },
        ]}
      >
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: screenWidth,
            height: u(layout.headerGradientHeight) + insets.top,
            opacity: 0.7,
          }}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <View
        style={{
          paddingHorizontal: padX,
          paddingTop: insets.top + u(16),
          paddingBottom: u(24),
        }}
      >
        {/* 1. Header: back + title + subtitle */}
        <FyngoShimmerBone
          width={u(35)}
          height={u(35)}
          borderRadius={u(20)}
          style={{ marginBottom: u(16) }}
        />
        <FyngoShimmerBone
          width="60%"
          height={u(24)}
          borderRadius={u(6)}
          style={{ marginBottom: u(10) }}
        />
        <FyngoShimmerBone
          width="85%"
          height={u(14)}
          borderRadius={u(4)}
          style={{ marginBottom: u(6) }}
        />
        <FyngoShimmerBone
          width="70%"
          height={u(14)}
          borderRadius={u(4)}
          style={{ marginBottom: u(24) }}
        />

        {/* 2. Hero card */}
        <View
          style={{
            width: contentWidth,
            alignSelf: 'center',
            height: u(layout.heroCardHeight),
            borderRadius: u(layout.heroCardRadius),
            borderWidth: 1,
            borderColor: CARD_BORDER,
            backgroundColor: BONE_SOFT,
            marginBottom: u(16),
            overflow: 'hidden',
            paddingHorizontal: u(22),
            paddingTop: u(22),
            paddingBottom: u(18),
            position: 'relative',
          }}
        >
          <HeroIconSkeleton u={u} />
          <FyngoShimmerBone
            width={u(120)}
            height={u(12)}
            borderRadius={u(4)}
            style={{ marginBottom: u(8) }}
          />
          <FyngoShimmerBone
            width="65%"
            height={u(20)}
            borderRadius={u(6)}
            style={{ marginBottom: u(10) }}
          />
          <FyngoShimmerBone
            width="80%"
            height={u(12)}
            borderRadius={u(4)}
            style={{ marginBottom: u(4) }}
          />
          <FyngoShimmerBone
            width="55%"
            height={u(12)}
            borderRadius={u(4)}
            style={{ marginBottom: u(16) }}
          />
          <FyngoShimmerBone
            width="100%"
            height={u(layout.scanButtonHeight)}
            borderRadius={u(layout.scanButtonRadius)}
          />
        </View>

        {/* 3. Tab bar */}
        <View
          style={{
            width: contentWidth,
            alignSelf: 'center',
            height: u(layout.tabBarHeight),
            borderRadius: u(layout.tabBarRadius),
            borderWidth: 1,
            borderColor: BONE_BASE,
            backgroundColor: '#ffffff',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: u(5),
            marginBottom: u(12),
          }}
        >
          <TabPillSkeleton u={u} active />
          <TabPillSkeleton u={u} active={false} />
          <TabPillSkeleton u={u} active={false} />
        </View>

        {/* 4. Stats row (3 columns) */}
        <View
          style={{
            width: contentWidth,
            alignSelf: 'center',
            flexDirection: 'row',
            justifyContent: 'space-between',
            borderRadius: u(layout.statsCardRadius),
            borderWidth: 1,
            borderColor: CARD_BORDER,
            backgroundColor: '#ffffff',
            paddingVertical: u(20),
            marginBottom: u(16),
          }}
        >
          {[0, 1, 2].map((i) => (
            <View
              key={`stat-${i}`}
              style={{
                width: u(layout.statColumnWidth),
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FyngoShimmerBone
                width={u(32)}
                height={u(22)}
                borderRadius={u(4)}
                style={{ marginBottom: u(8) }}
              />
              <FyngoShimmerBone
                width="70%"
                height={u(10)}
                borderRadius={u(4)}
              />
            </View>
          ))}
        </View>

        {/* 5. Journey card */}
        <View
          style={{
            width: contentWidth,
            alignSelf: 'center',
            borderRadius: u(layout.journeyCardRadius),
            borderWidth: 1,
            borderColor: CARD_BORDER,
            backgroundColor: BONE_SOFT,
            paddingHorizontal: u(16),
            paddingTop: u(18),
            paddingBottom: u(16),
            marginBottom: u(16),
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: u(14),
            }}
          >
            <FyngoShimmerBone
              width="45%"
              height={u(14)}
              borderRadius={u(4)}
            />
            <FyngoShimmerBone
              width="28%"
              height={u(12)}
              borderRadius={u(4)}
            />
          </View>

          {/* 7 day circles */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingHorizontal: u(4),
              marginBottom: u(14),
            }}
          >
            {Array.from({ length: 7 }).map((_, i) => {
              const isToday = i === 3;
              const size = isToday ? u(layout.todayCircleSize) : u(layout.dayCircleSize);
              return (
                <View
                  key={`day-${i}`}
                  style={{
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: i < 3 ? BONE_BASE : BONE_SOFT,
                    borderWidth: isToday ? 2 : 0,
                    borderColor: CARD_BORDER,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                />
              );
            })}
          </View>

          {/* Legend */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              gap: u(24),
            }}
          >
            {[0, 1, 2].map((i) => (
              <View
                key={`legend-${i}`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: u(6),
                }}
              >
                <View
                  style={{
                    width: u(layout.legendDotSize),
                    height: u(layout.legendDotSize),
                    borderRadius: u(layout.legendDotSize / 2),
                    backgroundColor: BONE_BASE,
                  }}
                />
                <FyngoShimmerBone
                  width={u(48)}
                  height={u(10)}
                  borderRadius={u(4)}
                />
              </View>
            ))}
          </View>
        </View>

        {/* 6. Content list rows (history placeholder) */}
        <View
          style={{
            width: contentWidth,
            alignSelf: 'center',
            marginBottom: u(24),
          }}
        >
          <FyngoShimmerBone
            width="40%"
            height={u(14)}
            borderRadius={u(4)}
            style={{ marginBottom: u(14) }}
          />
          {[0, 1, 2].map((i) => (
            <View
              key={`row-${i}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                borderRadius: u(layout.historyItemRadius),
                borderWidth: 1,
                borderColor: BONE_BASE,
                backgroundColor: '#ffffff',
                paddingHorizontal: u(14),
                paddingVertical: u(14),
                marginBottom: u(layout.historyItemGap),
              }}
            >
              <FyngoShimmerBone
                width={u(layout.historyIconSize)}
                height={u(layout.historyIconSize)}
                borderRadius={u(layout.historyIconSize / 2)}
                style={{ marginRight: u(12) }}
              />
              <View style={{ flex: 1 }}>
                <FyngoShimmerBone
                  width="55%"
                  height={u(12)}
                  borderRadius={u(4)}
                  style={{ marginBottom: u(8) }}
                />
                <FyngoShimmerBone
                  width="40%"
                  height={u(10)}
                  borderRadius={u(4)}
                />
              </View>
              <FyngoShimmerBone
                width={u(48)}
                height={u(12)}
                borderRadius={u(4)}
              />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/** Match the real screen's status bar styling. */
function StatusBarPlaceholder() {
  return (
    <StatusBar
      barStyle="dark-content"
      backgroundColor="transparent"
      translucent
    />
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: FIGMA_COLORS.screenBg,
  },
});
