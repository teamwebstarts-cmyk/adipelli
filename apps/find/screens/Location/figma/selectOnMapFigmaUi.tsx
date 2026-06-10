import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { SELECT_ON_MAP_LAYOUT, SELECT_ON_MAP_MARKER_ASSETS } from './selectOnMapScreenAssets';

export function SelectOnMapMarker({ u }: { u: (n: number) => number }) {
  const L = SELECT_ON_MAP_LAYOUT;
  const outer = u(L.markerOuterSize);

  return (
    <View
      style={[styles.markerRoot, { width: outer, height: outer }]}
      pointerEvents="none"
      accessibilityLabel="Map location pin"
    >
      <Image
        source={SELECT_ON_MAP_MARKER_ASSETS.ringOuter}
        style={{ position: 'absolute', width: outer, height: outer }}
        resizeMode="contain"
      />
      <Image
        source={SELECT_ON_MAP_MARKER_ASSETS.ringMid}
        style={{ position: 'absolute', width: u(L.markerRing2), height: u(L.markerRing2) }}
        resizeMode="contain"
      />
      <Image
        source={SELECT_ON_MAP_MARKER_ASSETS.ringInner}
        style={{ position: 'absolute', width: u(L.markerRing3), height: u(L.markerRing3) }}
        resizeMode="contain"
      />
      <Image
        source={SELECT_ON_MAP_MARKER_ASSETS.dot}
        style={{ position: 'absolute', width: u(L.markerDot), height: u(L.markerDot) }}
        resizeMode="contain"
        accessibilityLabel="Selected location center"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  markerRoot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
