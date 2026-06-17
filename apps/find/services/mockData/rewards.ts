/**
 * Mock rewards data — wallet (coins, points, tier), earn / redeem
 * transactions, and a small set of tier definitions used by the
 * Rewards screens.
 */

import { daysAgo, newId, randFloat, randInt } from "./helpers";

export type TierName = "bronze" | "silver" | "gold" | "platinum";

export interface MockRewardTier {
  name: TierName;
  label: string;
  color: string;
  threshold: number;
  cashbackPercent: number;
  benefits: string[];
}

export const MOCK_TIERS: MockRewardTier[] = [
  {
    name: "bronze",
    label: "Bronze",
    color: "#CD7F32",
    threshold: 0,
    cashbackPercent: 0.5,
    benefits: ["0.5% cashback on all receipts", "Exclusive in-app offers"],
  },
  {
    name: "silver",
    label: "Silver",
    color: "#C0C0C0",
    threshold: 100,
    cashbackPercent: 1.0,
    benefits: ["1.0% cashback", "Free monthly coffee", "Priority support"],
  },
  {
    name: "gold",
    label: "Gold",
    color: "#FFD700",
    threshold: 500,
    cashbackPercent: 1.5,
    benefits: ["1.5% cashback", "Free weekly coffee", "Bonus coins on promos", "Birthday gift"],
  },
  {
    name: "platinum",
    label: "Platinum",
    color: "#E5E4E2",
    threshold: 1500,
    cashbackPercent: 2.0,
    benefits: ["2.0% cashback", "Free daily coffee", "Concierge support", "Exclusive events"],
  },
];

export const MOCK_REWARDS_WALLET = {
  bronze: 18.4,
  silver: 12.45,
  gold: 0,
  totalCashback: 30.85,
  monthKey: new Date().toISOString().slice(0, 7),
  monthSpend: 248.92,
  unlockSilver: true,
  unlockGold: false,
  coins: 1280,
  points: 1280,
  tier: "silver" as TierName,
  nextTier: "gold" as TierName,
  progressPercent: 0.42,
};

const EARN_DESCRIPTIONS = [
  "Cashback from receipt at Whole Foods Market",
  "Cashback from receipt at Blue Bottle Coffee",
  "Streak day bonus at Peet's Coffee",
  "Smart Basket savings applied",
  "Cashback from receipt at CVS Pharmacy",
  "Promo coin earned on Cold Brew",
  "Cashback from receipt at Sweetgreen",
  "Referral bonus — Sarah J.",
  "Cashback from receipt at Shell Gas",
  "Promo coin earned on Cheeseburger",
  "Cashback from receipt at Trader Joe's",
  "Smart Basket savings at Safeway",
  "Cashback from receipt at Philz Coffee",
  "Streak day bonus at Souvla",
  "Cashback from receipt at Tartine Bakery",
  "Promo coin earned on Avocado Toast",
  "Cashback from receipt at Costco",
  "Cashback from receipt at Shake Shack",
  "Streak day bonus at Sightglass",
  "Cashback from receipt at Walgreens",
];

const REDEEM_DESCRIPTIONS = [
  "Redeemed 100 coins for $1 off",
  "Redeemed 500 coins for $5 off",
  "Redeemed 200 coins for free coffee",
  "Redeemed 1000 coins for $10 off",
  "Redeemed 250 coins for free pastry",
  "Redeemed 750 coins for $7.50 wallet credit",
  "Redeemed 150 coins for free coffee",
  "Redeemed 300 coins for free sandwich",
  "Redeemed 100 coins for in-app sticker pack",
  "Redeemed 2000 coins for $20 wallet credit",
  "Redeemed 100 coins for $1 wallet credit",
  "Redeemed 50 coins for charity donation",
  "Redeemed 400 coins for free month of Gold",
  "Redeemed 100 coins for $1 wallet credit",
  "Redeemed 800 coins for $8 wallet credit",
  "Redeemed 200 coins for free smoothie",
  "Redeemed 150 coins for $1.50 wallet credit",
  "Redeemed 600 coins for $6 wallet credit",
  "Redeemed 100 coins for $1 wallet credit",
  "Redeemed 300 coins for $3 wallet credit",
];

export const MOCK_EARN_TRANSACTIONS = EARN_DESCRIPTIONS.map((description, i) => ({
  _id: newId("earn_"),
  type: "earn" as const,
  amount: randInt(5, 50),
  description,
  createdAt: daysAgo(i * 0.5 + 0.1),
}));

export const MOCK_REDEEM_TRANSACTIONS = REDEEM_DESCRIPTIONS.map((description, i) => ({
  _id: newId("redeem_"),
  type: "redeem" as const,
  amount: -randInt(1, 20),
  description,
  createdAt: daysAgo(i * 0.6 + 0.05),
}));
