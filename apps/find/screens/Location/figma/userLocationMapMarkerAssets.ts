import UserLocationPulseIcon from '@/assets/icons/select-on-map/location-picker-marker.svg';

/**
 * Canonical user-location map marker — orange concentric pulse rings + #FE5200 centre dot.
 *
 * SVG source: assets/icons/select-on-map/location-picker-marker.svg
 * MapView Marker view: avoid — use native Circle rings (see VIEW_ON_MAP_LAYOUT.userPulseRingRadiiMeters).
 * Screen overlay (Select Location pin): USER_LOCATION_MAP_MARKER.icon SVG
 *
 * Reuse on every screen that shows "where the user is" on a map (Select Location,
 * View on Map, Route Navigation, etc.). Do not swap for the OS blue dot or a plain dot.
 */
export const USER_LOCATION_MAP_MARKER = {
  icon: UserLocationPulseIcon,
  figmaSize: 90,
} as const;
