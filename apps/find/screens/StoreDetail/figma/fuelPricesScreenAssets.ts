import type { FuelGradeKey } from '../storeDetailFuelHelpers';

import FuelPricesIcon from '../../../assets/icons/store-details/icon-fuel-prices.svg';
import FuelChevronIcon from '../../../assets/icons/store-details/icon-fuel-chevron.svg';
import FuelUpdateIcon from '../../../assets/icons/store-details/icon-fuel-update.svg';

export const FUEL_PRICES_ICONS = {
  fuelPrices: FuelPricesIcon,
  chevron: FuelChevronIcon,
  update: FuelUpdateIcon,
} as const;

/** FYNGO store-detail fuel prices section + update sheet tokens. */
export const FUEL_PRICES_LAYOUT = {
  frameWidth: 428,
  sectionMarginTop: 14,
  cardRadius: 16,
  cardBorderWidth: 1,
  cardBorderColor: '#ffd9c2',
  cardPadX: 14,
  cardPadTop: 14,
  cardPadBottom: 16,
  headerIconSize: 45,
  titleSize: 16,
  titleLineHeight: 20,
  subtitleSize: 11,
  subtitleLineHeight: 14,
  updateBtnHeight: 28,
  updateBtnRadius: 14,
  updateBtnPadX: 10,
  updateBtnIconSize: 10,
  updateBtnBg: '#fff3eb',
  updateBtnColor: '#fe5200',
  updateBtnSize: 11,
  chevronWidth: 15,
  chevronHeight: 9,
  gridGap: 8,
  gradeCardRadius: 12,
  gradeCardBorderWidth: 1,
  gradePriceSize: 18,
  gradePriceLineHeight: 20,
  gradeLabelSize: 10,
  gradeLabelLineHeight: 12,
  gradeLabelPadY: 6,
  gradeBodyMinHeight: 48,
} as const;

export const FUEL_GRADE_THEMES: Record<
  FuelGradeKey,
  {
    label: string;
    priceColor: string;
    labelBg: string;
    labelColor: string;
    borderColor: string;
    cardBg: string;
    modalBadgeBg: string;
    modalBadgeColor: string;
    modalCardBorder: string;
    modalCardBg: string;
  }
> = {
  regular: {
    label: 'REGULAR',
    priceColor: '#fe5200',
    labelBg: '#fff3eb',
    labelColor: '#fe5200',
    borderColor: '#ffe0cc',
    cardBg: '#ffffff',
    modalBadgeBg: '#fff3eb',
    modalBadgeColor: '#fe5200',
    modalCardBorder: '#ffe8db',
    modalCardBg: '#fffaf8',
  },
  midgrade: {
    label: 'MIDGRADE',
    priceColor: '#c9920f',
    labelBg: '#fff8eb',
    labelColor: '#c9920f',
    borderColor: '#f8ebc8',
    cardBg: '#ffffff',
    modalBadgeBg: '#fff8eb',
    modalBadgeColor: '#c9920f',
    modalCardBorder: '#f8eed8',
    modalCardBg: '#fffdf9',
  },
  diesel: {
    label: 'DIESEL',
    priceColor: '#3b82f6',
    labelBg: '#f2f7ff',
    labelColor: '#3b82f6',
    borderColor: '#dce9ff',
    cardBg: '#ffffff',
    modalBadgeBg: '#f2f7ff',
    modalBadgeColor: '#3b82f6',
    modalCardBorder: '#e3edff',
    modalCardBg: '#fafcff',
  },
};

export const FUEL_PRICE_MODAL_LAYOUT = {
  grabberWidth: 40,
  grabberHeight: 4,
  grabberRadius: 100,
  sheetRadius: 24,
  headerPadX: 20,
  headerPadTop: 10,
  headerPadBottom: 12,
  gradeCardRadius: 14,
  gradeCardPad: 12,
  gradeCardGap: 10,
  inputHeight: 44,
  inputRadius: 10,
  inputBorderColor: '#eeeeee',
  submitHeight: 52,
  submitRadius: 13,
  submitBg: '#fe5200',
  badgeHeight: 24,
  badgeRadius: 12,
  badgePadX: 8,
} as const;

export const FUEL_PRICE_MODAL_COPY = {
  title: 'Fuel Prices',
  unitGallon: 'Cash and per gallon',
  unitLiter: 'Cash and per liter',
  cash: 'Cash',
  credit: 'Credit',
  submit: 'Update prices',
  octaneBadge: '89 octane',
} as const;
