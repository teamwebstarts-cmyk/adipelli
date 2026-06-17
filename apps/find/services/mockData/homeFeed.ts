/**
 * Mock home feed — assembles the `IHomeFeedResponse` shape the home
 * dashboard consumes. The categories, stores, deals and banners are
 * drawn from the master mock data so the home page looks fully
 * populated.
 *
 * Both the top-deals rail AND the nearby-stores list respect the
 * currently-selected `categoryId` / `storeFilter`. Tapping a category
 * chip on the home screen therefore visibly reshuffles both rails, not
 * just the store cards below.
 */

import { MOCK_CATEGORIES, getCategoryById } from "./categories";
import { MOCK_STORES, withDistance } from "./stores";
import { MOCK_DEALS, MOCK_PROMO_DEALS_HELPER } from "./deals";
import { MOCK_BANNERS } from "./banners";
import { MOCK_REWARDS_WALLET } from "./rewards";
import { MOCK_NOTIFICATIONS } from "./notifications";

const DEFAULT_LAT = 37.7749;
const DEFAULT_LNG = -122.4194;

/** Map a `filterKey` (from a category chip) to the product categories
 *  that should appear in the top-deals rail. We deliberately include a
 *  few nearby categories so each chip still has a healthy list. */
const DEAL_CATEGORY_ALIASES: Record<string, string[]> = {
  cafe: ["Coffee", "Drinks", "Bakery"],
  coffee: ["Coffee", "Drinks", "Bakery"],
  gas_station: ["Gas", "Snacks", "Drinks"],
  gas: ["Gas", "Snacks", "Drinks"],
  grocery: ["Grocery", "Snacks", "Drinks", "Bakery", "Dairy", "Frozen"],
  restaurant: ["Restaurant", "Snacks", "Drinks"],
  pharmacy: ["Pharmacy", "Personal Care"],
  retail: ["Retail", "Snacks", "Drinks"],
  bakery: ["Bakery", "Coffee", "Sweets"],
  sweets: ["Sweets", "Bakery", "Drinks"],
  candy: ["Sweets", "Snacks"],
  desserts: ["Sweets", "Bakery"],
  salads: ["Restaurant", "Drinks"],
  alcohol: ["Drinks"],
  frozen: ["Frozen", "Grocery", "Snacks"],
  dairy: ["Dairy", "Drinks", "Grocery"],
  drinks: ["Drinks", "Coffee", "Snacks"],
  snacks: ["Snacks", "Sweets", "Drinks", "Bakery"],
  electronics: ["Retail"],
  clothing: ["Retail"],
  personal_care: ["Pharmacy", "Personal Care"],
};

function matchesDealCategory(deal: { category?: string; productName?: string }, filterKey?: string): boolean {
  if (!filterKey) return true;
  const aliases = DEAL_CATEGORY_ALIASES[filterKey] ?? [filterKey];
  const cat = (deal.category ?? "").toLowerCase();
  const name = (deal.productName ?? "").toLowerCase();
  return aliases.some((a) => cat.includes(a.toLowerCase()) || name.includes(a.toLowerCase()));
}

function matchesStoreCategory(store: { storeType?: string; categories?: string[]; category?: string }, filterKey?: string): boolean {
  if (!filterKey) return true;
  const aliases = DEAL_CATEGORY_ALIASES[filterKey] ?? [filterKey];
  const storeType = (store.storeType ?? "").toLowerCase();
  const cats = (store.categories ?? [store.category].filter(Boolean) as string[]).map((c) => c.toLowerCase());
  if (storeType === filterKey) return true;
  return aliases.some((a) => {
    const aLower = a.toLowerCase();
    return storeType === aLower || cats.some((c) => c.includes(aLower) || aLower.includes(c));
  });
}

export function buildHomeFeed(opts: { lat?: number; lng?: number; storeLimit?: number; dealLimit?: number; categoryId?: string; storeFilter?: string } = {}) {
  const lat = opts.lat ?? DEFAULT_LAT;
  const lng = opts.lng ?? DEFAULT_LNG;
  const storeLimit = opts.storeLimit ?? 20;
  const dealLimit = opts.dealLimit ?? 6;

  // Resolve the filter chip's filterKey from its categoryId so the same
  // "Shop by category" chip that draws a "Coffee" filterKey also drives
  // the store + deal filters below. Falls back to the raw categoryId.
  const category = opts.categoryId ? getCategoryById(opts.categoryId) : undefined;
  const filterKey: string | undefined =
    opts.storeFilter && opts.storeFilter !== "all"
      ? opts.storeFilter
      : category?.filterKey;

  // Apply the resolved filterKey to stores.
  let stores = MOCK_STORES.map((s) => withDistance(s, lat, lng));
  if (filterKey) {
    stores = stores.filter((s) => matchesStoreCategory(s, filterKey));
  }

  // Top deals for the home rail.
  //
  // The dashboard hook (`useDashboardData.setTopDeals`) filters the
  // returned `topDeals` to only rows that have a `promoProductId` set,
  // so the rail MUST contain `isPromo: true` items — those are the
  // orange "Spend $5" / coin-UI cards. We lead the list with promos and
  // then pad with non-promo deals (filtered by category) so the carousel
  // shows a healthy mix.
  const promoDealsAll = MOCK_PROMO_DEALS_HELPER.filter((d) => matchesDealCategory(d, filterKey));
  const nonPromoDealsAll = MOCK_DEALS.filter((d) => matchesDealCategory(d, filterKey) && !d.isPromo);
  // Fall back to the unfiltered promo pool if the category filter kills
  // everything (so a niche filter never empties the rail).
  const promoDeals = promoDealsAll.length > 0 ? promoDealsAll : MOCK_PROMO_DEALS_HELPER.slice(0, dealLimit);
  const nonPromoDeals = nonPromoDealsAll.length > 0 ? nonPromoDealsAll : MOCK_DEALS.slice(0, dealLimit);
  const topDeals = [
    ...promoDeals.slice(0, dealLimit),
    ...nonPromoDeals.slice(0, Math.max(0, dealLimit - promoDeals.length)),
  ];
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
