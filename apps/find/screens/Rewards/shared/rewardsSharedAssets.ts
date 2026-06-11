import IconHelp from '../../../assets/icons/rewards/icon-help-question.svg';
import IconChevron from '../../../assets/icons/rewards/icon-chevron-right.svg';
import IconOffersBadge from '../../../assets/icons/rewards/icon-offers-perks.svg';
import IconTaskBarcode from '../../../assets/icons/rewards/icon-task-barcode.svg';
import IconTaskProgressRing from '../../../assets/icons/rewards/icon-task-progress-ring.svg';
import IconActiveClock from '../../../assets/images/rewoard and offer icosn/Group-1.svg';
import IconTierCheck from '../../../assets/icons/rewards/icon-tier-check.svg';
import IconTierLockSilver from '../../../assets/images/rewoard and offer icosn/Group 1171278184.svg';
import IconTierLockGold from '../../../assets/images/rewoard and offer icosn/Group 1171278185.svg';
import IconQuickOverview from '../../../assets/images/rewoard and offer icosn/Planet.svg';
import IconTiersDoc from '../../../assets/images/rewoard and offer icosn/Group 1171278110.svg';
import IconCalendar from '../../../assets/images/rewoard and offer icosn/Group 1171278193.svg';
import IconOffersTasks from '../../../assets/images/rewoard and offer icosn/Group 1171277804.svg';
import IconEarnCoins from '../../../assets/images/rewoard and offer icosn/Group 1171277803.svg';
import IconExclusiveOffers from '../../../assets/images/rewoard and offer icosn/Group 1171277803-1.svg';
import IconUnlockTiers from '../../../assets/images/rewoard and offer icosn/Group 1171278110.svg';
import IconScanStore from '../../../assets/images/rewoard and offer icosn/Group 1171278184.svg';
import IconScanDate from '../../../assets/images/rewoard and offer icosn/Group 1171278185.svg';
import IconScanTotal from '../../../assets/images/rewoard and offer icosn/Vector-2.svg';
import IconCaptureCamera from '../../../assets/images/rewoard and offer icosn/Group 1171277809.svg';
import IconFlash from '../../../assets/images/rewoard and offer icosn/Vector-1.svg';
import IconClose from '../../../assets/images/rewoard and offer icosn/Vector-2.svg';
import IconDivider from '../../../assets/images/rewoard and offer icosn/Vector 191.svg';
import IconReceiptDivider from '../../../assets/images/rewoard and offer icosn/Vector 191.svg';
import IconBullet from '../../../assets/images/rewoard and offer icosn/Ellipse 2378.svg';

/** Shared layout tokens for Rewards flow (428×926). */
export const REWARDS_SHARED_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleColor: '#101010',
  titleLineHeight: 35,
  subtitleSize: 16,
  subtitleColor: '#020202',
  subtitleLineHeight: 24,
  titleGapAfterBackButton: 23.74,
  cardRadius: 15,
  cardBorderWidth: 1,
  cardBorderColor: '#ffe6d5',
  cardBg: '#fefefe',
  /** Figma 864:2749 — tier journey card (385×176.62). */
  tierCardPadX: 20,
  tierCardPadTop: 22,
  tierCardPadBottom: 16,
  tierTitleToSubtitleGap: 8,
  tierSubtitleToTrackGap: 14,
  tierCoinsToLabelsGap: 6,
  tierLabelSize: 16,
  tierLabelLineHeight: 16,
  /** Figma section gaps on Rewards main screen. */
  scanToTierGap: 18.89,
  tierToSavedGap: 11.74,
  savedToOffersGap: 12.15,
  coinBadgeHeight: 35,
  coinBadgeMinWidth: 74.646,
  coinBadgeRadius: 20,
  helpButtonSize: 35,
  tierCardHeight: 176.622,
  savedReceiptsRowHeight: 77.159,
  offersCardHeight: 295.88,
  progressBarHeight: 10,
  progressTrackColor: '#ffecdf',
  progressFillColor: '#fe5200',
  /** Figma 534:3189 — saved receipts icon tile. */
  savedReceiptsIconSize: 45,
  tierGapCoinToBar: 10.47,
  tierBarWidth: 71.358,
  tierGapBarToCoin: 12.41,
  tierGapCoinToDots: 10.47,
  tierDotsWidth: 71.358,
  tierGapDotsToCoin: 10.47,
  /** Fixed slot width so tier labels center under coins (widest coin ~52.77). */
  tierCoinSlotWidth: 56,
  taskAmountPillWidth: 71.528,
  taskAmountPillHeight: 30,
  taskProgressRingSize: 67,
} as const;

