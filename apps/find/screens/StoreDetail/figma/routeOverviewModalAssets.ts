import ClockIcon from '../../../assets/icons/route_overview/clock.svg';
import DistanceIcon from '../../../assets/icons/route_overview/distance.svg';
import VehicleIcon from '../../../assets/icons/route_overview/vehicle.svg';
import WalkingIcon from '../../../assets/icons/route_overview/walking.svg';

/** Figma 766:3050 — Route Overview bottom sheet. */
export const ROUTE_OVERVIEW_MODAL_LAYOUT = {
  frameWidth: 428,
  sheetWidth: 410,
  sheetHeight: 465.316,
  sheetRadius: 20,
  sheetBorder: '#ffebdd',
  sheetBottom: 10,
  contentPadX: 22,
  handleWidth: 60,
  handleHeight: 5,
  handleColor: '#d9d9d9',
  handleMarginTop: 11,
  titleSize: 26,
  titleColor: '#00242d',
  titleLineHeight: 33,
  subtitleSize: 14,
  subtitleColor: '#333333',
  subtitleMarginTop: 8,
  modeCardsMarginTop: 24,
  modeCardWidth: 130,
  modeCardHeight: 110,
  modeCardRadius: 10,
  modeCardGap: 13.64,
  modeCardActiveBorder: '#fe5200',
  modeCardInactiveBorder: '#c8c8c8',
  modeCardActiveGradientFrom: '#fefefe',
  modeCardActiveGradientTo: '#fff5f0',
  modeIconWidth: 60,
  modeIconHeight: 26,
  modeLabelSize: 14,
  modeDurationSize: 16,
  modeActiveColor: '#fe5200',
  modeInactiveColor: '#999999',
  statsMarginTop: 27,
  statsWidth: 385.5,
  statsHeight: 82,
  statsRadius: 10,
  statsBorder: '#e4e4e4',
  statsIconSize: 51.082,
  statsIconRadius: 10,
  statsIconBorder: '#ededed',
  statsLabelSize: 12,
  statsValueSize: 16,
  statsTextColor: '#000000',
  ctaMarginTop: 24,
  ctaWidth: 385,
  ctaHeight: 60,
  ctaRadius: 13,
  ctaColor: '#fe5200',
  homeIndicatorWidth: 148.373,
  homeIndicatorHeight: 5.707,
  homeIndicatorColor: 'rgba(143,143,143,0.15)',
} as const;

export const ROUTE_STATS_CARD_SHADOW = {
  shadowColor: 'rgba(34,24,63,0.06)',
  shadowOffset: { width: 0, height: 25 },
  shadowOpacity: 1,
  shadowRadius: 40,
  elevation: 6,
} as const;

export const ROUTE_MODE_CARD_SHADOW = ROUTE_STATS_CARD_SHADOW;

export const ROUTE_OVERVIEW_MODAL_ICONS = {
  clock: ClockIcon,
  distance: DistanceIcon,
  vehicle: VehicleIcon,
  walking: WalkingIcon,
} as const;

export type RouteTravelMode = 'vehicle' | 'walking';

export const ROUTE_OVERVIEW_MODAL_COPY = {
  title: 'Route Overview',
  subtitle: 'Choose your travel mode',
  startNavigation: 'Start navigation',
  timeLabel: 'Time:',
  distanceLabel: 'Distance:',
  vehicleLabel: 'Vehicle',
  walkingLabel: 'Walking',
  vehicleDuration: '2 hr 20 min',
  walkingDuration: '2 hr 20 min',
  totalTime: '16 hr 2 min',
  totalDistance: '55.4 mi',
} as const;
