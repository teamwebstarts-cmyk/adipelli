import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import type { HomeStoreCardVariant } from './homeStoreCardAssets';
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

/** Locate-me (left) + filter (right) — split hit targets over Figma artwork. */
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
        style={[styles.actionCircle, { width: size, height: size, borderRadius: size / 2 }]}
      >
        <ViewOnMapLocateIcon u={u} />
      </Pressable>

      <Pressable
        onPress={onFilterPress}
        accessibilityRole="button"
        accessibilityLabel="Open filters"
        style={[styles.actionCircle, { width: size, height: size, borderRadius: size / 2 }]}
      >
        <ViewOnMapFilterIcon u={u} />
      </Pressable>
    </View>
  );
}

function ViewOnMapLocateIcon({ u }: ScaleProps) {
  return (
    <View style={{ width: u(22), height: u(22), alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: u(18),
          height: u(18),
          borderRadius: u(9),
          borderWidth: u(1.5),
          borderColor: '#999999',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: u(6),
            height: u(6),
            borderRadius: u(3),
            backgroundColor: '#999999',
          }}
        />
      </View>
    </View>
  );
}

function ViewOnMapFilterIcon({ u }: ScaleProps) {
  const bar = { width: u(16), height: u(2), borderRadius: u(1), backgroundColor: '#999999' };
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', gap: u(5) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(3) }}>
        <View style={bar} />
        <View style={{ width: u(6), height: u(6), borderRadius: u(3), backgroundColor: '#999999' }} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(3) }}>
        <View style={bar} />
        <View style={{ width: u(6), height: u(6), borderRadius: u(3), backgroundColor: '#999999' }} />
      </View>
    </View>
  );
}

export function ViewOnMapCenterGlow({ u }: ScaleProps) {
  const CenterGlow = VIEW_ON_MAP_ICONS.centerGlow;
  const size = u(VIEW_ON_MAP_LAYOUT.centerGlowSize);
  return <CenterGlow width={size} height={size} />;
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

/** Refresh + more options — bottom-right floating pill. */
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
  actionCircle: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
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
