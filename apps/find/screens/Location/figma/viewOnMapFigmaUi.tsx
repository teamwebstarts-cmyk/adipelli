import React from 'react';
import { StyleSheet, View } from 'react-native';

import { USER_LOCATION_MAP_MARKER } from './userLocationMapMarkerAssets';
import { VIEW_ON_MAP_ICONS, VIEW_ON_MAP_LAYOUT } from './viewOnMapScreenAssets';

type ScaleProps = { u: (n: number) => number };

/**
 * User location centre graphic — orange pulse rings + #FE5200 dot.
 * Matches USER_LOCATION_MAP_MARKER.icon; explicit top/left layout for Android MapView snapshots.
 */
export function ViewOnMapUserCenterGraphic({ size }: { size: number }) {
  const mid = size * ((32.1064 * 2) / 90);
  const dot = size * ((6.89331 * 2) / 90);

  // Precompute offsets so each ring is centred inside its parent.
  const midOffset = (size - mid) / 2;
  const dotOffset = (size - dot) / 2;

  return (
    <View
      style={{ width: size, height: size }}
      pointerEvents="none"
    >
      {/* Outer ring — same size as the container, offset 0 */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: 'rgba(254, 82, 0, 0.24)',
          borderWidth: 1.5,
          borderColor: 'rgba(254, 82, 0, 0.5)',
        }}
      />

      {/* Middle ring */}
      <View
        style={{
          position: 'absolute',
          top: midOffset,
          left: midOffset,
          width: mid,
          height: mid,
          borderRadius: mid / 2,
          backgroundColor: 'rgba(254, 82, 0, 0.24)',
          borderWidth: 1.5,
          borderColor: 'rgba(254, 82, 0, 0.6)',
        }}
      />

      {/* Centre dot */}
      <View
        style={{
          position: 'absolute',
          top: dotOffset,
          left: dotOffset,
          width: dot,
          height: dot,
          borderRadius: dot / 2,
          backgroundColor: '#FE5200',
          borderWidth: 2,
          borderColor: '#FFFFFF',
        }}
      />
    </View>
  );
}

/** Alias — import this for any react-native-maps user-location Marker child. */
export const UserLocationPulseGraphic = ViewOnMapUserCenterGraphic;

export function ViewOnMapCenterGlow({ u }: ScaleProps) {
  const size = u(USER_LOCATION_MAP_MARKER.figmaSize);
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      pointerEvents="none"
      accessibilityLabel="Your current location"
    >
      <ViewOnMapUserCenterGraphic size={size} />
    </View>
  );
}

export function ViewOnMapRadiusBoundary({ u }: ScaleProps) {
  const Boundary = VIEW_ON_MAP_ICONS.radiusBoundary;
  const size = u(VIEW_ON_MAP_LAYOUT.radiusBoundarySize);
  return (
    <View
      style={[styles.radiusRoot, { width: size, height: size }]}
      pointerEvents="none"
      accessibilityLabel="Search radius boundary"
    >
      <Boundary width={size} height={size} />
    </View>
  );
}

const styles = StyleSheet.create({
  radiusRoot: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
});
