import IconMastercard from '../../assets/icons/withdraw/icon-mastercard.svg';
import IconPaypal from '../../assets/icons/withdraw/icon-paypal.svg';
import IconVisa from '../../assets/icons/withdraw/icon-visa.svg';

import { WALLET_IMAGES } from '../Wallet/myWalletScreenAssets';

/** Figma 973:1758 — Withdraw (428×926). */
export const WITHDRAW_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 395.523,
  titleSize: 24,
  titleColor: '#101010',
  titleLineHeight: 35,
  titleGapAfterBackButton: 23.74,
  balanceCardHeight: 148.389,
  balanceCardRadius: 15,
  balanceInnerBorderColor: 'rgba(255,255,255,0.21)',
  balanceInnerInsetH: 10,
  balanceInnerInsetV: 11,
  balanceLabelSize: 14,
  balanceAmountSize: 35,
  balanceMascotWidth: 111.04,
  balanceMascotHeight: 113.48,
  formCardHeight: 354.47,
  formCardRadius: 15,
  formCardBorderColor: '#ffe6d5',
  formPeachSectionHeight: 201.188,
  formPeachBorderColor: 'rgba(255, 206, 183, 0.6)',
  formPeachTopRadius: 10,
  setAmountTitleSize: 16,
  setAmountTitleLineHeight: 20,
  setAmountSubtitleSize: 14,
  setAmountSubtitleColor: '#626262',
  amountInputWidth: 330,
  amountInputHeight: 55,
  amountInputRadius: 10,
  amountInputBorderColor: '#ffecdf',
  amountDisplaySize: 24,
  quickAmountWidth: 71.158,
  quickAmountHeight: 35,
  quickAmountRadius: 8,
  quickAmountBorderColor: 'rgba(229, 229, 229, 0.6)',
  quickAmountGap: 8,
  paymentTitleSize: 16,
  paymentTitleLineHeight: 20,
  paymentTileWidth: 95,
  paymentTileHeight: 62,
  paymentTileRadius: 14,
  paymentTileBorderDefault: 'rgba(211, 209, 216, 0.5)',
  paymentTileBorderSelected: '#fe5200',
  paymentTileGap: 20.3,
  paymentIconMastercardW: 52,
  paymentIconMastercardH: 41,
  paymentIconPaypalW: 26,
  paymentIconPaypalH: 31,
  paymentIconVisaW: 82,
  paymentIconVisaH: 27,
  submitHeight: 60,
  submitRadius: 13,
  submitMarginTop: 24,
} as const;

export const WITHDRAW_IMAGES = {
  mascot: WALLET_IMAGES.mascot,
} as const;

export const WITHDRAW_ICONS = {
  mastercard: IconMastercard,
  paypal: IconPaypal,
  visa: IconVisa,
} as const;

export const WITHDRAW_COPY = {
  title: 'Withdraw',
  balanceLabel: 'Available Balance',
  balanceAmount: '$5,250.00',
  setAmountTitle: 'Set Amount',
  setAmountSubtitle: 'Enter USD amount to withdraw via PayPal',
  payoutTitle: 'PayPal Payout Account',
  payoutSubtitle: 'Withdrawals are sent to your linked PayPal email',
  payoutNotLinked: 'Link PayPal on the Wallet screen to withdraw',
  submitLabel: 'WITHDRAW',
} as const;

export const WITHDRAW_QUICK_AMOUNTS = [20, 50, 100] as const;

export type WithdrawPaymentMethod = 'mastercard' | 'paypal' | 'visa';

export const WITHDRAW_PAYMENT_METHODS: readonly {
  id: WithdrawPaymentMethod;
  accessibilityLabel: string;
}[] = [
  { id: 'mastercard', accessibilityLabel: 'Mastercard' },
  { id: 'paypal', accessibilityLabel: 'PayPal' },
  { id: 'visa', accessibilityLabel: 'Visa' },
] as const;

export const WITHDRAW_DEFAULT_AMOUNT = '20.00';

export function formatWithdrawAmount(value: string): string {
  const cleaned = value.replace(/[^\d.]/g, '');
  const parts = cleaned.split('.');
  const whole = parts[0] ?? '';
  const fraction = parts[1]?.slice(0, 2) ?? '';
  if (!whole && !fraction) return '';
  return fraction.length > 0 ? `${whole}.${fraction}` : whole;
}

export function displayWithdrawAmount(value: string): string {
  const normalized = formatWithdrawAmount(value);
  if (!normalized) return '$0.00';
  const [whole = '0', fraction = ''] = normalized.split('.');
  const paddedFraction = fraction.padEnd(2, '0').slice(0, 2);
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `$${withCommas}${paddedFraction ? `.${paddedFraction}` : '.00'}`;
}
