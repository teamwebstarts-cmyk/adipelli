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
  /** ~337pt Figma ring at default zoom (0.035 delta) — native Circle avoids marker wedge clipping */
  visualRadiusMeters: 1800,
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
