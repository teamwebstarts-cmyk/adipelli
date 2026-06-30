import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { FyngoSearchBar } from '@/components/search';
import { SEARCH_BAR_ICONS } from '@/components/search/searchBarAssets';
import { ProductCardShadowShell } from '@/components/common/ProductCardShadowShell';
import { PRODUCT_CARD_LAYOUT } from '@/components/product/productCardAssets';
import { FIGMA_FONT } from '@/theme/fonts';
import { UserLocationPulseGraphic } from '@/screens/Location/figma/viewOnMapFigmaUi';
import {
  VIEW_ON_MAP_ICONS,
  VIEW_ON_MAP_LAYOUT,
} from '@/screens/Location/figma/viewOnMapScreenAssets';

import type { RouteNavigationSession } from '../routeNavigationData';
import type { RouteTravelMode } from './routeOverviewModalAssets';
import { RouteStatsRow } from './routeOverviewModalFigmaUi';
import {
  ROUTE_NAVIGATION_ICONS,
  ROUTE_NAVIGATION_LAYOUT,
} from './routeNavigationScreenAssets';

type ScaleProps = { u: (n: number) => number; sx?: number };

export function NavigationLiveLocationMarker({ u }: ScaleProps) {
  return <NavigationUserLocationMarker u={u} />;
}

/** @deprecated On-map use UserLocationPulseMapCircles — Marker child wedges on Android. */
export function NavigationUserLocationMarker({ u }: ScaleProps) {
  const size = u(ROUTE_NAVIGATION_LAYOUT.userMarkerSize);
  return (
    <View style={{ width: size, height: size }} collapsable={false} accessibilityLabel="Your location">
      <UserLocationPulseGraphic size={size} />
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

/** Compact top bar — back, title, optional search (route preview). */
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
  onSearchPress,
  previewMode,
}: ScaleProps & {
  screenWidth: number;
  topInset: number;
  destinationLabel?: string;
  instruction: string;
  distanceToManeuver: string;
  tripEta: string;
  statusHint?: string | null;
  onBack?: () => void;
  onSearchPress?: () => void;
  previewMode?: boolean;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const pad = u(L.contentPadX);
  const width = screenWidth - pad * 2;
  const BackBg = ROUTE_NAVIGATION_ICONS.backBg;
  const BackArrow = ROUTE_NAVIGATION_ICONS.backArrow;
  const SearchIcon = SEARCH_BAR_ICONS.search;
  const titleSize = previewMode ? u(18) : u(L.instructionTitleSize);
  const shellInset = u(10);
  const cardBorder = {
    borderWidth: PRODUCT_CARD_LAYOUT.borderWidth,
    borderColor: PRODUCT_CARD_LAYOUT.borderColor,
    backgroundColor: PRODUCT_CARD_LAYOUT.background,
  };

  return (
    <View
      style={{
        position: 'absolute',
        left: pad - shellInset,
        top: topInset + u(L.headerTopGap) - shellInset,
        width: width + shellInset * 2,
        zIndex: 4,
      }}
    >
      <ProductCardShadowShell
        u={u}
        borderRadius={L.compactHeaderRadius}
        contentStyle={{
          minHeight: u(L.compactHeaderMinHeight),
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: u(10),
          paddingHorizontal: u(10),
          ...cardBorder,
        }}
      >
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1, marginRight: u(8) })}
      >
        <BackBg width={u(L.backButtonSize)} height={u(L.backButtonSize)} />
        <View style={{ ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' }}>
          <BackArrow width={u(L.backIconWidth)} height={u(L.backIconHeight)} />
        </View>
      </Pressable>

      <View style={{ flex: 1, marginRight: onSearchPress ? u(8) : 0 }}>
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
          numberOfLines={1}
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: titleSize,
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
          {statusHint ?? `Distance: ${distanceToManeuver} · Time: ${tripEta}`}
        </Text>
      </View>

      {onSearchPress ? (
        <Pressable
          onPress={onSearchPress}
          accessibilityRole="button"
          accessibilityLabel="Search starting point"
          style={({ pressed }) => ({
            width: u(36),
            height: u(36),
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.88 : 1,
          })}
        >
          <SearchIcon width={u(18)} height={u(18)} />
        </Pressable>
      ) : null}
      </ProductCardShadowShell>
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
  const tripBarBlock = u(8) + u(L.tripBarHeight);
  const bottom = bottomInset + tripBarBlock + u(10);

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
  const cardTop = topInset + u(L.liveHeaderTopGap);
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
        minHeight: u(L.primaryCardHeight),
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

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: u(12),
          paddingRight: u(14),
          paddingVertical: u(12),
          minHeight: u(L.primaryCardHeight),
        }}
      >
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Exit navigation"
          style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
        >
          <View style={{ width: u(L.backButtonSize), height: u(L.backButtonSize) }}>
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
          </View>
        </Pressable>

        <View style={{ flex: 1, marginLeft: u(12), justifyContent: 'center' }}>
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.instructionTitleSize),
              lineHeight: u(30),
              color: L.instructionTitleColor,
              textTransform: 'capitalize',
            }}
            numberOfLines={2}
          >
            {instructionText}
          </Text>
          <Text
            style={{
              marginTop: u(2),
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.instructionSubtitleSize),
              lineHeight: u(20),
              color: L.instructionTitleColor,
            }}
            numberOfLines={1}
          >
            {distanceText}
          </Text>
        </View>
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
    topInset + u(L.liveHeaderTopGap) + u(L.primaryCardHeight) + u(L.primaryCardGap);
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
}: ScaleProps & {
  bottomInset: number;
  onPress?: () => void;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const RecenterIcon = ROUTE_NAVIGATION_ICONS.recenter;
  const bottomOffset = bottomInset + u(L.liveTripBarHeight) + u(12);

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
  const bottomOffset = bottomInset + u(L.liveTripBarHeight) + u(12);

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

/** Compact Maps-style trip bar — Fyngo orange theme. */
export function NavigationBottomSheet({
  u,
  bottomInset,
  session,
  onExit,
}: ScaleProps & {
  bottomInset: number;
  session: RouteNavigationSession;
  onExit?: () => void;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const barHeight = u(L.liveTripBarHeight);

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingBottom: bottomInset,
        backgroundColor: '#ffffff',
        borderTopLeftRadius: u(16),
        borderTopRightRadius: u(16),
        borderTopWidth: 1,
        borderColor: '#ffe6d5',
        shadowColor: '#221B3F',
        shadowOpacity: 0.08,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: -4 },
        elevation: 8,
        zIndex: 3,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: barHeight,
          paddingHorizontal: u(12),
        }}
      >
        <Pressable
          onPress={onExit}
          accessibilityRole="button"
          accessibilityLabel="Exit navigation"
          style={({ pressed }) => ({
            width: u(40),
            height: u(40),
            borderRadius: u(20),
            borderWidth: 1,
            borderColor: '#ffe6d5',
            backgroundColor: '#fefefe',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.88 : 1,
          })}
        >
          <Text style={{ color: '#101010', fontSize: u(18), fontWeight: '600' }}>✕</Text>
        </Pressable>

        <View style={{ flex: 1, marginHorizontal: u(12) }}>
          <Text
            numberOfLines={1}
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(20),
              color: L.liveTripAccent,
            }}
          >
            {session.estimatedTime}
          </Text>
          <Text
            numberOfLines={1}
            style={{
              marginTop: u(2),
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(13),
              color: '#666666',
            }}
          >
            {session.remainingDistance} remaining
          </Text>
        </View>
      </View>
    </View>
  );
}

