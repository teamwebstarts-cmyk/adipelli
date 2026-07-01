/** Coins redeemable per 1 USD (e.g. 100 → 100 coins = $1). */
export function getCoinsPerUsd(): number {
  const raw = parseInt(process.env.COINS_PER_USD || "100", 10);
  return Number.isFinite(raw) && raw > 0 ? raw : 100;
}

export function coinsToUsd(coins: number, coinsPerUsd = getCoinsPerUsd()): number {
  if (!Number.isFinite(coins) || coins <= 0) return 0;
  return Math.round((coins / coinsPerUsd) * 100) / 100;
}

export function usdToCoins(usd: number, coinsPerUsd = getCoinsPerUsd()): number {
  if (!Number.isFinite(usd) || usd <= 0) return 0;
  return Math.round(usd * coinsPerUsd);
}

export function formatCoinRateLabel(coinsPerUsd = getCoinsPerUsd()): string {
  return `${coinsPerUsd} coins = $1`;
}
