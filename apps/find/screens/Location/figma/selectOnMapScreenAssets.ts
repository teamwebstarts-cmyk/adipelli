import { USER_LOCATION_MAP_MARKER } from './userLocationMapMarkerAssets';

export const SELECT_ON_MAP_MARKER_ICON = USER_LOCATION_MAP_MARKER.icon;

export const SELECT_ON_MAP_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  /** Figma user-location pulse — rings + centre dot; see userLocationMapMarkerAssets */
  markerSize: USER_LOCATION_MAP_MARKER.figmaSize,
  confirmBottom: 72.71,
} as const;

export const SELECT_ON_MAP_COPY = {
  title: 'Select Location',
  searchPlaceholder: 'search for area, street name...',
  confirmLabel: 'confirm location',
} as const;

export const SELECT_ON_MAP_LIGHT_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#f5f5f5' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#f5f5f5' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#e0e0e0' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#e8e8e8' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#eeeeee' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
] as const;
