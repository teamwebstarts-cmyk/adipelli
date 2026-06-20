import LocationPinGrayIcon from '@/assets/icons/view-on-map/location-pin-gray.svg';
import MapActionFilterIcon from '@/assets/icons/view-on-map/map-action-filter.svg';
import MapActionLocateIcon from '@/assets/icons/view-on-map/map-action-locate.svg';
import MapCenterGlowIcon from '@/assets/icons/view-on-map/center-glow.svg';
import MapMarkerGasIcon from '@/assets/icons/view-on-map/map-marker-gas-station.svg';
import MapMarkerStoreIcon from '@/assets/icons/view-on-map/map-marker-store.svg';
import MapRadiusBoundaryIcon from '@/assets/icons/view-on-map/map-radius-boundary.svg';

import type { HomeStoreCardData } from '@/screens/Dashboard/figma/homeStoreCardAssets';
import { SELECT_ON_MAP_LIGHT_STYLE } from './selectOnMapScreenAssets';

export const VIEW_ON_MAP_DEFAULT_ADDRESS = 'Choose your location';

export const VIEW_ON_MAP_ASSETS = {
  mapFallback: require('@/assets/images/view-on-map/map-background.png'),
} as const;

export const VIEW_ON_MAP_ICONS = {
  locationPin: LocationPinGrayIcon,
  centerGlow: MapCenterGlowIcon,
  radiusBoundary: MapRadiusBoundaryIcon,
  actionLocate: MapActionLocateIcon,
  actionFilter: MapActionFilterIcon,
  storeMarkerRetail: MapMarkerStoreIcon,
  storeMarkerGas: MapMarkerGasIcon,
} as const;

export const VIEW_ON_MAP_MARKER_SIZE = {
  width: 31,
  height: 37,
} as const;

export const VIEW_ON_MAP_LOCATION_PILL = {
  width: 221.933,
  height: 50,
  top: 87.1,
  left: 21.5,
  radius: 100,
  iconLeft: 18.08,
  iconWidth: 13.33,
  iconHeight: 16.667,
  textLeft: 45.5,
  textSize: 14,
  textColor: '#191818',
  lineHeight: 1.25,
} as const;

export const VIEW_ON_MAP_LAYOUT = {
  frameWidth: 428,
  frameHeight: 926,
  locationPillTop: VIEW_ON_MAP_LOCATION_PILL.top,
  locationPillLeft: VIEW_ON_MAP_LOCATION_PILL.left,
  actionButtonsLeft: 301.5,
  actionButtonsWidth: 110,
  actionButtonsHeight: 50,
  actionButtonSize: 50,
  actionButtonGap: 9.5,
  centerGlowSize: 89.149,
  radiusBoundarySize: 336.89,
  /** API fetch radius — matches Dashboard nearby stores. */
  fetchRadiusMeters: 100_000,
  carouselHeight: 117,
  cardGap: 7.12,
  cardPaddingLeft: 21.5,
  carouselBottomInset: 24,
  sideActionsRight: 21.5,
  sideActionsBottom: 118,
  sideActionsWidth: 50,
  sideActionsHeight: 100,
  sideActionsRadius: 25,
  storeMarkerWidth: VIEW_ON_MAP_MARKER_SIZE.width,
  storeMarkerHeight: VIEW_ON_MAP_MARKER_SIZE.height,
} as const;

export const VIEW_ON_MAP_DEFAULT_REGION = {
  latitude: 22.7196,
  longitude: 75.8577,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
} as const;

export const VIEW_ON_MAP_MAP_STYLE = SELECT_ON_MAP_LIGHT_STYLE;

export type ViewOnMapStore = HomeStoreCardData & {
  latitude: number;
  longitude: number;
  category?: string;
  categories?: string[];
};
