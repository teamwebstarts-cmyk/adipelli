import type { ImageSourcePropType } from 'react-native';

import IconPaidClock from '../../assets/icons/receipt-details/icon-paid-clock.svg';
import IconPaymentSuccess from '../../assets/icons/receipt-details/icon-payment-success.svg';
import IconPaymentCardStar from '../../assets/icons/receipt-details/icon-payment-card-star.svg';
import IconDownload from '../../assets/icons/receipt-details/icon-download.svg';
import IconShare from '../../assets/icons/receipt-details/icon-share.svg';
import IconReport from '../../assets/icons/receipt-details/icon-report.svg';
import IconLocationPinYellow from '../../assets/icons/receipt-details/icon-location-pin-yellow.svg';
import IconSummaryDivider from '../../assets/icons/receipt-details/icon-summary-divider.svg';
import IconDistancePin from '../../assets/icons/receipt-details/icon-distance-pin.svg';

import { HOME_ASSETS, HOME_ICONS } from '@/screens/Dashboard/figma/homeScreenAssets';
import { REWARDS_SHARED_LAYOUT } from '../Rewards/shared/rewardsSharedAssets';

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
  storeImage?: ImageSourcePropType;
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