export const REWARDS_CARD_SHADOW = {
  shadowColor: '#221B3F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 40,
  elevation: 8,
} as const;

export const REWARDS_IMAGES = {
  coin: require('../../../assets/images/reword and offeres image/ChatGPT-Image-Jun-6,-2026,-08_07_01-PM 2.png'),
  coinSmall: require('../../../assets/images/reword and offeres image/ChatGPT-Image-Jun-6,-2026,-08_07_01-PM 2-1.png'),
  bronzeCoin: require('../../../assets/images/reword and offeres image/33 2.png'),
  silverCoin: require('../../../assets/images/reword and offeres image/2 7.png'),
  goldCoin: require('../../../assets/images/reword and offeres image/ChatGPT-Image-Jun-6,-2026,-08_07_01-PM 2-1.png'),
  /** Figma export — node 534:3188 (saved receipts icon). */
  savedReceiptsIcon: require('../../../assets/images/rewards/saved-receipts-icon.png'),
  rewardSpendStar: require('../../../assets/images/reword and offeres image/source/bg_removal [Background removed].png'),
  receiptScanBg: require('../../../assets/images/scan/camera-preview.png'),
  silverTierCoin: require('../../../assets/images/reword and offeres image/2 7.png'),
  goldTierCoin: require('../../../assets/images/reword and offeres image/ChatGPT-Image-Jun-6,-2026,-08_07_01-PM 2-1.png'),
} as const;

export const REWARDS_ICONS = {
  help: IconHelp,
  chevron: IconChevron,
  offersBadge: IconOffersBadge,
  taskBarcode: IconTaskBarcode,
  taskProgressRing: IconTaskProgressRing,
  activeClock: IconActiveClock,
  tierCheck: IconTierCheck,
  tierLockSilver: IconTierLockSilver,
  tierLockGold: IconTierLockGold,
  quickOverview: IconQuickOverview,
  tiersDoc: IconTiersDoc,
  calendar: IconCalendar,
  offersTasks: IconOffersTasks,
  earnCoins: IconEarnCoins,
  exclusiveOffers: IconExclusiveOffers,
  unlockTiers: IconUnlockTiers,
  scanStore: IconScanStore,
  scanDate: IconScanDate,
  scanTotal: IconScanTotal,
  captureCamera: IconCaptureCamera,
  flash: IconFlash,
  close: IconClose,
  divider: IconDivider,
  receiptDivider: IconReceiptDivider,
  bullet: IconBullet,
} as const;

export const REWARDS_MOCK = {
  coinBalance: '2000',
  tierSpendRemaining: '$45',
  tierProgressRatio: 0.52,
  silverUnlockCurrent: 100,
  silverUnlockGoal: 400,
  taskProgressCurrent: 0,
  taskProgressGoal: 30,
  rewardSpendTotal: '$100.00',
} as const;

export type RewardTier = 'bronze' | 'silver' | 'gold';

export type SavedReceiptItem = {
  id: string;
  label: string;
  title: string;
  lines: string;
  date: string;
  amount: string;
  compact?: boolean;
};

export const MOCK_SAVED_RECEIPTS: SavedReceiptItem[] = [
  {
    id: '1',
    label: 'RECEIPT #1',
    title: 'Café Coffee Day - Morning Coffee\n& Muffins',
    lines: '30 Lines',
    date: '23-May-2026, 9:00 am',
    amount: '+$20.00',
  },
  {
    id: '2',
    label: 'RECEIPT #1',
    title: 'Fresh & Green Market - Orqanic Produce',
    lines: '30 Lines',
    date: '23-May-2026, 9:00 am',
    amount: '+$20.00',
  },
  {
    id: '3',
    label: 'RECEIPT #1',
    title: "Baker's Delights - Croissant Combo",
    lines: '30 Lines',
    date: '23-May-2026, 9:00 am',
    amount: '+$20.00',
    compact: true,
  },
  {
    id: '4',
    label: 'RECEIPT #1',
    title: 'Method Store - Green Cleaning Products',
    lines: '30 Lines',
    date: '23-May-2026, 9:00 am',
    amount: '+$20.00',
  },
];
