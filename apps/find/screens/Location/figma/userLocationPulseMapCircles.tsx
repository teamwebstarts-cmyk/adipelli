import React, { useMemo } from 'react';
import { Circle } from 'react-native-maps';

import {
  VIEW_ON_MAP_LAYOUT,
  viewOnMapRadiiForZoom,
  type ViewOnMapZoomRadii,
} from './viewOnMapScreenAssets';

type MapCoord = { latitude: number; longitude: number };

type Props = {
  center: MapCoord;
  /** Pinch-zoom latitudeDelta — pulse scales so it stays visible. */
  latitudeDelta?: number;
  /** Precomputed radii (optional). */
  radii?: ViewOnMapZoomRadii;
  zIndex?: number;
};

/** Orange user-location pulse on any map — native Circle (no Android ¼ wedge). */
export function UserLocationPulseMapCircles({
  center,
  latitudeDelta,
  radii,
  zIndex = 5,
}: Props) {
  const resolved = useMemo(
    () =>
      radii ??
      viewOnMapRadiiForZoom(
        latitudeDelta ?? VIEW_ON_MAP_LAYOUT.defaultMapLatitudeDelta,
      ),
    [latitudeDelta, radii],
  );

  return (
    <>
      {resolved.pulseRingRadiiMeters.map((radius, index) => (
        <Circle
          key={`user-pulse-${index}`}
          center={center}
          radius={radius}
          fillColor="rgba(254, 82, 0, 0.24)"
          strokeWidth={0}
          zIndex={zIndex}
        />
      ))}
      <Circle
        center={center}
        radius={resolved.pulseDotRadiusMeters}
        fillColor="#FE5200"
        strokeColor="#FFFFFF"
        strokeWidth={2}
        zIndex={zIndex + 1}
      />
    </>
  );
}
