import IconCompleteChart from '@/assets/icons/referral_history/icon_complete_chart.svg';
import IconStepCheckBlue from '@/assets/icons/referral_history/icon_step_check_blue.svg';
import IconStepCheckGreen from '@/assets/icons/referral_history/icon_step_check_green.svg';
import IconStepCheckYellow from '@/assets/icons/referral_history/icon_step_check_yellow.svg';
import IconStepEmpty from '@/assets/icons/referral_history/icon_step_empty.svg';
import IconTotalReferral from '@/assets/icons/referral_history/icon_total_referral.svg';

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
  avatar: require('@/assets/images/referral_history/avatar.png'),
} as const;

export const REFERRAL_HISTORY_ICONS = {
  totalReferral: IconTotalReferral,
  completeChart: IconCompleteChart,
  stepCheckGreen: IconStepCheckGreen,
  stepCheckBlue: IconStepCheckBlue,
  stepCheckYellow: IconStepCheckYellow,
  stepEmpty: IconStepEmpty,
} as const;

export const REFERRAL_HISTORY_COPY = {
  title: 'Referral History',
  subtitle: 'Track all your referral activity',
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
  },
  pending: {
    badgeBg: '#ffecdb',
    badgeText: '#ff7f26',
  },
  in_progress: {
    badgeBg: '#e3e4ff',
    badgeText: '#000bdf',
  },
} as const;
