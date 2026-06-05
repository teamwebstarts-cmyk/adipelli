import SearchIcon from '../../assets/icons/home scree/Vector-1.svg';

export const SELECT_ON_MAP_DEFAULT_ADDRESS = '14 Victoria Rd, Nottingham, UK';

/** Figma 517:3619–3622 — marker rings exported as PNG (not SVG). */
export const SELECT_ON_MAP_MARKER_ASSETS = {
  ringOuter: require('../../assets/images/select-on-map/marker/ring-outer.png'),
  ringMid: require('../../assets/images/select-on-map/marker/ring-mid.png'),
  ringInner: require('../../assets/images/select-on-map/marker/ring-inner.png'),
  dot: require('../../assets/images/select-on-map/marker/dot.png'),
} as const;

export const SELECT_ON_MAP_ASSETS = {
  mapFallback: require('../../assets/images/select-on-map/map-background.png'),
} as const;

export const SELECT_ON_MAP_ICONS = {
  search: SearchIcon,
} as const;

/** Figma 517:3590 — Select Location (map picker) frame 428×926. */
export const SELECT_ON_MAP_LAYOUT = {
  frameWidth: 428,
  frameHeight: 926,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  searchHeight: 60,
  searchRadius: 13,
  searchBorder: '#dddddd',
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

export type SelectOnMapPlace = {
  id: string;
  title: string;
  subtitle: string;
  latitude: number;
  longitude: number;
};

/** Default map center — Nottingham, UK (matches app address copy). */
export const SELECT_ON_MAP_DEFAULT_REGION = {
  latitude: 52.9478,
  longitude: -1.1525,
  latitudeDelta: 0.045,
  longitudeDelta: 0.045,
} as const;

/** Mock searchable places — pans map when user picks a result. */
export const SELECT_ON_MAP_PLACES: SelectOnMapPlace[] = [
  { id: 'victoria-rd', title: 'Victoria Road', subtitle: 'Nottingham, UK', latitude: 52.9478, longitude: -1.1525 },
  { id: 'wheeler-st', title: 'Wheeler Street', subtitle: 'Nottingham, UK', latitude: 52.9552, longitude: -1.1458 },
  { id: 'market-sq', title: 'Market Square', subtitle: 'Nottingham City Centre, UK', latitude: 52.9536, longitude: -1.1505 },
  { id: 'station-st', title: 'Station Street', subtitle: 'Nottingham, UK', latitude: 52.9471, longitude: -1.1462 },
  { id: 'mansfield-rd', title: 'Mansfield Road', subtitle: 'Nottingham, UK', latitude: 52.9621, longitude: -1.1584 },
  { id: 'hucknall-rd', title: 'Hucknall Road', subtitle: 'Nottingham, UK', latitude: 52.9712, longitude: -1.1621 },
  { id: 'beeston', title: 'Beeston', subtitle: 'Nottinghamshire, UK', latitude: 52.928, longitude: -1.2148 },
  { id: 'west-bridgford', title: 'West Bridgford', subtitle: 'Nottinghamshire, UK', latitude: 52.932, longitude: -1.127 },
  { id: 'arboretum', title: 'Nottingham Arboretum', subtitle: 'Waverley St, Nottingham', latitude: 52.9598, longitude: -1.1542 },
  { id: 'victoria-centre', title: 'Victoria Centre', subtitle: 'Milton St, Nottingham', latitude: 52.9564, longitude: -1.1478 },
  { id: 'rock-city', title: 'Rock City', subtitle: 'Talbot St, Nottingham', latitude: 52.9555, longitude: -1.1512 },
  { id: 'lenton', title: 'Lenton', subtitle: 'Nottingham, UK', latitude: 52.9462, longitude: -1.1784 },
  { id: 'sneinton', title: 'Sneinton', subtitle: 'Nottingham, UK', latitude: 52.9518, longitude: -1.1342 },
  { id: 'mapperley', title: 'Mapperley', subtitle: 'Nottingham, UK', latitude: 52.9842, longitude: -1.1218 },
  { id: 'clifton', title: 'Clifton', subtitle: 'Nottingham, UK', latitude: 52.9084, longitude: -1.1782 },
  { id: 'arnold', title: 'Arnold', subtitle: 'Nottinghamshire, UK', latitude: 53.0021, longitude: -1.1274 },
  { id: 'carlton', title: 'Carlton', subtitle: 'Nottingham, UK', latitude: 52.9662, longitude: -1.0812 },
  { id: 'bulwell', title: 'Bulwell', subtitle: 'Nottingham, UK', latitude: 53.0012, longitude: -1.1978 },
  { id: 'woodthorpe', title: 'Woodthorpe Grange Park', subtitle: 'Nottingham, UK', latitude: 52.9784, longitude: -1.1682 },
  { id: 'queens-medical', title: 'Queens Medical Centre', subtitle: 'Derby Rd, Nottingham', latitude: 52.9424, longitude: -1.1842 },
];

/** Light muted style — close to Figma map artwork. */
export const SELECT_ON_MAP_LIGHT_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#f5f5f5' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#f5f5f5' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#e0e0e0' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#e8e8e8' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#eeeeee' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];
