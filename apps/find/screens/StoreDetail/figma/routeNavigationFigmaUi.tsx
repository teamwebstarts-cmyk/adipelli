import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FIGMA_FONT } from '@/theme/fonts';
import { ViewOnMapUserCenterGraphic } from '@/screens/Location/figma/viewOnMapFigmaUi';
import {
  VIEW_ON_MAP_ICONS,
  VIEW_ON_MAP_LAYOUT,
} from '@/screens/Location/figma/viewOnMapScreenAssets';

import type { RouteNavigationSession } from '../routeNavigationData';
import { RouteStatsRow } from './routeOverviewModalFigmaUi';
import {
  ROUTE_NAVIGATION_ICONS,
  ROUTE_NAVIGATION_LAYOUT,
} from './routeNavigationScreenAssets';

type ScaleProps = { u: (n: number) => number; sx?: number };

export function NavigationLiveLocationMarker({ u }: ScaleProps) {
  return <NavigationUserLocationMarker u={u} />;
}

/** Orange pulsing dot — same graphic as View on Map user centre. */
export function NavigationUserLocationMarker({ u }: ScaleProps) {
  const size = u(ROUTE_NAVIGATION_LAYOUT.userMarkerSize);
  const pulse = useRef(new Animated.Value(0.28)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.55,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.28,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const pulseSize = size * 1.35;
  const pulseOffset = (size - pulseSize) / 2;

  return (
    <View style={{ width: size, height: size }} collapsable={false} accessibilityLabel="Your location">
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: pulseOffset,
          left: pulseOffset,
          width: pulseSize,
          height: pulseSize,
          borderRadius: pulseSize / 2,
          backgroundColor: '#FE5200',
          opacity: pulse,
        }}
      />
      <ViewOnMapUserCenterGraphic size={size} />
    </View>
  );
}

/** Store destination pin — same icon as View on Map. */
export function NavigationDestinationStoreMarker({ u }: ScaleProps) {
  const StoreIcon = VIEW_ON_MAP_ICONS.markerStore;
  const size = u(VIEW_ON_MAP_LAYOUT.storeMarkerSize);
  return (
    <View collapsable={false} accessibilityLabel="Store destination">
      <StoreIcon width={size} height={size} />
    </View>
  );
}

/** @deprecated use NavigationUserLocationMarker */
export function NavigationRouteStartMarker({ u }: ScaleProps) {
  return <NavigationUserLocationMarker u={u} />;
}

/** Compact top bar — back, next turn, distance to maneuver. */
export function NavigationCompactHeader({
  u,
  screenWidth,
  topInset,
  destinationLabel,
  instruction,
  distanceToManeuver,
  tripEta,
  statusHint,
  onBack,
}: ScaleProps & {
  screenWidth: number;
  topInset: number;
  destinationLabel?: string;
  instruction: string;
  distanceToManeuver: string;
  tripEta: string;
  statusHint?: string | null;
  onBack?: () => void;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const pad = u(L.contentPadX);
  const width = screenWidth - pad * 2;
  const BackBg = ROUTE_NAVIGATION_ICONS.backBg;
  const BackArrow = ROUTE_NAVIGATION_ICONS.backArrow;

  return (
    <View
      style={{
        position: 'absolute',
        left: pad,
        top: topInset + u(L.headerTopGap),
        width,
        minHeight: u(L.compactHeaderMinHeight),
        borderRadius: u(L.compactHeaderRadius),
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#ffe6d5',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: u(10),
        paddingHorizontal: u(10),
        zIndex: 4,
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
      }}
    >
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1, marginRight: u(10) })}
      >
        <BackBg width={u(L.backButtonSize)} height={u(L.backButtonSize)} />
        <View style={{ ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' }}>
          <BackArrow width={u(L.backIconWidth)} height={u(L.backIconHeight)} />
        </View>
      </Pressable>

      <View style={{ flex: 1 }}>
        {destinationLabel ? (
          <Text
            numberOfLines={1}
            style={{
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(11),
              color: '#888888',
              textTransform: 'uppercase',
              letterSpacing: 0.6,
            }}
          >
            {destinationLabel}
          </Text>
        ) : null}
        <Text
          numberOfLines={2}
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.instructionTitleSize),
            lineHeight: u(22),
            color: L.instructionTitleColor,
          }}
        >
          {instruction}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            marginTop: u(2),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.instructionSubtitleSize),
            color: statusHint ? '#fe5200' : '#575757',
          }}
        >
          {statusHint ?? `${distanceToManeuver} · ${tripEta} total`}
        </Text>
      </View>
    </View>
  );
}

