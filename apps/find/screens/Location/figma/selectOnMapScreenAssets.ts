export const SELECT_ON_MAP_MARKER_ASSETS = {
  ringOuter: require('../../../assets/images/select-on-map/marker/ring-outer.png'),
  ringMid: require('../../../assets/images/select-on-map/marker/ring-mid.png'),
  ringInner: require('../../../assets/images/select-on-map/marker/ring-inner.png'),
  dot: require('../../../assets/images/select-on-map/marker/dot.png'),
} as const;

export const SELECT_ON_MAP_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  markerOuterSize: 89.149,
  markerRing2: 64.213,
  markerRing3: 36.946,
  markerDot: 14.787,
  markerCenterOffsetX: 7,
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
