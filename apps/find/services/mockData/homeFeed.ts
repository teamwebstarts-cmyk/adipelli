/**
 * Mock home feed — assembles the `IHomeFeedResponse` shape the home
 * dashboard consumes. The categories, stores, deals and banners are
 * drawn from the master mock data so the home page looks fully
 * populated.
 */

import { MOCK_CATEGORIES } from "./categories";
import { MOCK_STORES, withDistance } from "./stores";
import { MOCK_DEALS, MOCK_PROMO_DEALS_HELPER } from "./deals";
import { MOCK_BANNERS } from "./banners";
import { MOCK_REWARDS_WALLET } from "./rewards";
import { MOCK_NOTIFICATIONS } from "./notifications";

const DEFAULT_LAT = 37.7749;
const DEFAULT_LNG = -122.4194;

export function buildHomeFeed(opts: { lat?: number; lng?: number; storeLimit?: number; dealLimit?: number; categoryId?: string; storeFilter?: string } = {}) {
  const lat = opts.lat ?? DEFAULT_LAT;
  const lng = opts.lng ?? DEFAULT_LNG;
  const storeLimit = opts.storeLimit ?? 20;
  const dealLimit = opts.dealLimit ?? 6;

  // Apply filter chip if provided
  let stores = MOCK_STORES.map((s) => withDistance(s, lat, lng));
  if (opts.storeFilter && opts.storeFilter !== "all" && opts.storeFilter !== undefined) {
    stores = stores.filter((s) => s.storeType === opts.storeFilter || s.categories?.includes(opts.storeFilter as string));
  }

  // Apply category filter
  if (opts.categoryId) {
    stores = stores.filter((s) => s.categories?.some((c) => c.includes(opts.categoryId as string)) || s.category === opts.categoryId);
  }

  // Top deals for the home rail. We merge regular + promo deals so the
  // rail shows a mix of classic deals ("20% off latte") and earn-coin
  // promos ("Spend $10, get 100 coins") for visual variety.
  const regularDeals = MOCK_DEALS.slice(0, Math.max(dealLimit, 30));
  const promoDeals = MOCK_PROMO_DEALS_HELPER.slice(0, Math.max(dealLimit * 2, 12));
  const topDeals = regularDeals.slice(0, dealLimit);
  const promoTopDeals = promoDeals;

  return {
    rewardsSummary: {
      points: MOCK_REWARDS_WALLET.points,
      coins: MOCK_REWARDS_WALLET.coins,
      tier: MOCK_REWARDS_WALLET.tier,
      totalCashback: MOCK_REWARDS_WALLET.totalCashback,
      unreadNotifications: MOCK_NOTIFICATIONS.filter((n) => !n.read).length,
      promoCoins: MOCK_REWARDS_WALLET.coins,
      cashbackTotal: MOCK_REWARDS_WALLET.totalCashback,
      monthKey: MOCK_REWARDS_WALLET.monthKey,
      monthSpend: MOCK_REWARDS_WALLET.monthSpend,
    },
    categories: MOCK_CATEGORIES,
    banners: MOCK_BANNERS,
    topDeals,
    promoTopDeals,
    stores: stores.slice(0, storeLimit),
    storeFilters: [
      { key: "all", label: "All" },
      { key: "cafe", label: "Cafes" },
      { key: "gas_station", label: "Gas" },
      { key: "grocery", label: "Grocery" },
      { key: "restaurant", label: "Restaurants" },
      { key: "pharmacy", label: "Pharmacy" },
    ],
  };
}
