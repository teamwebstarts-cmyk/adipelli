/** Figma 1009:2260 — Referral History (428×926). */
export const REFERRAL_HISTORY_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.17,
  contentWidth: 385,
  headerGradientHeight: 470,
  titleSize: 24,
  titleLineHeight: 35,
  titleColor: '#101010',
  subtitleSize: 16,
  subtitleLineHeight: 24,
  subtitleColor: '#191818',
  titleGapAfterBackButton: 23.74,
  summaryCardHeight: 90.906,
  summaryCardRadius: 15,
  summaryCardBorderColor: '#ffd8c5',
  summaryIconTileSize: 47.709,
  summaryIconTileRadius: 8,
  summaryValueSize: 27,
  summaryValueLineHeight: 35,
  summaryLabelSize: 14,
  summaryLabelLineHeight: 35,
  summaryDividerColor: '#ffd8c5',
  listTopGap: 13,
  cardHeight: 114.355,
  cardRadius: 12,
  cardBorderColor: '#ffd8c5',
  cardGap: 10.7,
  avatarSize: 45,
  avatarBorderColor: '#ebebeb',
  nameSize: 16,
  nameLineHeight: 30,
  nameColor: '#000e12',
  timeSize: 14,
  timeLineHeight: 20,
  timeColor: '#020202',
  amountSize: 14,
  amountLineHeight: 20,
  amountColor: '#04c129',
  rowDividerColor: '#ffd8c5',
  stepIconSize: 15,
  stepLabelSize: 12,
  stepLabelLineHeight: 20,
  stepLabelColor: '#020202',
  progressLineWidth: 47.262,
  progressLineHeight: 1,
  progressLineGreen: '#04c129',
  progressLineGrey: '#999999',
  statusBadgeWidth: 77.172,
  statusBadgeHeight: 25,
  statusBadgeRadius: 100,
  statusBadgeTextSize: 11,
  statusBadgeTextLineHeight: 20,
} as const;

export const REFERRAL_HISTORY_IMAGES = {
  avatar: require('../../../assets/images/referral-history/avatar.png'),
  totalReferralIcon: require('../../../assets/icons/referral-history/icon-total-referral-inner.png'),
  completeChartIcon: require('../../../assets/icons/referral-history/icon-complete-chart.png'),
  checkGreen: require('../../../assets/icons/referral-history/icon-check-green.png'),
  checkOrange: require('../../../assets/icons/referral-history/icon-check-orange.png'),
  checkBlue: require('../../../assets/icons/referral-history/icon-check-blue.png'),
  stepEmpty: require('../../../assets/icons/referral-history/icon-step-empty.png'),
} as const;

export type ReferralHistoryStatus = 'completed' | 'pending' | 'in_progress';

export type ReferralHistorySignedUpVariant = 'green' | 'orange' | 'blue';

export type ReferralHistoryItem = {
  id: string;
  name: string;
  timeAgo: string;
  amount?: string;
  status: ReferralHistoryStatus;
  signedUpVariant: ReferralHistorySignedUpVariant;
  firstScanComplete: boolean;
  progressLineGreen: boolean;
};

export const REFERRAL_HISTORY_COPY = {
  title: 'Referral History',
  subtitle: 'Manage your account details',
  totalReferralLabel: 'Total Referral',
  completeLabel: 'Complete',
  stepSignedUp: 'Signed Up',
  stepFirstScan: 'First Scan',
  statusCompleted: 'Completed',
  statusPending: 'Pending',
  statusInProgress: 'In-progress',
} as const;

export const REFERRAL_HISTORY_STATUS_STYLES = {
  completed: {
    badgeBg: '#dbffe2',
    badgeText: '#006915',
    fontSize: 11,
  },
  pending: {
    badgeBg: '#ffecdb',
    badgeText: '#ff7f26',
    fontSize: 11,
  },
  in_progress: {
    badgeBg: '#e3e4ff',
    badgeText: '#000bdf',
    fontSize: 10,
  },
} as const;

export const REFERRAL_HISTORY_MOCK = {
  totalReferrals: 20,
  completeCount: '+5',
  items: [
    {
      id: 'r1',
      name: 'Noah Anderson',
      timeAgo: '2 days ago',
      amount: '+$5.00',
      status: 'completed',
      signedUpVariant: 'green',
      firstScanComplete: true,
      progressLineGreen: true,
    },
    {
      id: 'r2',
      name: 'James Wilson',
      timeAgo: '2 days ago',
      status: 'in_progress',
      signedUpVariant: 'blue',
      firstScanComplete: false,
      progressLineGreen: false,
    },
    {
      id: 'r3',
      name: 'Henry Collins',
      timeAgo: '2 days ago',
      status: 'pending',
      signedUpVariant: 'orange',
      firstScanComplete: false,
      progressLineGreen: true,
    },
    {
      id: 'r4',
      name: 'Oliver Reed',
      timeAgo: '2 days ago',
      amount: '+$5.00',
      status: 'completed',
      signedUpVariant: 'green',
      firstScanComplete: true,
      progressLineGreen: true,
    },
    {
      id: 'r5',
      name: 'Michael Bennett',
      timeAgo: '2 days ago',
      amount: '+$5.00',
      status: 'completed',
      signedUpVariant: 'green',
      firstScanComplete: true,
      progressLineGreen: true,
    },
  ] satisfies ReferralHistoryItem[],
} as const;
