/** Client fallback when API has not loaded yet. Keep in sync with backend COINS_PER_USD. */
export function getClientCoinsPerUsd(): number {
  const raw = parseInt(process.env.EXPO_PUBLIC_COINS_PER_USD || '100', 10);
  return Number.isFinite(raw) && raw > 0 ? raw : 100;
}

export function coinsToUsd(coins: number, coinsPerUsd = getClientCoinsPerUsd()): number {
  if (!Number.isFinite(coins) || coins <= 0) return 0;
  return Math.round((coins / coinsPerUsd) * 100) / 100;
}

export function usdToCoins(usd: number, coinsPerUsd = getClientCoinsPerUsd()): number {
  if (!Number.isFinite(usd) || usd <= 0) return 0;
  return Math.round(usd * coinsPerUsd);
}

export function formatCoinRateLabel(coinsPerUsd = getClientCoinsPerUsd()): string {
  return `${coinsPerUsd} coins = $1`;
}
