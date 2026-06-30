import type { HomeStoreCardData } from '@/screens/Dashboard/figma/homeStoreCardAssets';

import CenterGlowIcon from '@/assets/icons/view-on-map/center-glow.svg';
import MapRadiusBoundaryIcon from '@/assets/icons/view-on-map/map-radius-boundary.svg';
import MapMarkerStoreIcon from '@/assets/icons/view-on-map/map-marker-store.svg';
import MapMarkerGasIcon from '@/assets/icons/view-on-map/map-marker-gas-station.svg';
import LocationPinGrayIcon from '@/assets/icons/view-on-map/location-pin-gray.svg';
import MapActionLocateIcon from '@/assets/icons/view-on-map/map-action-locate.svg';
import MapActionFilterIcon from '@/assets/icons/view-on-map/map-action-filter.svg';

export type ViewOnMapStore = HomeStoreCardData & {
  latitude: number;
  longitude: number;
  category?: string;
  categories?: string[];
};

export const VIEW_ON_MAP_ICONS = {
  centerGlow: CenterGlowIcon,
  radiusBoundary: MapRadiusBoundaryIcon,
  markerStore: MapMarkerStoreIcon,
  markerGas: MapMarkerGasIcon,
  locationPin: LocationPinGrayIcon,
  locate: MapActionLocateIcon,
  filter: MapActionFilterIcon,
} as const;

export const VIEW_ON_MAP_LAYOUT = {
  frameWidth: 428,
  centerGlowSize: 90,
  radiusBoundarySize: 336.89,
  storeMarkerSize: 44,
  searchRadiusMeters: 15000,
  /** Default zoom when focusing on user */
  defaultMapLatitudeDelta: 0.035,
  /**
   * Search ring fills this fraction of half the visible map (meters scale with pinch-zoom).
   * Zoom out → larger meter radius → circle stays visible on screen.
   */
  visualRadiusViewportFraction: 0.9,
  /**
   * User pulse outer ring — fraction of half-viewport (scales with pinch-zoom).
   * Figma icon ≈90pt; tuned so pulse stays visible zoomed in or out.
   */
  userPulseOuterViewportFraction: 0.12,
  /** Ring radii relative to outer pulse (location-picker-marker.svg) */
  userPulseRingRadiiRatios: [1, 32.1064 / 44.5745, 18.4729 / 44.5745] as const,
  userPulseDotRatio: 7.39331 / 44.5745,
  /** Equal breathing room below status bar and above home indicator */
  chromeInset: 16,
  backBtnSize: 35,
  backBtnRadius: 10,
  actionBtnSize: 50,
  searchBarHeight: 44,
  /** Visible neighbour-card edge on each side of the store carousel */
  carouselPeek: 32,
  locationSuggestionsMax: 3,
} as const;

const METERS_PER_DEGREE_LAT = 111_320;

export type ViewOnMapZoomRadii = {
  visualRadiusMeters: number;
  pulseRingRadiiMeters: readonly [number, number, number];
  pulseDotRadiusMeters: number;
};

/** Search ring + user pulse both scale with pinch-zoom (stay visible on screen). */
export function viewOnMapRadiiForZoom(latitudeDelta: number): ViewOnMapZoomRadii {
  const safeDelta = Math.max(latitudeDelta, 0.002);
  const halfViewMeters = (safeDelta * METERS_PER_DEGREE_LAT) / 2;
  const visual = halfViewMeters * VIEW_ON_MAP_LAYOUT.visualRadiusViewportFraction;
  const pulseOuter = halfViewMeters * VIEW_ON_MAP_LAYOUT.userPulseOuterViewportFraction;
  const pulseRingRadiiMeters = VIEW_ON_MAP_LAYOUT.userPulseRingRadiiRatios.map((ratio) =>
    Math.max(pulseOuter * ratio, 4),
  ) as [number, number, number];
  const pulseDotRadiusMeters = Math.max(
    pulseOuter * VIEW_ON_MAP_LAYOUT.userPulseDotRatio,
    3,
  );
  return { visualRadiusMeters: visual, pulseRingRadiiMeters, pulseDotRadiusMeters };
}

if (__DEV__) {
  const atDefault = viewOnMapRadiiForZoom(VIEW_ON_MAP_LAYOUT.defaultMapLatitudeDelta);
  console.assert(atDefault.visualRadiusMeters > 1000, '[viewOnMapRadii] default visual');
  console.assert(atDefault.pulseRingRadiiMeters[0] > 50, '[viewOnMapRadii] default pulse');
}

export const VIEW_ON_MAP_COPY = {
  title: 'Stations Nearby',
  noStores: 'No stations found nearby',
  recenterAria: 'Recenter on your location',
  backAria: 'Go back',
  locationPlaceholder: 'Search area or address',
  locationSearching: 'Searching…',
} as const;

export const VIEW_ON_MAP_LIGHT_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#f5f5f5' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#f5f5f5' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#e0e0e0' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#e8e8e8' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#eeeeee' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
] as const;
