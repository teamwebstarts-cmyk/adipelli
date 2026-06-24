import React from 'react';
import { StyleSheet, View } from 'react-native';

import { SELECT_ON_MAP_LAYOUT, SELECT_ON_MAP_MARKER_ICON } from './selectOnMapScreenAssets';

export function SelectOnMapMarker({ u }: { u: (n: number) => number }) {
  const Marker = SELECT_ON_MAP_MARKER_ICON;
  const size = u(SELECT_ON_MAP_LAYOUT.markerSize);

  return (
    <View
      style={[styles.markerRoot, { width: size, height: size }]}
      pointerEvents="none"
      accessibilityLabel="Map location pin"
    >
      <Marker width={size} height={size} />
    </View>
  );
}

const styles = StyleSheet.create({
  markerRoot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
