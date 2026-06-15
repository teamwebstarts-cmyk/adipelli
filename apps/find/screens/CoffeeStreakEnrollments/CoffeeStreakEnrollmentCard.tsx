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
 * The "3/5" indicator on the right is a 75×75 dark-brown circle
 * (`#63270B`) wrapped by an orange progress arc (`#FE5200`). The arc
 * length is `completedDays / streakLength` of the full circumference,
 * starting at the 12-o'clock position. Drawn with `react-native-svg`'s
 * `Circle` + `strokeDasharray` + rotation transform.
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
import { PRODUCT_CARD_SHADOW } from '@/components/product/productCardAssets';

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
    lastReceiptDate,
    storeId,
  } = enrollment;

  const percent = useMemo(() => {
    if (streakLength <= 0) return 0;
    return Math.max(0, Math.min(1, completedDays / streakLength));
  }, [completedDays, streakLength]);

  return (
    <View
      accessibilityRole="summary"
      accessibilityLabel={`${storeName}, Day ${completedDays} of ${streakLength}`}
      style={[
        styles.card,
        PRODUCT_CARD_SHADOW,
        {
          width: u(L.contentWidth),
          borderRadius: u(L.cardRadius),
          borderColor: L.cardBorderColor,
          backgroundColor: L.cardBg,
          paddingHorizontal: u(L.cardPaddingX),
          paddingVertical: u(L.cardPaddingY),
          marginBottom: u(L.cardGap),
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

          {/* Footer row: View Stores + (optional) last receipt date */}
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
            {lastReceiptDate ? (
              <Text
                style={{
                  fontFamily: FIGMA_FONT.regular,
                  fontSize: u(L.cardBodySize - 1),
                  lineHeight: u(L.cardBodySize + 2),
                  color: '#9a9a9a',
                }}
              >
                {formatLastReceiptDate(lastReceiptDate)}
              </Text>
            ) : null}
          </View>
        </View>

        <ProgressCircle u={u} percent={percent} label={`${completedDays}/${streakLength}`} />
      </View>
    </View>
  );
}

function ProgressCircle({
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
  // Padding inside the dark-brown circle so the orange arc sits just
  // outside the visible edge but still inside the same bounding box.
  const inset = stroke;
  const radius = (size - inset * 2) / 2;
  const circumference = 2 * Math.PI * radius;

  // 0..1 progress → strokeDasharray that fills the right amount of the
  // circle. We use a 0..circumference dash + a 0..circumference gap.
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
        // Rotate -90° so the arc starts at 12-o'clock and grows clockwise.
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <G rotation={-90} originX={u(size) / 2} originY={u(size) / 2}>
          {/* Background ring (faint) so the indicator reads as a complete
             dial even when progress is 0. */}
          <Circle
            cx={u(size) / 2}
            cy={u(size) / 2}
            r={u(radius)}
            stroke={L.progressArcBg}
            strokeWidth={u(stroke)}
            fill="none"
          />
          <Circle
            cx={u(size) / 2}
            cy={u(size) / 2}
            r={u(radius)}
            stroke={L.progressArcColor}
            strokeWidth={u(stroke)}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${u(dash)} ${u(gap)}`}
          />
        </G>
      </Svg>

      {/* Dark-brown filled circle, slightly inset so the arc sits on
         the visible outer rim. */}
      <View
        style={{
          width: u(size - stroke * 2),
          height: u(size - stroke * 2),
          borderRadius: u((size - stroke * 2) / 2),
          backgroundColor: L.progressCircleBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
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
    </View>
  );
}

function formatLastReceiptDate(iso: string): string {
  // Defensive: just show whatever the server gave us if we can't parse.
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

const styles = StyleSheet.create({
  card: {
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
