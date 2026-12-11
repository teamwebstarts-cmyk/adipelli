import IconTotalWithdrawn from '../../assets/icons/withdraw_history/icon_total_withdrawn.svg';
import IconPendingCount from '../../assets/icons/withdraw_history/icon_pending_count.svg';
import IconStatusPending from '../../assets/icons/withdraw_history/icon_status_pending.svg';
import IconStatusProcessing from '../../assets/icons/withdraw_history/icon_status_processing.svg';
import IconStatusCompleted from '../../assets/icons/withdraw_history/icon_status_completed.svg';
import IconStatusFailed from '../../assets/icons/withdraw_history/icon_status_failed.svg';
import IconMethodPayPal from '../../assets/icons/withdraw_history/icon_method_paypal.svg';
import IconMethodBank from '../../assets/icons/withdraw_history/icon_method_bank.svg';

/** Figma-aligned Withdraw History (428×926). */
export const WITHDRAW_HISTORY_LAYOUT = {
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
  // Summary card
  summaryCardHeight: 90.906,
  summaryCardRadius: 15,
  summaryCardBorderColor: '#ffd8c5',
  summaryIconTileSize: 47.709,
  summaryIconTileRadius: 8,
  summaryTotalIconWidth: 22,
  summaryTotalIconHeight: 27,
  summaryPendingIconSize: 20,
  summaryValueSize: 27,
  summaryValueLineHeight: 28,
  summaryLabelSize: 12,
  summaryLabelLineHeight: 14,
  summaryValueLabelGap: 2,
  summaryIconTextGap: 8,
  summaryDividerColor: '#ffd8c5',
  /** Total Withdrawn vs Pending column split (60 / 40) */
  summaryTotalColumnFlex: 6,
  summaryPendingColumnFlex: 4,
  summaryTotalColumnPadLeft: 14,
  summaryTotalColumnPadRight: 6,
  summaryPendingColumnPadLeft: 10,
  summaryPendingColumnPadRight: 12,
  // Filter tabs (All / Pending / Completed)
  filterTopGap: 16,
  filterBarHeight: 42,
  filterBarRadius: 12,
  filterBarBg: '#fff5ee',
  filterBarBorder: '#ffd8c5',
  filterBarPadX: 5,
  filterPillRadius: 9,
  filterPillActiveBg: '#fe5200',
  filterPillTextActive: '#ffffff',
  filterPillTextInactive: '#191818',
  filterLabelSize: 14,
  filterLabelLineHeight: 18,
  filterLabelGap: 5,
  filterBarMarginBottom: 13,
  // List cards
  listTopGap: 13,
  cardMinHeight: 116,
  cardRadius: 12,
  cardBorderColor: '#ffd8c5',
  cardGap: 10.7,
  topSectionPadTop: 13,
  topSectionPadBottom: 12,
  methodIconTileSize: 45,
  methodIconTileRadius: 10,
  methodIconTileBorder: '#ffe6d5',
  methodIconTileBg: '#fff8f5',
  methodIconSize: 22,
  amountSize: 16,
  amountLineHeight: 22,
  amountDebitColor: '#f30f13',
  amountNeutralColor: '#191818',
  nameSize: 16,
  nameLineHeight: 22,
  nameColor: '#000e12',
  timeSize: 13,
  timeLineHeight: 18,
  timeColor: '#020202',
  rowDividerColor: '#ffd8c5',
  bottomRowPadLeft: 16,
  bottomRowPadTop: 10,
  bottomRowPadBottom: 12,
  statusBadgeMinWidth: 84,
  statusBadgeHeight: 26,
  statusBadgeRadius: 100,
  statusBadgeTextSize: 11,
  statusBadgeTextLineHeight: 14,
  statusBadgePadHorizontal: 10,
  // Cancel button (pending rows only)
  cancelBtnGap: 10,
  cancelBtnHeight: 30,
  cancelBtnRadius: 8,
  cancelBtnPadHorizontal: 12,
  cancelBtnTextSize: 12,
  cancelBtnTextLineHeight: 16,
  // Empty state
  emptyWrapMinHeight: 350,
  emptyWrapPadBottom: 60,
  // Skeleton
  skeletonCardCount: 4,
} as const;

export const WITHDRAW_HISTORY_ICONS = {
  totalWithdrawn: IconTotalWithdrawn,
  pendingCount: IconPendingCount,
  statusPending: IconStatusPending,
  statusProcessing: IconStatusProcessing,
  statusCompleted: IconStatusCompleted,
  statusFailed: IconStatusFailed,
  methodPayPal: IconMethodPayPal,
  methodBank: IconMethodBank,
} as const;

export const WITHDRAW_HISTORY_COPY = {
  title: 'Withdraw History',
  subtitle: 'Track all your payout requests',
  totalWithdrawnLabel: 'Total Withdrawn',
  pendingLabel: 'Pending',
  filterAll: 'All',
  filterPending: 'Pending',
  filterCompleted: 'Completed',
  statusPending: 'Pending',
  statusProcessing: 'Processing',
  statusCompleted: 'Completed',
  statusFailed: 'Failed',
  methodPaypal: 'PayPal Payout',
  methodBank: 'Bank Transfer',
  methodGeneric: 'Payout',
  emptyTitle: 'No Withdrawals Yet',
  emptyDescription: 'Your withdrawal history will appear here once you request a payout.',
  cancelButton: 'Cancel',
  cancelConfirmTitle: 'Cancel Withdrawal?',
  cancelConfirmMessage: 'This will cancel your pending withdrawal request. Funds will be returned to your available balance.',
  cancelConfirmAction: 'Cancel Withdrawal',
  cancelConfirmDismiss: 'Keep It',
  cancelSuccessTitle: 'Withdrawal Cancelled',
  cancelSuccessMessage: 'Your withdrawal has been cancelled and the amount is back in your available balance.',
  cancelErrorTitle: 'Could Not Cancel',
  toastJustNow: 'Just now',
  toastMinutesAgo: (m: number) => `${m} min ago`,
  toastHoursAgo: (h: number) => `${h} hr ago`,
  toastOneDayAgo: '1 day ago',
  toastDaysAgo: (d: number) => `${d} days ago`,
  toastOneWeekAgo: '1 week ago',
  toastWeeksAgo: (w: number) => `${w} weeks ago`,
} as const;

export type WithdrawHistoryFilter = 'all' | 'pending' | 'completed';

export type WithdrawHistoryStatusKey = 'pending' | 'processing' | 'completed' | 'failed';

export const WITHDRAW_HISTORY_STATUS_STYLES: Record<
  WithdrawHistoryStatusKey,
  { badgeBg: string; badgeText: string }
> = {
  pending: {
    badgeBg: '#ffecdb',
    badgeText: '#ff7f26',
  },
  processing: {
    badgeBg: '#e3e4ff',
    badgeText: '#000bdf',
  },
  completed: {
    badgeBg: '#dbffe2',
    badgeText: '#006915',
  },
  failed: {
    badgeBg: '#ffe0e0',
    badgeText: '#c00404',
  },
};
