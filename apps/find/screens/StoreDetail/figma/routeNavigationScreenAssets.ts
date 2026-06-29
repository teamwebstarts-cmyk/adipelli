import BackBgIcon from '../../../assets/icons/store-details/back-bg.svg';
import BackArrowIcon from '../../../assets/icons/store-details/icon-back-arrow.svg';
import RecenterIcon from '../../../assets/icons/route-navigation/icon-recenter.svg';
import ThenTurnIcon from '../../../assets/icons/route-navigation/icon-then-turn.svg';
import LiveLocationIcon from '../../../assets/icons/route-navigation/icon-live-location.svg';
import SearchRadiusIcon from '../../../assets/icons/route-navigation/icon-search-radius.svg';

import {
  ROUTE_OVERVIEW_MODAL_COPY,
  ROUTE_OVERVIEW_MODAL_ICONS,
} from './routeOverviewModalAssets';

const ROUTE_NAVIGATION_FALLBACK_MAP = require('../../../assets/images/select-on-map/map-background.png');

const ROUTE_NAVIGATION_DEFAULT_REGION = {
  latitude: 22.9802424,
  longitude: 76.0340977,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
} as const;

export const ROUTE_NAVIGATION_ASSETS = {
  mapFallback: ROUTE_NAVIGATION_FALLBACK_MAP,
} as const;

export const ROUTE_NAVIGATION_ICONS = {
  ...ROUTE_OVERVIEW_MODAL_ICONS,
  backBg: BackBgIcon,
  backArrow: BackArrowIcon,
  thenTurn: ThenTurnIcon,
  recenter: RecenterIcon,
  liveLocation: LiveLocationIcon,
  searchRadius: SearchRadiusIcon,
} as const;

/** Default Google tiles — custom light style washed out on first paint. */
export const ROUTE_NAVIGATION_MAP_STYLE = undefined;

export { ROUTE_NAVIGATION_DEFAULT_REGION };

/** Figma 521:4565 — turn-by-turn navigation map. */
export const ROUTE_NAVIGATION_LAYOUT = {
  frameWidth: 428,
  frameHeight: 926,
  contentPadX: 9.67,
  headerTopGap: 10,
  liveHeaderTopGap: 4,
  primaryCardGap: 4,
  primaryCardWidth: 410,
  primaryCardHeight: 88,
  primaryCardRadius: 20,
  primaryGradientFrom: '#ffffff',
  primaryGradientTo: '#ffdec8',
  backButtonSize: 35,
  backButtonRadius: 10,
  backButtonLeft: 27,
  backIconWidth: 7,
  backIconHeight: 12,
  instructionTitleSize: 26,
  instructionTitleColor: '#101010',
  instructionSubtitleSize: 14,
  instructionTextLeft: 81,
  secondaryCardWidth: 410,
  secondaryCardHeight: 57.651,
  secondaryCardRadius: 15,
  secondaryGradientFrom: '#ffffff',
  secondaryGradientTo: '#ffdec8',
  secondaryTextSize: 16,
  secondaryTextColor: '#101010',
  thenTurnIconWidth: 13,
  thenTurnIconHeight: 16,
  liveLocationSize: 52,
  userMarkerSize: 52,
  routeStartDotSize: 18,
  searchRadiusSize: 337,
  recenterWidth: 186.429,
  recenterHeight: 60,
  recenterRadius: 13,
  recenterLeft: 9.68,
  recenterGapAboveSheet: 14,
  recenterIconSize: 29,
  bottomSheetWidth: 410,
  bottomSheetHeight: 162.816,
  bottomSheetRadius: 20,
  bottomSheetBorder: '#ffebdd',
  bottomSheetBottom: 10,
  sheetHandleWidth: 60,
  sheetHandleHeight: 5,
  sheetHandleColor: '#d9d9d9',
  statsWidth: 380,
  statsHeight: 82,
  statsRadius: 10,
  statsBorder: '#e4e4e4',
  statsIconSize: 51.082,
  statsIconRadius: 10,
  statsIconBorder: '#ededed',
  statsLabelSize: 12,
  statsValueSize: 16,
  statsTextColor: '#000000',
  compactHeaderMinHeight: 72,
  compactHeaderRadius: 16,
  tripBarBottom: 10,
  tripBarHeight: 88,
  tripBarRadius: 16,
  recenterChipHeight: 44,
  /** Live nav compact bottom bar (Maps-style) */
  liveTripAccent: '#FE5200',
  liveTripBarHeight: 68,
} as const;

export const ROUTE_NAVIGATION_COPY = {
  primaryTitle: 'Head to destination',
  primarySubtitle: 'Follow the route',
  secondaryPrefix: 'Then',
  secondaryAction: 'Follow the highlighted route',
  recenter: 'Re-centre',
  estimatedTimeLabel: 'Estimated Time:',
  remainingLabel: 'Remaining:',
  estimatedTime: ROUTE_OVERVIEW_MODAL_COPY.totalTime,
  remainingDistance: ROUTE_OVERVIEW_MODAL_COPY.totalDistance,
} as const;
