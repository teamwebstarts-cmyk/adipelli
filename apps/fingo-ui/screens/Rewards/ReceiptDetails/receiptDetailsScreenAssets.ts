import type { ImageSourcePropType } from 'react-native';

import IconPaidClock from '../../../assets/icons/receipt-details/icon-paid-clock.svg';
import IconPaymentSuccess from '../../../assets/icons/receipt-details/icon-payment-success.svg';
import IconPaymentCardStar from '../../../assets/icons/receipt-details/icon-payment-card-star.svg';
import IconDownload from '../../../assets/icons/receipt-details/icon-download.svg';
import IconShare from '../../../assets/icons/receipt-details/icon-share.svg';
import IconReport from '../../../assets/icons/receipt-details/icon-report.svg';
import IconLocationPinYellow from '../../../assets/icons/receipt-details/icon-location-pin-yellow.svg';
import IconSummaryDivider from '../../../assets/icons/receipt-details/icon-summary-divider.svg';
import IconDistancePin from '../../../assets/icons/receipt-details/icon-distance-pin.svg';

import { HOME_ASSETS, HOME_ICONS } from '@/screens/Home/homeScreenAssets';
import { REWARDS_SHARED_LAYOUT } from '../shared/rewardsSharedAssets';

/** Figma 973:1637 — Receipts Details screen layout tokens. */
export const RECEIPT_DETAILS_LAYOUT = {
  ...REWARDS_SHARED_LAYOUT,
  /** Figma 973:1659 — amount paid card */
  paymentCardWidth: 385,
  paymentCardHeight: 168.851,
  paymentCardRadius: 15,
  paymentCardBorderColor: '#ffecdf',
  paymentCardPadLeft: 24.23,
  paymentCardPadTop: 20,
  paymentCardPadBottom: 20,
  paymentGradientStart: '#ffddcd',
  paymentGradientEnd: '#ffffff',
  paymentDecorStarWidth: 189.71,
  paymentDecorStarHeight: 112.079,
  paymentDecorStarTopRightRadius: 20,
  amountLabelColor: '#8c5021',
  amountLabelSize: 14,
  amountLabelTracking: 0.7,
  amountValueSize: 35,
  paidPillWidth: 74.716,
  paidPillHeight: 30,
  paidPillRadius: 100,
  paidPillTop: 46.99,
  paidPillRight: 14,
  metaLabelSize: 16,
  metaValueSize: 14,
  txnValueSize: 16,
  successIconSize: 81,
  storeCardHeight: 90.339,
  storeImageSize: 40,
  storeImageRadius: 9,
  storeCategoryPillWidth: 101.203,
  storeCategoryPillHeight: 30,
  lineItemCardHeight: 79.567,
  summaryFooterHeight: 53.986,
  actionButtonHeight: 60,
  actionButtonRadius: 13,
  actionButtonHalfWidth: 185,
  downloadIconWidth: 22,
  downloadIconHeight: 21,
  shareIconWidth: 15,
  shareIconHeight: 13,
  reportIconWidth: 17,
  reportIconHeight: 15,
  sectionTitleSize: 16,
  successTitleSize: 20,
  successSubtitleSize: 14,
} as const;

export const RECEIPT_DETAILS_ICONS = {
  paidClock: IconPaidClock,
  paymentSuccess: IconPaymentSuccess,
  paymentCardStar: IconPaymentCardStar,
  download: IconDownload,
  share: IconShare,
  report: IconReport,
  locationPinYellow: IconLocationPinYellow,
  star: HOME_ICONS.starNew,
  dotSeparator: HOME_ICONS.dotSeparator,
  summaryDivider: IconSummaryDivider,
  distancePin: IconDistancePin,
} as const;

export const RECEIPT_DETAILS_IMAGES = {
  storeThumbnail: HOME_ASSETS.storeZenvistaNew,
} as const;

export type ReceiptLineItem = {
  id: string;
  name: string;
  quantity: number;
  price: string;
};

export type ReceiptSummaryRow = {
  label: string;
  value: string;
  tone?: 'default' | 'discount' | 'cashback';
};

