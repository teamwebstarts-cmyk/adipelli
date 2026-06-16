import IconWithdraw from '../../assets/icons/my-wallet/Group 1171277854.svg';
import IconInviteEarn from '../../assets/icons/my-wallet/Group 1171277862.svg';
import IconHelp from '../../assets/icons/my-wallet/Group 1171278110.svg';
import IconBalanceWallet from '../../assets/icons/my-wallet/Group 1171277834-1.svg';
import IconSaveEmail from '../../assets/icons/my-wallet/Group 1171277834-2.svg';
import IconWithdrawalLimits from '../../assets/icons/my-wallet/Group 1171277834.svg';
import IconEmptyTransactions from '../../assets/icons/my-wallet/Group 1171277570.svg';
import IconChevronRight from '../../assets/icons/my-wallet/Group-2.svg';
import IconTransactionGift from '../../assets/icons/my-wallet/Group-1.svg';
import IconTransactionCashback from '../../assets/icons/my-wallet/Group.svg';
import IconTransactionWithdrawal from '../../assets/icons/my-wallet/Group 1171278200.svg';
import IconTransactionBgPeach from '../../assets/icons/my-wallet/Ellipse 2380-1.svg';
import IconTransactionBgGreen from '../../assets/icons/my-wallet/Ellipse 2380.svg';

/** Figma 586:11992 — My Wallet (428×926+ scroll). */
export const WALLET_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.64,
  contentWidth: 385,
  headerGradientHeight: 395.523,
  titleSize: 24,
  titleColor: '#101010',
  titleLineHeight: 35,
  titleGapAfterBackButton: 23.74,
  balanceCardHeight: 131.661,
  balanceCardRadius: 15,
  actionCardWidth: 180,
  actionCardHeight: 93.639,
  actionCardRadius: 15,
  actionCardBorderColor: '#ffd6c3',
  cardBorderColor: '#ffe6d5',
  cardRadius: 15,
  innerCardRadius: 10,
  cardHeaderHeight: 96.979,
  cardIconTileSize: 45,
  sectionTitleSize: 16,
  sectionSubtitleSize: 14,
  sectionSubtitleColor: '#626262',
  peachCardBorder: 'rgba(255, 206, 183, 0.6)',
  inputHeight: 50,
  inputBorderColor: '#e0e0e0',
  codeBoxBorderColor: '#ffbb9a',
  saveEmailTileBg: '#ffe2d5',
  transactionRowHeight: 91.512,
  transactionIconSize: 37.73,
  limitsCardRadius: 10,
  limitsHeaderHeight: 75.419,
  progressBarHeight: 10,
  progressTrackColor: '#ffecdf',
  progressFillColor: '#fe5200',
  helpButtonSize: 35,
} as const;

export const WALLET_CARD_SHADOW = {
  shadowColor: '#221B3F',
  shadowOffset: { width: 0, height: 25 } as const,
  shadowOpacity: 0.06,
  shadowRadius: 40,
  elevation: 4,
} as const;

export const WALLET_IMAGES = {
  mascot: require('../../assets/images/my wallet/ChatGPT Image May 31, 2026, 07_28_12 PM 1.png'),
  coin: require('../../assets/images/my wallet/ChatGPT-Image-Jun-6,-2026,-08_07_01-PM 2.png'),
} as const;

export const WALLET_ICONS = {
  withdraw: IconWithdraw,
  inviteEarn: IconInviteEarn,
  help: IconHelp,
  balanceWallet: IconBalanceWallet,
  saveEmail: IconSaveEmail,
  withdrawalLimits: IconWithdrawalLimits,
  emptyTransactions: IconEmptyTransactions,
  chevronRight: IconChevronRight,
  transactionGift: IconTransactionGift,
  transactionCashback: IconTransactionCashback,
  transactionWithdrawal: IconTransactionWithdrawal,
  transactionBgPeach: IconTransactionBgPeach,
  transactionBgGreen: IconTransactionBgGreen,
} as const;

export const WALLET_COPY = {
  title: 'My Wallet',
  balanceLabel: 'Available Balance',
  balanceSubtitle: 'Wallet Overview',
  // Mocked balance removed — the real user coin balance will be
  // wired in by the rewards tier system in a later phase. Until
  // then the wallet surface shows `0` (consistent with the rest of
  // the app's per-user balance surfaces).
  coinAmount: '0',
  coinLabel: 'Coins',
  withdrawFunds: 'Withdraw Funds',
  inviteEarn: 'Invite & Earn',
  payoutTitle: 'Payout Account',
  payoutDescription: 'One PayPal email per account - where we send your withdrawals',
  paypalEmailLabel: 'payPal email',
  paypalPlaceholder: 'you@example.com',
  saveEmailTitle: 'Save email',
  saveEmailSubtitle: 'Same email as your PayPal account',
  recentTransactionsTitle: 'Recent Transactions',
  emptyTransactionsTitle: 'No Transaction yet',
  emptyTransactionsDescription: 'Invite Friends to start earning rewards',
  withdrawalLimitsTitle: 'Withdrawal Limits',
  withdrawalLimitsSubtitle: 'Daily and Pre-Request caps.',
  minPerRequestLabel: 'Minimum Amount',
  minPerRequestValue: '$20',
  maxPerRequestLabel: 'Minimum Amount',
  maxPerRequestValue: '$100',
  dailyLimitsTitle: 'Daily Limits',
  dailyLimitsCap: '$50',
  dailyUsed: 'Used $10.00',
  dailyRemaining: 'Remaining $50.00',
} as const;

export type WalletTransactionKind = 'credit' | 'debit';

export type WalletTransaction = {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  amount: string;
  kind: WalletTransactionKind;
  icon: 'gift' | 'withdrawal' | 'cashback';
};

export const WALLET_TRANSACTIONS: readonly WalletTransaction[] = [
  {
    id: 'tx-referral',
    title: 'Referral Bonus',
    subtitle: 'Referred Friend: Abhi Sharma',
    date: 'May 26, 2026',
    amount: '+$20.00',
    kind: 'credit',
    icon: 'gift',
  },
  {
    id: 'tx-welcome',
    title: 'Welcome Bonus',
    subtitle: 'Sign-up Welcome Bonus',
    date: 'May 26, 2026',
    amount: '+$30.00',
    kind: 'credit',
    icon: 'gift',
  },
  {
    id: 'tx-withdrawal',
    title: 'Withdrawal',
    subtitle: 'PayPal Payout',
    date: 'May 26, 2026',
    amount: '-$20.00',
    kind: 'debit',
    icon: 'withdrawal',
  },
  {
    id: 'tx-cashback',
    title: 'Cashback Added',
    subtitle: 'Streak Cashback Cafe Coffee  Day',
    date: 'May 26, 2026',
    amount: '+$20.00',
    kind: 'credit',
    icon: 'cashback',
  },
] as const;

export const WALLET_LIMITS = {
  dailyCap: 50,
  dailyUsed: 10,
  dailyRemaining: 50,
  progressRatio: 103.463 / 345,
} as const;
