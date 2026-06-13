/**
 * Single source of truth for the user's coin balance.
 *
 * Every screen that renders a coin number (header badges, wallet,
 * referral stats, rewards, etc.) must read from `COIN_BALANCE` so we
 * can swap the value in one place when the backend / API ships.
 *
 * Today: the coin project is undefined, so every display must show 0.
 */
export const COIN_BALANCE = {
  /** Always-zero placeholder; the coin project is not yet defined. */
  amount: 0,
  /** String form for screens that print the value verbatim. */
  label: '0',
} as const;

export function getCoinBalance(): number {
  return COIN_BALANCE.amount;
}

export function getCoinBalanceLabel(): string {
  return COIN_BALANCE.label;
}
