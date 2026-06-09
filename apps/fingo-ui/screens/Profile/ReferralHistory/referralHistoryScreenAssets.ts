import IconCompleteChart from '../../../assets/icons/referral-history/icon-complete-chart.svg';
import IconStepCheckBlue from '../../../assets/icons/referral-history/icon-step-check-blue.svg';
import IconStepCheckGreen from '../../../assets/icons/referral-history/icon-step-check-green.svg';
import IconStepCheckYellow from '../../../assets/icons/referral-history/icon-step-check-yellow.svg';
import IconStepEmpty from '../../../assets/icons/referral-history/icon-step-empty.svg';
import IconTotalReferral from '../../../assets/icons/referral-history/icon-total-referral.svg';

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
  summaryTotalIconWidth: 22,
  summaryTotalIconHeight: 27,
  summaryCompleteIconSize: 20,
  summaryValueSize: 27,
  summaryValueLineHeight: 28,
  summaryLabelSize: 12,
  summaryLabelLineHeight: 14,
  summaryValueLabelGap: 2,
  summaryIconTextGap: 8,
  summaryDividerColor: '#ffd8c5',
  listTopGap: 13,
  cardMinHeight: 114.36,
  cardRadius: 12,
  cardBorderColor: '#ffd8c5',
  cardGap: 10.7,
  topSectionPadTop: 13,
  topSectionPadBottom: 6,
  avatarSize: 45,
  avatarBorderColor: '#ebebeb',
  nameSize: 16,
  nameLineHeight: 22,
  nameColor: '#000e12',
  timeSize: 14,
  timeLineHeight: 20,
  timeColor: '#020202',
  amountSize: 14,
  amountLineHeight: 20,
  amountColor: '#04c129',
  rowDividerColor: '#ffd8c5',
  stepRowPadLeft: 16,
  stepRowPadTop: 6,
  stepRowPadBottom: 10,
  stepRowMinHeight: 42,
  stepIconSize: 15,
  stepIconLabelGap: 4,
  stepLabelSize: 12,
  stepLabelLineHeight: 20,
  stepLabelColor: '#020202',
  stepGroupGap: 8,
  progressLineWidth: 40,
  progressLineHeight: 1,
  progressLineGreen: '#04c129',
  progressLineGrey: '#999999',
  statusBadgeMinWidth: 77.172,
  statusBadgeHeight: 25,
  statusBadgeRadius: 100,
  statusBadgeTextSize: 11,
  statusBadgeTextLineHeight: 14,
  statusBadgePadHorizontal: 10,
} as const;

export const REFERRAL_HISTORY_IMAGES = {
  avatar: require('../../../assets/images/referral-history/avatar.png'),
} as const;

export const REFERRAL_HISTORY_ICONS = {
  totalReferral: IconTotalReferral,
  completeChart: IconCompleteChart,
  stepCheckGreen: IconStepCheckGreen,
  stepCheckBlue: IconStepCheckBlue,
  stepCheckYellow: IconStepCheckYellow,
  stepEmpty: IconStepEmpty,
} as const;

export type ReferralHistoryStatus = 'completed' | 'pending' | 'in_progress';

export type ReferralHistoryItem = {
  id: string;
  name: string;
  timeAgo: string;
  amount?: string;
  status: ReferralHistoryStatus;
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
      firstScanComplete: true,
      progressLineGreen: true,
    },
    {
      id: 'r2',
      name: 'James Wilson',
      timeAgo: '2 days ago',
      status: 'in_progress',
      firstScanComplete: false,
      progressLineGreen: false,
    },
    {
      id: 'r3',
      name: 'Henry Collins',
      timeAgo: '2 days ago',
      status: 'pending',
      firstScanComplete: false,
      progressLineGreen: true,
    },
    {
      id: 'r4',
      name: 'Oliver Reed',
      timeAgo: '2 days ago',
      amount: '+$5.00',
      status: 'completed',
      firstScanComplete: true,
      progressLineGreen: true,
    },
    {
      id: 'r5',
      name: 'Michael Bennett',
      timeAgo: '2 days ago',
      amount: '+$5.00',
      status: 'completed',
      firstScanComplete: true,
      progressLineGreen: true,
    },
  ] satisfies ReferralHistoryItem[],
} as const;
