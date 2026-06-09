import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';

import { RouteStatsRow } from './routeOverviewModalFigmaUi';
import type { RouteNavigationSession } from './routeNavigationData';
import {
  ROUTE_NAVIGATION_ICONS,
  ROUTE_NAVIGATION_LAYOUT,
} from './routeNavigationScreenAssets';

type ScaleProps = { u: (n: number) => number; sx: number };

export function NavigationLiveLocationMarker({ u }: ScaleProps) {
  const LiveLocation = ROUTE_NAVIGATION_ICONS.liveLocation;
  const size = u(ROUTE_NAVIGATION_LAYOUT.liveLocationSize);
  return <LiveLocation width={size} height={size} />;
}

export function NavigationSearchRadiusOverlay({ u }: ScaleProps) {
  const SearchRadius = ROUTE_NAVIGATION_ICONS.searchRadius;
  const size = u(ROUTE_NAVIGATION_LAYOUT.searchRadiusSize);
  return <SearchRadius width={size} height={size} />;
}

export function NavigationPrimaryInstructionCard({
  u,
  screenWidth,
  topInset,
  session,
  onBack,
}: ScaleProps & {
  screenWidth: number;
  topInset: number;
  session: RouteNavigationSession;
  onBack?: () => void;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const cardWidth = u(L.primaryCardWidth);
  const cardLeft = (screenWidth - cardWidth) / 2;
  const cardTop = topInset + u(L.headerTopGap);
  const BackBg = ROUTE_NAVIGATION_ICONS.backBg;
  const BackArrow = ROUTE_NAVIGATION_ICONS.backArrow;

  return (
    <View
      style={{
        position: 'absolute',
        left: cardLeft,
        top: cardTop,
        width: cardWidth,
        height: u(L.primaryCardHeight),
        borderRadius: u(L.primaryCardRadius),
        overflow: 'hidden',
        zIndex: 4,
      }}
    >
      <LinearGradient
        colors={[L.primaryGradientFrom, L.primaryGradientTo]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={({ pressed }) => [
          {
            position: 'absolute',
            left: u(L.backButtonLeft),
            top: u(18),
            opacity: pressed ? 0.88 : 1,
          },
        ]}
      >
        <BackBg width={u(L.backButtonSize)} height={u(L.backButtonSize)} />
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <BackArrow width={u(L.backIconWidth)} height={u(L.backIconHeight)} />
        </View>
      </Pressable>

      <View style={{ marginLeft: u(L.instructionTextLeft), marginTop: u(24) }}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.instructionTitleSize),
            lineHeight: u(33),
            color: L.instructionTitleColor,
            textTransform: 'capitalize',
          }}
        >
          {session.primaryTitle}
        </Text>
        <Text
          style={{
            marginTop: u(4),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.instructionSubtitleSize),
            lineHeight: u(33),
            color: L.instructionTitleColor,
            textTransform: 'capitalize',
          }}
        >
          {session.primaryDistance}
        </Text>
      </View>
    </View>
  );
}

export function NavigationSecondaryInstructionCard({
  u,
  screenWidth,
  topInset,
  session,
}: ScaleProps & {
  screenWidth: number;
  topInset: number;
  session: RouteNavigationSession;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const cardWidth = u(L.secondaryCardWidth);
  const cardLeft = (screenWidth - cardWidth) / 2;
  const cardTop =
    topInset +
    u(L.headerTopGap) +
    u(L.primaryCardHeight) +
    u(L.primaryCardGap);
  const ThenTurn = ROUTE_NAVIGATION_ICONS.thenTurn;

  return (
    <View
      style={{
        position: 'absolute',
        left: cardLeft,
        top: cardTop,
        width: cardWidth,
        height: u(L.secondaryCardHeight),
        borderRadius: u(L.secondaryCardRadius),
        overflow: 'hidden',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: u(27),
        zIndex: 4,
      }}
    >
      <LinearGradient
        colors={[L.secondaryGradientFrom, L.secondaryGradientTo]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      <Text
        style={{
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(L.secondaryTextSize),
          color: L.secondaryTextColor,
          textTransform: 'capitalize',
        }}
      >
        {session.secondaryPrefix}
      </Text>

      <ThenTurn
        width={u(L.thenTurnIconWidth)}
        height={u(L.thenTurnIconHeight)}
        style={{ marginLeft: u(8) }}
      />

      <Text
        style={{
          flex: 1,
          textAlign: 'right',
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(L.secondaryTextSize),
          color: L.secondaryTextColor,
          textTransform: 'capitalize',
        }}
      >
        {session.secondaryAction}
      </Text>
    </View>
  );
}

export function NavigationRecenterButton({
  u,
  bottomInset,
  onPress,
}: ScaleProps & {
  bottomInset: number;
  onPress?: () => void;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const RecenterIcon = ROUTE_NAVIGATION_ICONS.recenter;
  const bottomOffset =
    bottomInset +
    u(L.bottomSheetBottom) +
    u(L.bottomSheetHeight) +
    u(L.recenterGapAboveSheet);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Re-centre map"
      style={({ pressed }) => [
        styles.recenter,
        {
          left: u(L.recenterLeft),
          bottom: bottomOffset,
          width: u(L.recenterWidth),
          height: u(L.recenterHeight),
          borderRadius: u(L.recenterRadius),
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          lineHeight: u(23),
          color: '#ffffff',
          textTransform: 'uppercase',
          letterSpacing: u(1),
        }}
      >
        Re-centre
      </Text>
      <RecenterIcon
        width={u(L.recenterIconSize)}
        height={u(L.recenterIconSize)}
        style={{ marginLeft: u(10) }}
      />
    </Pressable>
  );
}

export function NavigationBottomSheet({
  u,
  sx,
  screenWidth,
  bottomInset,
  session,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  session: RouteNavigationSession;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const sheetWidth = u(L.bottomSheetWidth);
  const sheetLeft = (screenWidth - sheetWidth) / 2;

  return (
    <View
      style={{
        position: 'absolute',
        left: sheetLeft,
        bottom: u(L.bottomSheetBottom) + bottomInset,
        width: sheetWidth,
        height: u(L.bottomSheetHeight),
        borderRadius: u(L.bottomSheetRadius),
        borderWidth: 1,
        borderColor: L.bottomSheetBorder,
        backgroundColor: '#ffffff',
        alignItems: 'center',
        paddingTop: u(18),
        zIndex: 3,
      }}
    >
      <View
        style={{
          width: u(L.sheetHandleWidth),
          height: u(L.sheetHandleHeight),
          borderRadius: u(100),
          backgroundColor: L.sheetHandleColor,
          marginBottom: u(12),
        }}
      />

      <RouteStatsRow
        u={u}
        sx={sx}
        width={L.statsWidth}
        timeLabel="Estimated Time:"
        distanceLabel="Remaining:"
        timeValue={session.estimatedTime}
        distanceValue={session.remainingDistance}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  recenter: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fe5200',
    zIndex: 3,
  },
});
