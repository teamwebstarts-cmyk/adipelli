/**
 * Coffee Streak Enrollments screen skeleton — Find app.
 *
 * Mirrors the layout of the real screen
 * (`apps/find/screens/CoffeeStreakEnrollments/index.tsx`) so the swap
 * from skeleton → content is visually continuous (no layout shift).
 *
 * Top-to-bottom structure:
 *   1. Header bar — back button (square), coin badge (pill)
 *   2. Title placeholder + subtitle placeholder
 *   3. Three card placeholders — each card has a circle on the right
 *      (the dark-brown "3/5" indicator) and two text-line placeholders
 *      on the left (store name, day progress)
 *
 * Reuses `FyngoShimmerBone` for the primitives (same animated gradient
 * sweep as the rest of the app's skeletons). Brand-neutral greys
 * (`#E2E8F0` / `#F1F5F9`) — the real content provides the orange
 * accents and the dark brown circle once it lands.
 *
 * The card dimensions (385×152.24, 16 radius, 75×75 circle on the right)
 * come from the Figma spec provided with the task.
 */
import React from 'react';
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import { FyngoShimmerBone } from './FyngoShimmer';
import {
  COFFEE_STREAK_ENROLLMENTS_LAYOUT,
} from '@/screens/CoffeeStreakEnrollments/coffeeStreakEnrollmentsAssets';

const CARD_BORDER = '#ffecdf';

type ScaleFn = (n: number) => number;

function HeaderBarSkeleton({ u }: { u: ScaleFn }) {
  const L = COFFEE_STREAK_ENROLLMENTS_LAYOUT;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: u(L.headerGapBelow),
      }}
    >
      <FyngoShimmerBone
        width={u(L.backButtonSize)}
        height={u(L.backButtonSize)}
        borderRadius={u(L.backButtonRadius)}
      />
      <FyngoShimmerBone
        width={u(L.coinBadgeWidth)}
        height={u(L.coinBadgeHeight)}
        borderRadius={u(L.coinBadgeRadius)}
      />
    </View>
  );
}

function CardRowSkeleton({ u }: { u: ScaleFn }) {
  const L = COFFEE_STREAK_ENROLLMENTS_LAYOUT;
  const cardHeight = L.cardHeight;
  return (
    <View
      style={{
        width: u(L.contentWidth),
        alignSelf: 'center',
        minHeight: u(cardHeight),
        borderRadius: u(L.cardRadius),
        borderWidth: 1,
        borderColor: CARD_BORDER,
        backgroundColor: '#ffffff',
        paddingHorizontal: u(L.cardPaddingX),
        paddingVertical: u(L.cardPaddingY),
        marginBottom: u(L.cardGap),
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <View style={{ flex: 1, marginRight: u(12) }}>
        {/* Store row: small icon + name */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: u(10),
          }}
        >
          <FyngoShimmerBone
            width={u(L.cardStoreIconSize)}
            height={u(L.cardStoreIconSize)}
            borderRadius={u(3)}
            style={{ marginRight: u(8) }}
          />
          <FyngoShimmerBone
            width="55%"
            height={u(L.cardStoreNameSize)}
            borderRadius={u(4)}
          />
        </View>

        {/* "Day 6 In Ready" line */}
        <FyngoShimmerBone
          width="65%"
          height={u(L.cardTitleSize)}
          borderRadius={u(4)}
          style={{ marginBottom: u(8) }}
        />

        {/* Body line */}
        <FyngoShimmerBone
          width="90%"
          height={u(L.cardBodySize)}
          borderRadius={u(4)}
          style={{ marginBottom: u(4) }}
        />
        <FyngoShimmerBone
          width="70%"
          height={u(L.cardBodySize)}
          borderRadius={u(4)}
          style={{ marginBottom: u(10) }}
        />

        {/* "View Stores >" placeholder */}
        <FyngoShimmerBone
          width={u(L.viewStoresWidth)}
          height={u(L.cardBodySize)}
          borderRadius={u(4)}
        />
      </View>

      {/* Brown circle indicator placeholder */}
      <FyngoShimmerBone
        width={u(L.progressCircleSize)}
        height={u(L.progressCircleSize)}
        borderRadius={u(L.progressCircleSize / 2)}
      />
    </View>
  );
}

/**
 * Full-screen skeleton for the Coffee Streak Enrollments screen.
 * Header + title + 3 card-shaped placeholders.
 */
export function CoffeeStreakEnrollmentsSkeleton() {
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const L = COFFEE_STREAK_ENROLLMENTS_LAYOUT;
  const padX = L.contentPadX;

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingTop: insets.top + u(16),
          paddingBottom: insets.bottom + u(24),
          minHeight: screenWidth * 1.5,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            paddingHorizontal: u(padX),
            marginBottom: u(L.titleBlockMarginBottom),
          }}
        >
          <HeaderBarSkeleton u={u} />

          <FyngoShimmerBone
            width="50%"
            height={u(L.titleSize + 2)}
            borderRadius={u(6)}
            style={{ marginBottom: u(8) }}
          />
          <FyngoShimmerBone
            width="80%"
            height={u(L.subtitleSize)}
            borderRadius={u(4)}
            style={{ marginBottom: u(4) }}
          />
        </View>

        <View>
          {[0, 1, 2].map((i) => (
            <CardRowSkeleton key={`card-${i}`} u={u} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: FIGMA_COLORS.screenBg,
  },
  scroll: {
    flex: 1,
  },
});
