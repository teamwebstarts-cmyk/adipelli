import React from 'react';
import { View } from 'react-native';

import { VIEW_ON_MAP_ICONS, VIEW_ON_MAP_LAYOUT } from './viewOnMapScreenAssets';

type ScaleProps = { u: (n: number) => number };

export function ViewOnMapCenterGlow({ u }: ScaleProps) {
  const Center = VIEW_ON_MAP_ICONS.centerGlow;
  const size = u(VIEW_ON_MAP_LAYOUT.centerGlowSize);
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      pointerEvents="none"
      accessibilityLabel="Your current location"
    >
      <Center width={size} height={size} />
    </View>
  );
}

export function ViewOnMapRadiusBoundary({ u }: ScaleProps) {
  const Boundary = VIEW_ON_MAP_ICONS.radiusBoundary;
  const size = u(VIEW_ON_MAP_LAYOUT.radiusBoundarySize);
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      pointerEvents="none"
      accessibilityLabel="Search radius boundary"
    >
      <Boundary width={size} height={size} />
    </View>
  );
}
