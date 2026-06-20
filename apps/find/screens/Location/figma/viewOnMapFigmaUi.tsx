import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import type { HomeStoreCardVariant } from '@/screens/Dashboard/figma/homeStoreCardAssets';
import {
  VIEW_ON_MAP_DEFAULT_ADDRESS,
  VIEW_ON_MAP_ICONS,
  VIEW_ON_MAP_LAYOUT,
  VIEW_ON_MAP_LOCATION_PILL,
  VIEW_ON_MAP_MARKER_SIZE,
} from './viewOnMapScreenAssets';

type ScaleProps = { u: (n: number) => number };

export function ViewOnMapLocationPill({
  u,
  address = VIEW_ON_MAP_DEFAULT_ADDRESS,
  onPress,
}: ScaleProps & {
  address?: string;
  onPress?: () => void;
}) {
  const LocationPin = VIEW_ON_MAP_ICONS.locationPin;
  const pill = VIEW_ON_MAP_LOCATION_PILL;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Change location, ${address}`}
      style={[
        styles.locationPill,
        {
          width: u(pill.width),
          height: u(pill.height),
          borderRadius: u(pill.radius),
        },
      ]}
    >
      <LocationPin
        width={u(pill.iconWidth)}
        height={u(pill.iconHeight)}
        style={{ marginLeft: u(pill.iconLeft) }}
      />
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={{
          flex: 1,
          marginLeft: u(pill.textLeft - pill.iconLeft - pill.iconWidth),
          marginRight: u(12),
          fontFamily: FIGMA_FONT.medium,
          fontSize: u(pill.textSize),
          lineHeight: u(pill.textSize * pill.lineHeight),
          color: pill.textColor,
        }}
      >
        {address}
      </Text>
    </Pressable>
  );
}

export function ViewOnMapActionButtons({
  u,
  onLocatePress,
  onFilterPress,
}: ScaleProps & {
  onLocatePress?: () => void;
  onFilterPress?: () => void;
}) {
  const L = VIEW_ON_MAP_LAYOUT;
  const size = u(L.actionButtonSize);
  const LocateIcon = VIEW_ON_MAP_ICONS.actionLocate;
  const FilterIcon = VIEW_ON_MAP_ICONS.actionFilter;

  return (
    <View
      style={{
        width: u(L.actionButtonsWidth),
        height: u(L.actionButtonsHeight),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Pressable
        onPress={onLocatePress}
        accessibilityRole="button"
        accessibilityLabel="Go to my location"
        style={({ pressed }) => [{ opacity: pressed ? 0.88 : 1 }]}
      >
        <LocateIcon width={size} height={size} />
      </Pressable>

      <Pressable
        onPress={onFilterPress}
        accessibilityRole="button"
        accessibilityLabel="Open filters"
        style={({ pressed }) => [{ opacity: pressed ? 0.88 : 1 }]}
      >
        <FilterIcon width={size} height={size} />
      </Pressable>
    </View>
  );
}

export function ViewOnMapCenterGlow({ u }: ScaleProps) {
  const CenterGlow = VIEW_ON_MAP_ICONS.centerGlow;
  const size = u(VIEW_ON_MAP_LAYOUT.centerGlowSize);
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <CenterGlow width={size} height={size} />
    </View>
  );
}

export function ViewOnMapRadiusBoundary({ u }: ScaleProps) {
  const Boundary = VIEW_ON_MAP_ICONS.radiusBoundary;
  const size = u(VIEW_ON_MAP_LAYOUT.radiusBoundarySize);
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Boundary width={size} height={size} />
    </View>
  );
}

export function ViewOnMapStoreMarker({
  u,
  variant,
  selected,
}: ScaleProps & {
  variant: HomeStoreCardVariant;
  selected?: boolean;
}) {
  const isGas = variant === 'gas-station';
  const Icon = isGas ? VIEW_ON_MAP_ICONS.storeMarkerGas : VIEW_ON_MAP_ICONS.storeMarkerRetail;

  return (
    <View
      style={{
        width: u(VIEW_ON_MAP_MARKER_SIZE.width),
        height: u(VIEW_ON_MAP_MARKER_SIZE.height),
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: selected ? 1.12 : 1 }],
      }}
    >
      <Icon width={u(VIEW_ON_MAP_MARKER_SIZE.width)} height={u(VIEW_ON_MAP_MARKER_SIZE.height)} />
    </View>
  );
}

/**
 * Small callout chip shown above a store marker when the user taps it.
 * Displays the store name and a "Get Directions" action.
 *
 * Layout (unscaled Figma units):
 *   chip  ─ 160 × 36 rounded pill, white bg, shadow
 *   stem  ─ 6 × 5 triangle pointing down, centred under chip
 *
 * The chip + stem are rendered ABOVE the marker icon inside the same Marker
 * view so they share one anchor point. The parent must wrap chip + icon in a
 * column with the chip on top.
 */
export function ViewOnMapStoreCallout({
  u,
  name,
  onGetDirections,
}: ScaleProps & {
  name: string;
  onGetDirections: () => void;
}) {
  return (
    <View style={calloutStyles.wrapper} pointerEvents="box-none">
      {/* Pill */}
      <View style={[calloutStyles.pill, { borderRadius: u(20), paddingHorizontal: u(10), paddingVertical: u(7) }]}>
        {/* Store name */}
        <Text
          numberOfLines={1}
          style={[
            calloutStyles.name,
            {
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(11),
              lineHeight: u(14),
              maxWidth: u(88),
            },
          ]}
        >
          {name}
        </Text>

        {/* Divider */}
        <View style={[calloutStyles.divider, { height: u(14), marginHorizontal: u(7) }]} />

        {/* Get Directions button */}
        <Pressable
          onPress={onGetDirections}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Get directions to ${name}`}
          style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }, calloutStyles.dirBtn]}
        >
          <Text
            style={[
              calloutStyles.dirText,
              {
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(10),
                lineHeight: u(14),
              },
            ]}
          >
            Directions
          </Text>
          <Text style={[calloutStyles.arrow, { fontSize: u(11), lineHeight: u(14) }]}>›</Text>
        </Pressable>
      </View>

      {/* Stem triangle pointing down toward the marker icon */}
      <View style={calloutStyles.stem} />
    </View>
  );
}

