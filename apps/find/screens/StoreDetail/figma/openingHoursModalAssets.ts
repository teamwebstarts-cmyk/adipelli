import ClockIcon from '../../../assets/icons/shop_detail/icon_opening_hours_clock.svg';

/** Figma 801:3396 / 801:3373 / 801:3402 — Opening Hours bottom sheet. */
export const OPENING_HOURS_MODAL_LAYOUT = {
  frameWidth: 428,
  sheetWidth: 410,
  sheetRadius: 25,
  sheetBottom: 0,
  contentPadX: 18.21,
  handleWidth: 60,
  handleHeight: 5,
  handleColor: '#d9d9d9',
  handleMarginTop: 11,
  headerMarginTop: 14,
  headerIconSize: 50,
  headerIconRadius: 10,
  headerIconBg: '#feeae0',
  headerTextGap: 13,
  statusSize: 14,
  statusColor: '#333333',
  statusDotSize: 4.823,
  statusDotColor: '#333333',
  statusLineHeight: 19,
  openStatusSize: 16,
  openStatusColor: '#fe5200',
  titleSize: 24,
  titleColor: '#000000',
  titleLineHeight: 33,
  titleMarginTop: 4,
  gridMarginTop: 24,
  cardWidth: 177.526,
  cardHeight: 82,
  cardRadius: 10,
  cardGapX: 12,
  cardGapY: 10,
  cardBorderColor: '#c8c8c8',
  todayBorderColor: '#fe5200',
  todayGradientFrom: '#fefefe',
  todayGradientTo: '#fff5f0',
  todayBadgeWidth: 83.538,
  todayBadgeHeight: 23.454,
  todayBadgeRadius: 10,
  todayBadgeColor: '#fe5200',
  dayNameSize: 14,
  dayNameLineHeight: 18,
  dayNameColor: '#191818',
  dayToHoursGap: 6,
  hoursSize: 16,
  hoursLineHeight: 20,
  /** Slightly smaller so ranges like "10:00 AM - 2:00 PM" stay on one line */
  hoursSizeCompact: 13,
  hoursColor: '#191818',
  todayBadgeToDayGap: 6,
  regularCardPadY: 16,
  gridPaddingBottom: 20,
} as const;

export const OPENING_HOURS_CARD_SHADOW = {
  shadowColor: 'rgba(34,24,63,0.06)',
  shadowOffset: { width: 0, height: 25 },
  shadowOpacity: 1,
  shadowRadius: 40,
  elevation: 6,
} as const;

export type OpeningHoursDay = {
  day: string;
  hours: string;
  isToday?: boolean;
};

export const OPENING_HOURS_SCHEDULE: OpeningHoursDay[] = [
  { day: 'Wednesday', hours: '24 Hours', isToday: true },
  { day: 'Thursday', hours: '24 Hours' },
  { day: 'Friday', hours: '24 Hours' },
  { day: 'Saturday', hours: '10:00 AM - 2:00 PM' },
  { day: 'Sunday', hours: '24 Hours' },
  { day: 'Monday', hours: '24 Hours' },
  { day: 'Tuesday', hours: '12:00 AM - 5:00 PM' },
];

export const OPENING_HOURS_MODAL_COPY = {
  title: 'Opening Hours',
  todayLabel: 'Today',
  openStatus: 'Open 24 hours',
} as const;

export const OPENING_HOURS_MODAL_ICONS = {
  clock: ClockIcon,
} as const;
