/**
 * Coffee Streak Enrollment card — Find app.
 *
 * One card per enrolled store, rendered inside the "Coffee Streak"
 * enrollments list screen.
 *
 * Card layout (Figma reference):
 *   ┌───────────────────────────────────────────────────────┐
 *   │  [storeIcon]  Store Name                              │
 *   │              Day 6 In Ready                           │
 *   │              Buy coffee or tea, then scan             │
 *   │              today's receipt.                         │
 *   │                                                       │
 *   │  View Stores >                            [ ●3/5 ● ]  │
 *   └───────────────────────────────────────────────────────┘
 *
 * The right-side "3/5" indicator is a dark-brown filled circle
 * (`#63270B`) wrapped by a white background ring and an orange
 * progress arc (`#FE5200`). The arc length is
 * `completedDays / streakLength` of the full circumference, starting at
 * the 12-o'clock position. Drawn with `react-native-svg`'s `Circle` +
 * `strokeDasharray` + rotation transform.
 */
import React, { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import StoreBadgeIcon from '@/assets/icons/trending-product/store-icon.svg';
import type { ICoffeeStreakEnrollment } from '@adipeli/shared-types/src/coffeeStreakEnrollment';
import { FIGMA_FONT } from '@/theme/fonts';
import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';

import { COFFEE_STREAK_ENROLLMENTS_LAYOUT } from './coffeeStreakEnrollmentsAssets';

type ScaleFn = (n: number) => number;

export type CoffeeStreakEnrollmentCardProps = {
  u: ScaleFn;
  enrollment: ICoffeeStreakEnrollment;
  /**
   * Called when the user taps "View Stores >". The card doesn't navigate
   * itself — the screen wires the navigation, mirroring how
   * `StoreDealProductCard` works.
   */
  onViewStore?: (storeId: string) => void;
  style?: StyleProp<ViewStyle>;
};

export function CoffeeStreakEnrollmentCard({
  u,
  enrollment,
  onViewStore,
  style,
}: CoffeeStreakEnrollmentCardProps) {
  const L = COFFEE_STREAK_ENROLLMENTS_LAYOUT;
  const {
    storeName,
    completedDays,
    streakLength,
    storeId,
  } = enrollment;

  const percent = useMemo(() => {
    if (streakLength <= 0) return 0;
    return Math.max(0, Math.min(1, completedDays / streakLength));
  }, [completedDays, streakLength]);

  return (
    <ProductCardShadowShell
      u={u}
      borderRadius={L.cardRadius}
      shadowBackgroundColor={L.cardBg}
      style={{
        width: u(L.contentWidth),
        marginBottom: u(L.cardGap),
      }}
    >
      <View
        accessibilityRole="summary"
        accessibilityLabel={`${storeName}, Day ${completedDays} of ${streakLength}`}
        style={[
          styles.cardSurface,
          {
            width: '100%',
            borderRadius: u(L.cardRadius),
            borderColor: L.cardBorderColor,
            backgroundColor: L.cardBg,
            paddingHorizontal: u(L.cardPaddingX),
            paddingVertical: u(L.cardPaddingY),
          },
          style,
        ]}
      >
        <View style={styles.row}>
          <View style={styles.textColumn}>
            {/* Store name row */}
            <View style={styles.storeRow}>
              <StoreBadgeIcon
                width={u(L.cardStoreIconSize)}
                height={u(L.cardStoreIconSize)}
                color={L.cardStoreIconColor}
              />
              <Text
                numberOfLines={1}
                style={{
                  marginLeft: u(6),
                  fontFamily: FIGMA_FONT.medium,
                  fontSize: u(L.cardStoreNameSize),
                  lineHeight: u(L.cardStoreNameSize + 4),
                  color: L.cardStoreNameColor,
                }}
              >
                {storeName}
              </Text>
            </View>

            {/* Day progress title — keep the literal copy from Figma. */}
            <Text
              style={{
                marginTop: u(8),
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(L.cardTitleSize),
                lineHeight: u(L.cardTitleSize + 4),
                color: L.cardTitleColor,
              }}
            >
              {`Day ${completedDays} In Ready`}
            </Text>

            {/* Body line — keep exact copy. */}
            <Text
              style={{
                marginTop: u(6),
                fontFamily: FIGMA_FONT.regular,
                fontSize: u(L.cardBodySize),
                lineHeight: u(L.cardBodySize + 6),
                color: L.cardBodyColor,
              }}
            >
              Buy coffee or tea, then scan today's receipt.
            </Text>

            {/* Footer row: View Stores link (date removed per design update) */}
            <View style={[styles.footerRow, { marginTop: u(10) }]}>
              <Pressable
                onPress={() => onViewStore?.(storeId)}
                accessibilityRole="link"
                accessibilityLabel={`View ${storeName} details`}
                hitSlop={6}
              >
                <Text
                  style={{
                    fontFamily: FIGMA_FONT.semibold,
                    fontSize: u(L.cardBodySize),
                    lineHeight: u(L.cardBodySize + 4),
                    color: L.viewStoresColor,
                    textDecorationLine: 'underline',
                  }}
                >
                  View Stores &gt;
                </Text>
              </Pressable>
            </View>
          </View>

          <ProgressArc
            u={u}
            percent={percent}
            label={`${completedDays}/${streakLength}`}
          />
        </View>
      </View>
    </ProductCardShadowShell>
  );
}

/**
 * Streak progress indicator.
 *
 * Renders the dynamic version of `streak-progress-arc.svg` from Figma:
 *   - White full-circle background ring
 *   - Orange progress arc (length = percent of the circumference)
 *   - Dark-brown (#63270B) inner circle
 *   - "3/5" text in white centered inside
 *
 * The SVG viewBox is 78×78 with the circle centered at (38.41, 38.41)
 * and an inner radius of 28.52. The white ring and orange arc use a
 * radius of ~37.5 (centered on the 39,39 viewBox) at stroke-width 3,
 * matching the static Figma design.
 */
function ProgressArc({
  u,
  percent,
  label,
}: {
  u: ScaleFn;
  percent: number;
  label: string;
}) {
  const L = COFFEE_STREAK_ENROLLMENTS_LAYOUT;
  const size = L.progressCircleSize;
  const stroke = L.progressArcStrokeWidth;

  // Figma viewBox is 78×78 with the ring centered at (39, 39) and the
  // outer stroke radius at (76.5 − 39) = 37.5. We keep the same ratio.
  const svgSize = 78;
  const cx = 39;
  const cy = 39;
  const outerRadius = 37.5;
  const innerRadius = 28.5168;
  const innerCenter = 38.4089;

  // Scale the SVG by `size / svgSize` so the rendered indicator matches
  // the same logical 78×78 coordinate space.
  const scale = size / svgSize;
  const scaledCx = cx * scale;
  const scaledCy = cy * scale;
  const scaledOuterR = outerRadius * scale;
  const scaledInnerR = innerRadius * scale;
  const scaledStroke = stroke * scale;

  const circumference = 2 * Math.PI * scaledOuterR;
  const dash = circumference * percent;
  const gap = circumference - dash;

  return (
    <View
      style={{
        width: u(size),
        height: u(size),
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityLabel={`Streak progress ${label}`}
    >
      <Svg
        width={u(size)}
        height={u(size)}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {/* Rotate -90° so the arc starts at 12-o'clock and grows clockwise. */}
        <G rotation={-90} originX={scaledCx} originY={scaledCy}>
          {/* White background ring — full circle, always visible. */}
          <Circle
            cx={scaledCx}
            cy={scaledCy}
            r={scaledOuterR}
            stroke={L.progressArcBg}
            strokeWidth={scaledStroke}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Orange progress arc — length controlled by strokeDasharray. */}
          <Circle
            cx={scaledCx}
            cy={scaledCy}
            r={scaledOuterR}
            stroke={L.progressArcColor}
            strokeWidth={scaledStroke}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${dash} ${gap}`}
          />
        </G>
        {/* Dark-brown inner circle — sits on top of the rings. */}
        <Circle
          cx={innerCenter * scale}
          cy={innerCenter * scale}
          r={scaledInnerR}
          fill={L.progressCircleBg}
        />
      </Svg>

      {/* "3/5" label — centered inside the dark-brown circle. */}
      <Text
        style={{
          color: L.progressTextColor,
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.progressTextSize),
          lineHeight: u(L.progressTextSize + 4),
        }}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cardSurface: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textColumn: {
    flex: 1,
    paddingRight: 12,
  },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