export function ViewOnMapSideActions({
  u,
  onRefreshPress,
  onMorePress,
}: ScaleProps & {
  onRefreshPress?: () => void;
  onMorePress?: () => void;
}) {
  const L = VIEW_ON_MAP_LAYOUT;
  const btn = u(44);

  return (
    <View
      style={[
        styles.sideActions,
        {
          width: u(L.sideActionsWidth),
          height: u(L.sideActionsHeight),
          borderRadius: u(L.sideActionsRadius),
        },
      ]}
    >
      <Pressable
        onPress={onRefreshPress}
        accessibilityRole="button"
        accessibilityLabel="Refresh stores on map"
        style={[styles.sideActionBtn, { width: btn, height: btn }]}
      >
        <Text style={{ fontSize: u(20), color: '#999999', lineHeight: u(22) }}>↻</Text>
      </Pressable>
      <View style={{ width: u(24), height: 1, backgroundColor: '#f0f0f0' }} />
      <Pressable
        onPress={onMorePress}
        accessibilityRole="button"
        accessibilityLabel="More map options"
        style={[styles.sideActionBtn, { width: btn, height: btn }]}
      >
        <Text style={{ fontSize: u(18), color: '#999999', letterSpacing: u(2), lineHeight: u(20) }}>
          •••
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  sideActions: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  sideActionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const calloutStyles = StyleSheet.create({
  /** Column: pill on top, stem triangle below */
  wrapper: {
    alignItems: 'center',
    // Ensure taps pass through transparent areas to the map
  },
  /** White rounded pill with subtle shadow */
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 6,
  },
  name: {
    color: '#191818',
  },
  /** 1 px vertical divider between name and directions */
  divider: {
    width: 1,
    backgroundColor: '#E8E8E8',
  },
  dirBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  dirText: {
    color: '#FE5200',
  },
  arrow: {
    color: '#FE5200',
    fontWeight: '700',
  },
  /**
   * CSS-triangle trick: zero width/height box with only top-border visible.
   * Creates a small downward-pointing triangle connecting the chip to the pin.
   */
  stem: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#ffffff',
    // Match the pill shadow colour so the stem looks attached
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.10,
    shadowRadius: 2,
    elevation: 2,
  },
});