export type ReceiptDetailData = {
  id: string;
  successTitle: string;
  successSubtitle: string;
  amountPaid: string;
  paidAt: string;
  transactionId: string;
  storeName: string;
  storeAddress: string;
  storeImage: ImageSourcePropType;
  storeRating: string;
  storeDistance: string;
  storeCategory: string;
  lineItems: ReceiptLineItem[];
  lineItemsTotal: number;
  summaryRows: ReceiptSummaryRow[];
  summaryItemsTotal: number;
  totalPaid: string;
  cashbackMessage: string;
};

const FIGMA_SUCCESS_SUBTITLE = 'Your purchase at Verde Market is complete';

const FIGMA_DEFAULT_DETAIL: ReceiptDetailData = {
  id: 'default',
  successTitle: 'Payment Successful!',
  successSubtitle: FIGMA_SUCCESS_SUBTITLE,
  amountPaid: '$84.20',
  paidAt: 'Jun 8, 2026, 2:34 PM',
  transactionId: 'TXN-9F4C-20A6',
  storeName: 'Zenvista Store',
  storeAddress: '456 Bergen St · Brooklyn, NY',
  storeImage: RECEIPT_DETAILS_IMAGES.storeThumbnail,
  storeRating: '4.8',
  storeDistance: '0.3 mi',
  storeCategory: 'Groceries',
  lineItemsTotal: 8,
  summaryItemsTotal: 12,
  lineItems: [
    { id: '1', name: 'Organic Hass Avocado', quantity: 5, price: '+$5.49' },
    { id: '2', name: 'Sourdou h Bread Loaf', quantity: 5, price: '+$5.49' },
    { id: '3', name: 'Large Eggs (12 ct)', quantity: 5, price: '+$5.49' },
    { id: '4', name: 'Sparkling Water 12pk', quantity: 5, price: '+$5.49' },
  ],
  summaryRows: [
    { label: 'Subtotal', value: '$84.95' },
    { label: 'Tax', value: '$7.55' },
    { label: 'Member Discount', value: '-$8.30', tone: 'discount' },
    { label: 'Cashback Earned', value: '+$4.21', tone: 'cashback' },
  ],
  totalPaid: '$84.20',
  cashbackMessage: '$4.21 cashback credited to your wallet',
};

const RECEIPT_DETAIL_OVERRIDES: Record<string, Partial<ReceiptDetailData>> = {
  '1': {
    storeName: 'Café Coffee Day',
    storeAddress: '120 Main St · Brooklyn, NY',
    storeCategory: 'Coffee',
    amountPaid: '$20.00',
    totalPaid: '$20.00',
    paidAt: '23 May 2026, 9:00 am',
    transactionId: 'TXN-CCD-1001',
  },
  '2': {
    storeName: 'Fresh & Green Market',
    storeAddress: '88 Orchard Ave · Brooklyn, NY',
    storeCategory: 'Groceries',
    amountPaid: '$20.00',
    totalPaid: '$20.00',
    paidAt: '23 May 2026, 9:00 am',
    transactionId: 'TXN-FGM-2002',
  },
  '3': {
    storeName: "Baker's Delights",
    storeAddress: '14 Baker Ln · Brooklyn, NY',
    storeCategory: 'Bakery',
    amountPaid: '$20.00',
    totalPaid: '$20.00',
    paidAt: '23 May 2026, 9:00 am',
    transactionId: 'TXN-BKD-3003',
  },
  '4': {
    storeName: 'Method Store',
    storeAddress: '210 Clean St · Brooklyn, NY',
    storeCategory: 'Retail',
    amountPaid: '$20.00',
    totalPaid: '$20.00',
    paidAt: '23 May 2026, 9:00 am',
    transactionId: 'TXN-MTH-4004',
  },
};

export function getReceiptDetails(receiptId?: string): ReceiptDetailData {
  const override = receiptId ? RECEIPT_DETAIL_OVERRIDES[receiptId] : undefined;
  return {
    ...FIGMA_DEFAULT_DETAIL,
    ...override,
    id: receiptId ?? FIGMA_DEFAULT_DETAIL.id,
    successSubtitle: FIGMA_SUCCESS_SUBTITLE,
  };
}
