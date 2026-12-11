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
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import StoreBadgeIcon from '@/assets/icons/trending_product/store_icon.svg';
import type { ICoffeeStreakEnrollment } from '@adipeli/shared-types/src/coffeeStreakEnrollment';
import { FIGMA_FONT } from '@/theme/fonts';
import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';

import { COFFEE_STREAK_ENROLLMENTS_LAYOUT } from './coffeeStreakEnrollmentsAssets';

type ScaleFn = (n: number) => number;

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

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

  // Defensive defaults: the backend can occasionally omit `completedDays`
  // or `streakLength` for an enrollment (e.g. just-created rows before
  // the first scan). Without these fallbacks the card renders
  // "Day undefined In Ready" and the progress arc crashes — guard
  // against both so the row still looks reasonable.
  const safeCompletedDays = Number.isFinite(completedDays) ? completedDays : 0;
  const safeStreakLength =
    Number.isFinite(streakLength) && streakLength > 0 ? streakLength : 1;

  const percent = useMemo(() => {
    return Math.max(0, Math.min(1, safeCompletedDays / safeStreakLength));
  }, [safeCompletedDays, safeStreakLength]);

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
        accessibilityLabel={`${storeName}, Day ${safeCompletedDays} of ${safeStreakLength}`}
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
                  flexShrink: 1,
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
              {`Day ${safeCompletedDays} In Ready`}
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

          <View style={{ flexShrink: 0, marginLeft: u(4) }}>
            <ProgressArc
              u={u}
              percent={percent}
              label={`${safeCompletedDays}/${safeStreakLength}`}
            />
          </View>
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

  // Figma viewBox is 78×78. We center every visual element on (cx, cy)
  // so the white ring, the orange arc, the brown inner circle, and the
  // "0/1" label all share the exact same center point.
  const cx = 39;
  const cy = 39;
  const outerRadius = 37.5;
  const innerRadius = 28.5168;
  const strokeWidth = L.progressArcStrokeWidth;

  // `circumference` is computed in the viewBox coordinate space; the
  // SVG's own `width`/`height` props handle the scaling to screen
  // pixels, so we don't need to multiply by `size / 78` ourselves.
  const circumference = 2 * Math.PI * outerRadius;
  // For an empty streak (`percent === 0`) we skip rendering the orange
  // arc entirely — otherwise `strokeLinecap="round"` would draw a tiny
  // round dot at the start position (12-o'clock after the rotation).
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
        viewBox="0 0 78 78"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        {/* Rotate -90° so the arc starts at 12-o'clock and grows clockwise.
            `originX`/`originY` for `react-native-svg` rotation are in the
            viewBox coordinate space, so we use the raw `cx, cy` (39, 39). */}
        <G rotation={-90} originX={cx} originY={cy}>
          {/* White background ring — full circle, always visible. */}
          <Circle
            cx={cx}
            cy={cy}
            r={outerRadius}
            stroke={L.progressArcBg}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Orange progress arc — length controlled by strokeDasharray.
              Skip when there's no progress so an empty streak doesn't
              show a stray orange dot from the round linecap. */}
          {percent > 0 ? (
            <Circle
              cx={cx}
              cy={cy}
              r={outerRadius}
              stroke={L.progressArcColor}
              strokeWidth={strokeWidth}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={`${dash} ${gap}`}
            />
          ) : null}
        </G>
        {/* Dark-brown inner circle — sits on top of the rings. */}
        <Circle
          cx={cx}
          cy={cy}
          r={innerRadius}
          fill={L.progressCircleBg}
        />
      </Svg>

      {/* "0/1" label — centered inside the dark-brown circle. The parent
          View uses alignItems/justifyContent=center. We deliberately set
          `lineHeight === fontSize` (no extra leading) so the Text's
          bounding box matches the glyph height — otherwise the extra
          line-height padding makes the glyph drift off-center inside
          the brown disc. */}
      <Text
        style={{
          color: L.progressTextColor,
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.progressTextSize),
          lineHeight: u(L.progressTextSize),
          textAlign: 'center',
          includeFontPadding: false,
          textAlignVertical: 'center',
          ...androidFont,
        }}
        numberOfLines={1}
        allowFontScaling={false}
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
    minWidth: 0,
    paddingRight: 12,
  },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