type OriginSearchResult = { id: string; title: string; subtitle: string };

export type PreviewSheetMode = 'compact' | 'search';

function PreviewModeChips({
  u,
  travelMode,
  vehicleDuration,
  walkingDuration,
  onModePress,
}: ScaleProps & {
  travelMode: RouteTravelMode;
  vehicleDuration: string;
  walkingDuration: string;
  onModePress: (mode: RouteTravelMode) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: u(10) }}>
      {(['vehicle', 'walking'] as const).map((mode) => {
        const active = travelMode === mode;
        const label = mode === 'vehicle' ? 'Vehicle' : 'Walking';
        const duration = mode === 'vehicle' ? vehicleDuration : walkingDuration;
        return (
          <Pressable
            key={mode}
            onPress={() => onModePress(mode)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => ({
              flex: 1,
              borderRadius: u(10),
              borderWidth: 1,
              borderColor: active ? '#fe5200' : '#e4e4e4',
              backgroundColor: active ? '#fff5f0' : '#ffffff',
              paddingVertical: u(10),
              alignItems: 'center',
              opacity: pressed ? 0.9 : 1,
            })}
          >
            <Text
              style={{
                fontFamily: FIGMA_FONT.medium,
                fontSize: u(13),
                color: active ? '#fe5200' : '#666666',
              }}
            >
              {label}
            </Text>
            <Text
              style={{
                marginTop: u(2),
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(14),
                color: active ? '#fe5200' : '#333333',
              }}
            >
              {duration}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Small bottom bar — modes + Start (map stays visible). */
export function NavigationPreviewCompactBar({
  u,
  screenWidth,
  bottomInset,
  travelMode,
  vehicleDuration,
  walkingDuration,
  startingLive,
  canStart,
  onModePress,
  onStart,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  travelMode: RouteTravelMode;
  vehicleDuration: string;
  walkingDuration: string;
  startingLive?: boolean;
  canStart: boolean;
  onModePress: (mode: RouteTravelMode) => void;
  onStart: () => void;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const sheetWidth = u(L.bottomSheetWidth);
  const sheetLeft = (screenWidth - sheetWidth) / 2;
  const shellInset = u(10);
  const cardBorder = {
    borderWidth: PRODUCT_CARD_LAYOUT.borderWidth,
    borderColor: PRODUCT_CARD_LAYOUT.borderColor,
    backgroundColor: PRODUCT_CARD_LAYOUT.background,
  };

  return (
    <View
      style={{
        position: 'absolute',
        left: sheetLeft - shellInset,
        bottom: bottomInset + u(8) - shellInset,
        width: sheetWidth + shellInset * 2,
        zIndex: 3,
      }}
    >
      <ProductCardShadowShell
        u={u}
        borderRadius={L.bottomSheetRadius}
        contentStyle={{
          paddingHorizontal: u(16),
          paddingTop: u(12),
          paddingBottom: u(14),
          ...cardBorder,
        }}
      >
      <PreviewModeChips
        u={u}
        travelMode={travelMode}
        vehicleDuration={vehicleDuration}
        walkingDuration={walkingDuration}
        onModePress={onModePress}
      />
      <Pressable
        onPress={onStart}
        disabled={startingLive || !canStart}
        accessibilityRole="button"
        accessibilityLabel="Start navigation"
        style={({ pressed }) => ({
          marginTop: u(12),
          height: u(52),
          borderRadius: u(13),
          backgroundColor: '#fe5200',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: startingLive || !canStart ? 0.5 : pressed ? 0.92 : 1,
        })}
      >
        {startingLive ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text
            style={{
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(15),
              color: '#ffffff',
              textTransform: 'uppercase',
              letterSpacing: u(1),
            }}
          >
            Start navigation
          </Text>
        )}
      </Pressable>
      </ProductCardShadowShell>
    </View>
  );
}

/** Search panel — sits directly below the top header card (route preview). */
export function NavigationPreviewSearchPanel({
  u,
  screenWidth,
  topInset,
  originLabel,
  originQuery,
  onOriginQueryChange,
  originResults,
  onSelectOrigin,
  onClose,
}: ScaleProps & {
  screenWidth: number;
  topInset: number;
  originLabel: string;
  originQuery: string;
  onOriginQueryChange: (text: string) => void;
  originResults: OriginSearchResult[];
  onSelectOrigin: (id: string) => void;
  onClose: () => void;
}) {
  const L = ROUTE_NAVIGATION_LAYOUT;
  const pad = u(L.contentPadX);
  const width = screenWidth - pad * 2;
  const shellInset = u(10);
  const cardBorder = {
    borderWidth: PRODUCT_CARD_LAYOUT.borderWidth,
    borderColor: PRODUCT_CARD_LAYOUT.borderColor,
    backgroundColor: PRODUCT_CARD_LAYOUT.background,
  };
  const panelTop =
    topInset + u(L.headerTopGap) + u(L.compactHeaderMinHeight) + u(20) + u(8) - shellInset;

  return (
    <>
      <Pressable
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          zIndex: 3,
          backgroundColor: 'rgba(0,0,0,0.12)',
        }}
        onPress={onClose}
        accessibilityLabel="Close search"
      />
      <View
        style={{
          position: 'absolute',
          left: pad - shellInset,
          top: panelTop,
          width: width + shellInset * 2,
          zIndex: 5,
        }}
      >
        <ProductCardShadowShell
          u={u}
          borderRadius={L.compactHeaderRadius}
          contentStyle={{
            paddingHorizontal: u(12),
            paddingTop: u(10),
            paddingBottom: u(12),
            ...cardBorder,
          }}
        >
          {originLabel ? (
            <Text
              numberOfLines={1}
              style={{
                marginBottom: u(8),
                fontFamily: FIGMA_FONT.regular,
                fontSize: u(12),
                color: '#666666',
              }}
            >
              Starting from {originLabel}
            </Text>
          ) : null}
          <FyngoSearchBar
            u={u}
            value={originQuery}
            onChangeText={onOriginQueryChange}
            placeholder="starting from area, street..."
            marginBottom={0}
            autoFocus
          />
          {originResults.length > 0 ? (
            <View
              style={{
                marginTop: u(8),
                borderWidth: 1,
                borderColor: '#ffe6d5',
                borderRadius: u(12),
                overflow: 'hidden',
              }}
            >
              {originResults.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => onSelectOrigin(item.id)}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    paddingHorizontal: u(12),
                    paddingVertical: u(10),
                    backgroundColor: pressed ? '#fff5f0' : '#ffffff',
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: '#f0f0f0',
                  })}
                >
                  <Text
                    numberOfLines={1}
                    style={{ fontFamily: FIGMA_FONT.semibold, fontSize: u(14), color: '#101010' }}
                  >
                    {item.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: FIGMA_FONT.regular,
                      fontSize: u(12),
                      color: '#888888',
                      marginTop: u(2),
                    }}
                  >
                    {item.subtitle}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </ProductCardShadowShell>
      </View>
    </>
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
