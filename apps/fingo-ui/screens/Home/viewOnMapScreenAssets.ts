import LocationPinGrayIcon from '../../assets/icons/view on map screen icosn/Layer 2-1.svg';
import MapActionFilterIcon from '../../assets/icons/view on map screen icosn/map-action-filter.svg';
import MapActionLocateIcon from '../../assets/icons/view on map screen icosn/map-action-locate.svg';
import MapCenterGlowIcon from '../../assets/icons/view on map screen icosn/Group 1171278086.svg';
import MapMarkerGasIcon from '../../assets/icons/view on map screen icosn/map-marker-gas-station.svg';
import MapMarkerStoreIcon from '../../assets/icons/view on map screen icosn/map-marker-store.svg';

import type { HomeStoreCardData } from './homeStoreCardAssets';
import { HOME_ASSETS } from './homeScreenAssets';
import {
  SELECT_ON_MAP_DEFAULT_REGION,
  SELECT_ON_MAP_LIGHT_STYLE,
} from './selectOnMapScreenAssets';

export const VIEW_ON_MAP_DEFAULT_ADDRESS = '14 Victoria Rd, Nottingham, UK';

export const VIEW_ON_MAP_ASSETS = {
  mapFallback: require('../../assets/images/view-on-map/map-background.png'),
} as const;

export const VIEW_ON_MAP_ICONS = {
  locationPin: LocationPinGrayIcon,
  centerGlow: MapCenterGlowIcon,
  actionLocate: MapActionLocateIcon,
  actionFilter: MapActionFilterIcon,
  storeMarkerRetail: MapMarkerStoreIcon,
  storeMarkerGas: MapMarkerGasIcon,
} as const;

export const VIEW_ON_MAP_MARKER_SIZE = {
  width: 31,
  height: 37,
} as const;

/** Figma 745:1648 — location pill. */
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

/** Figma 745:1639 — View on Map frame (428×926). */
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
  searchRadiusMeters: 720,
  carouselHeight: 95,
  cardGap: 7.12,
  cardPaddingLeft: 21.5,
  carouselBottomInset: 12,
  sideActionsRight: 21.5,
  sideActionsBottom: 118,
  sideActionsWidth: 50,
  sideActionsHeight: 100,
  sideActionsRadius: 25,
  storeMarkerWidth: VIEW_ON_MAP_MARKER_SIZE.width,
  storeMarkerHeight: VIEW_ON_MAP_MARKER_SIZE.height,
} as const;

export const VIEW_ON_MAP_DEFAULT_REGION = SELECT_ON_MAP_DEFAULT_REGION;
export const VIEW_ON_MAP_MAP_STYLE = SELECT_ON_MAP_LIGHT_STYLE;

export type ViewOnMapStore = HomeStoreCardData & {
  latitude: number;
  longitude: number;
};

/** Stores near default map center — coordinates for live markers. */
export const VIEW_ON_MAP_STORES: ViewOnMapStore[] = [
  {
    id: 'zenvista',
    name: 'Zenvista Store',
    image: HOME_ASSETS.storeZenvistaNew,
    promo: 'Free Coffee',
    status: 'Open',
    rating: '4.8',
    distance: '0.3 mi',
    eta: '9min',
    variant: 'retail-time',
    latitude: 52.9494,
    longitude: -1.1486,
  },
  {
    id: 'texaco',
    name: 'Texaco Gas Station',
    image: HOME_ASSETS.storeTexacoNew,
    promo: 'Free Coffee',
    status: 'Closed',
    rating: '4.8',
    distance: '0.3 mi',
    gasPrice: '2.00',
    variant: 'gas-station',
    latitude: 52.9464,
    longitude: -1.1558,
  },
  {
    id: 'zenvista-inline',
    name: 'Zenvista Store',
    image: HOME_ASSETS.storeRetailInline,
    promo: 'Free Coffee',
    status: 'Open',
    rating: '4.8',
    distance: '0.3 mi',
    variant: 'retail-inline',
    latitude: 52.951,
    longitude: -1.1508,
  },
];
