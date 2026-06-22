import type { HomeStoreCardData } from '@/screens/Dashboard/figma/homeStoreCardAssets';

import CenterGlowIcon from '@/assets/icons/view-on-map/center-glow.svg';
import MapRadiusBoundaryIcon from '@/assets/icons/view-on-map/map-radius-boundary.svg';

export type ViewOnMapStore = HomeStoreCardData & {
  latitude: number;
  longitude: number;
  category?: string;
  categories?: string[];
};

export const VIEW_ON_MAP_ICONS = {
  centerGlow: CenterGlowIcon,
  radiusBoundary: MapRadiusBoundaryIcon,
} as const;

export const VIEW_ON_MAP_LAYOUT = {
  frameWidth: 428,
  centerGlowSize: 89.149,
  radiusBoundarySize: 336.89,
} as const;

export const VIEW_ON_MAP_COPY = {
  title: 'Stations Nearby',
  noStores: 'No stations found nearby',
  recenterAria: 'Recenter on your location',
  backAria: 'Go back',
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