/** Slim bottom trip summary. */
export function NavigationTripBar({
  u,
  sx,
  screenWidth,
  bottomInset,
  estimatedTime,
  remainingDistance,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  estimatedTime: string;
  remainingDistance: string;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const pad = u(L.contentPadX);
  const width = screenWidth - pad * 2;

  return (
    <View
      style={{
        position: 'absolute',
        left: pad,
        bottom: bottomInset + u(L.tripBarBottom),
        width,
        height: u(L.tripBarHeight),
        borderRadius: u(L.tripBarRadius),
        borderWidth: 1,
        borderColor: L.bottomSheetBorder,
        backgroundColor: '#ffffff',
        justifyContent: 'center',
        zIndex: 3,
        shadowColor: '#000',
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 3,
      }}
    >
      <RouteStatsRow
        u={u}
        sx={sx ?? 1}
        width={L.statsWidth}
        timeLabel="ETA"
        distanceLabel="Distance"
        timeValue={estimatedTime}
        distanceValue={remainingDistance}
      />
    </View>
  );
}

/** Small re-centre chip — only when user panned away. */
export function NavigationRecenterChip({
  u,
  screenWidth,
  bottomInset,
  onPress,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  onPress?: () => void;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const RecenterIcon = ROUTE_NAVIGATION_ICONS.recenter;
  const bottom =
    bottomInset + u(L.tripBarBottom) + u(L.tripBarHeight) + u(L.recenterGapAboveSheet);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Re-centre map"
      style={({ pressed }) => [
        styles.recenterChip,
        {
          alignSelf: 'center',
          bottom,
          height: u(L.recenterChipHeight),
          borderRadius: u(L.recenterRadius),
          paddingHorizontal: u(16),
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <RecenterIcon width={u(L.recenterIconSize)} height={u(L.recenterIconSize)} />
      <Text
        style={{
          marginLeft: u(8),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(13),
          color: '#fe5200',
        }}
      >
        Re-centre
      </Text>
    </Pressable>
  );
}

export function NavigationSearchRadiusOverlay({ u }: ScaleProps) {
  const SearchRadius = ROUTE_NAVIGATION_ICONS.searchRadius;
  const size = u(ROUTE_NAVIGATION_LAYOUT.searchRadiusSize);
  return <SearchRadius width={size} height={size} />;
}

export function NavigationPrimaryInstructionCard({
  u,
  sx,
  screenWidth,
  topInset,
  session,
  /**
   * Live "distance to the next maneuver" (e.g. "0.3 mi"). When provided it
   * takes precedence over `session.primaryDistance` / `remainingDistance`,
   * so the card shows a step-level cue rather than the overall trip
   * remaining distance.
   */
  primaryDistanceOverride,
  onBack,
}: ScaleProps & {
  screenWidth: number;
  topInset: number;
  session: RouteNavigationSession;
  primaryDistanceOverride?: string;
  onBack?: () => void;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const cardWidth = u(L.primaryCardWidth);
  const cardLeft = (screenWidth - cardWidth) / 2;
  const cardTop = topInset + u(L.headerTopGap);
  const BackBg = ROUTE_NAVIGATION_ICONS.backBg;
  const BackArrow = ROUTE_NAVIGATION_ICONS.backArrow;

  const instructionText = session.primaryInstruction ?? session.primaryTitle;
  const distanceText =
    primaryDistanceOverride ?? session.primaryInstructionDistance ?? session.primaryDistance;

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

      <View style={{ marginLeft: u(L.instructionTextLeft), marginTop: u(24), paddingRight: u(12) }}>
        <Text
          numberOfLines={1}
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(12),
            lineHeight: u(16),
            color: L.instructionTitleColor,
            opacity: 0.65,
            textTransform: 'uppercase',
            letterSpacing: 1,
          }}
        >
          To {session.primaryTitle}
        </Text>
        <Text
          style={{
            marginTop: u(2),
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(L.instructionTitleSize),
            lineHeight: u(33),
            color: L.instructionTitleColor,
            textTransform: 'capitalize',
          }}
          numberOfLines={2}
        >
          {instructionText}
        </Text>
        <Text
          style={{
            marginTop: u(4),
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(L.instructionSubtitleSize),
            lineHeight: u(22),
            color: L.instructionTitleColor,
          }}
          numberOfLines={1}
        >
          {distanceText}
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
    topInset + u(L.headerTopGap) + u(L.primaryCardHeight) + u(L.primaryCardGap);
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
        }}
        numberOfLines={2}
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
  liveTracking = false,
}: ScaleProps & {
  bottomInset: number;
  onPress?: () => void;
  liveTracking?: boolean;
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
      accessibilityState={{ busy: liveTracking }}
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
      <View
        style={[
          styles.liveDot,
          {
            backgroundColor: liveTracking ? '#34D17B' : '#ffffff',
            borderColor: liveTracking ? '#34D17B' : 'rgba(255,255,255,0.7)',
          },
        ]}
      />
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

/** Banner shown when the polyline is the 2-point straight-line fallback. */
export function NavigationFallbackBanner({
  u,
  screenWidth,
  bottomInset,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const bannerWidth = Math.min(u(360), screenWidth - u(32));
  const bannerLeft = (screenWidth - bannerWidth) / 2;
  const bottomOffset =
    bottomInset +
    u(L.bottomSheetBottom) +
    u(L.bottomSheetHeight) +
    u(L.recenterGapAboveSheet) +
    u(L.recenterHeight) +
    u(10);

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: bannerLeft,
        bottom: bottomOffset,
        width: bannerWidth,
        paddingHorizontal: u(14),
        paddingVertical: u(8),
        borderRadius: u(10),
        backgroundColor: 'rgba(20,20,20,0.78)',
        zIndex: 3,
      }}
      accessibilityLabel="Showing straight-line route. Turn-by-turn directions are unavailable."
    >
      <Text
        style={{
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(12),
          lineHeight: u(16),
          color: '#ffffff',
          textAlign: 'center',
        }}
      >
        Showing straight-line route — turn-by-turn directions are unavailable.
      </Text>
    </View>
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
        sx={sx ?? 1}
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
  recenterChip: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#ffe6d5',
    zIndex: 5,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    marginRight: 8,
  },
});
