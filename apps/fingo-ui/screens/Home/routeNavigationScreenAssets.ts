import BackArrowIcon from '@/assets/icons/store_details/vector_2.svg';
import BackBgIcon from '@/assets/icons/auth/sign_in/icon_back_bg.svg';
import RecenterIcon from '@/assets/icons/route_navigation/icon_recenter.svg';
import ThenTurnIcon from '@/assets/icons/route_navigation/icon_then_turn.svg';
import LiveLocationIcon from '@/assets/icons/route_navigation/icon_live_location.svg';
import SearchRadiusIcon from '@/assets/icons/route_navigation/icon_search_radius.svg';

import {
  ROUTE_OVERVIEW_MODAL_COPY,
  ROUTE_OVERVIEW_MODAL_ICONS,
} from './routeOverviewModalAssets';
import {
  SELECT_ON_MAP_DEFAULT_REGION,
  SELECT_ON_MAP_LIGHT_STYLE,
} from './selectOnMapScreenAssets';
import {
  VIEW_ON_MAP_ASSETS,
  VIEW_ON_MAP_DEFAULT_REGION,
  VIEW_ON_MAP_STORES,
} from './viewOnMapScreenAssets';

export const ROUTE_NAVIGATION_ASSETS = {
  mapFallback: VIEW_ON_MAP_ASSETS.mapFallback,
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

export const ROUTE_NAVIGATION_MAP_STYLE = SELECT_ON_MAP_LIGHT_STYLE;
export const ROUTE_NAVIGATION_DEFAULT_REGION = VIEW_ON_MAP_DEFAULT_REGION;

/** Figma 521:4565 — turn-by-turn navigation map. */
export const ROUTE_NAVIGATION_LAYOUT = {
  frameWidth: 428,
  frameHeight: 926,
  contentPadX: 9.67,
  headerTopGap: 10,
  primaryCardGap: 5,
  primaryCardWidth: 410,
  primaryCardHeight: 107.346,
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
  liveLocationSize: 90,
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
} as const;

export const ROUTE_NAVIGATION_COPY = {
  primaryTitle: 'Head Northwest',
  primarySubtitle: 'In 200m',
  secondaryPrefix: 'Then',
  secondaryAction: 'Turn right in 500 m',
  recenter: 'Re-centre',
  estimatedTimeLabel: 'Estimated Time:',
  remainingLabel: 'Remaining:',
  estimatedTime: ROUTE_OVERVIEW_MODAL_COPY.totalTime,
  remainingDistance: '48.4 mi',
} as const;

export const ROUTE_NAVIGATION_DESTINATION = {
  latitude: SELECT_ON_MAP_DEFAULT_REGION.latitude + 0.012,
  longitude: SELECT_ON_MAP_DEFAULT_REGION.longitude + 0.018,
} as const;

export const ROUTE_NAVIGATION_MARKERS = VIEW_ON_MAP_STORES.slice(0, 4);
