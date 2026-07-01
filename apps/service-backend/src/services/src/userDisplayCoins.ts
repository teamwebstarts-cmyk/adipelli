import { computeDisplayPoints } from "../../controller/src/helper/homeEnrichment";

export type UserCoinBalances = {
  grossCoins: number;
  coinsRedeemed: number;
  coinsRedemptionPending: number;
  withdrawableCoins: number;
  displayCoins: number;
};

export function computeGrossCoinsFromUserDoc(u: {
  rewardsCashbackByTier?: { bronze?: number; silver?: number; gold?: number };
  promoCoins?: number;
  referralCoins?: number;
} | null | undefined): number {
  if (!u) return 0;
  const r = u.rewardsCashbackByTier || {};
  const bronze = Number(r.bronze) || 0;
  const silver = Number(r.silver) || 0;
  const gold = Number(r.gold) || 0;
  const totalCashback = Math.round((bronze + silver + gold) * 100) / 100;
  const basePoints = computeDisplayPoints(bronze, silver, gold, totalCashback);
  const promoCoins = Number(u.promoCoins) || 0;
  const referralCoins = Number(u.referralCoins) || 0;
  return basePoints + promoCoins + referralCoins;
}

export function resolveUserCoinBalances(u: {
  rewardsCashbackByTier?: { bronze?: number; silver?: number; gold?: number };
  promoCoins?: number;
  referralCoins?: number;
  coinsRedeemed?: number;
  coinsRedemptionPending?: number;
} | null | undefined): UserCoinBalances {
  const grossCoins = computeGrossCoinsFromUserDoc(u);
  const coinsRedeemed = Math.max(0, Number(u?.coinsRedeemed) || 0);
  const coinsRedemptionPending = Math.max(0, Number(u?.coinsRedemptionPending) || 0);
  const locked = coinsRedeemed + coinsRedemptionPending;
  const withdrawableCoins = Math.max(0, grossCoins - locked);
  const displayCoins = withdrawableCoins;
  return {
    grossCoins,
    coinsRedeemed,
    coinsRedemptionPending,
    withdrawableCoins,
    displayCoins,
  };
}
