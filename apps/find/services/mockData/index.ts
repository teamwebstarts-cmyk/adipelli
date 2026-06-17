/**
 * Single import surface for the entire mock data layer.
 *
 * Most modules should import from here instead of digging into the
 * individual generator files. This keeps the public API small and
 * stable, and lets us shuffle internal files around without
 * breaking imports.
 */

import * as Images from "./images";
import * as Helpers from "./helpers";
import * as Categories from "./categories";
import * as Stores from "./stores";
import * as Products from "./products";
import * as Deals from "./deals";
import * as Banners from "./banners";
import * as Notifications from "./notifications";
import * as Wallet from "./wallet";
import * as Favorites from "./favorites";
import * as Referral from "./referral";
import * as Rewards from "./rewards";
import * as CoffeeStreak from "./coffeeStreak";
import * as Reviews from "./reviews";
import * as Tasks from "./tasks";
import * as Search from "./search";
import * as PromoProducts from "./promoProducts";
import * as Receipts from "./receipts";
import * as Auth from "./auth";
import * as HomeFeed from "./homeFeed";
import * as DealsHub from "./dealsHub";

export const MOCK_DATA = {
  images: Images,
  helpers: Helpers,
  categories: Categories,
  stores: Stores,
  products: Products,
  deals: Deals,
  banners: Banners,
  notifications: Notifications,
  wallet: Wallet,
  favorites: Favorites,
  referral: Referral,
  rewards: Rewards,
  coffeeStreak: CoffeeStreak,
  reviews: Reviews,
  tasks: Tasks,
  search: Search,
  promoProducts: PromoProducts,
  receipts: Receipts,
  auth: Auth,
  homeFeed: HomeFeed,
  dealsHub: DealsHub,
};

export {
  Images,
  Helpers,
  Categories,
  Stores,
  Products,
  Deals,
  Banners,
  Notifications,
  Wallet,
  Favorites,
  Referral,
  Rewards,
  CoffeeStreak,
  Reviews,
  Tasks,
  Search,
  PromoProducts,
  Receipts,
  Auth,
  HomeFeed,
  DealsHub,
};

// Convenience re-exports for the most commonly referenced values so
// callers can write `import { MOCK_STORES, MOCK_USER } from "..."`.
export const {
  MOCK_CATEGORIES,
  getCategoryById,
  getCategoryByFilterKey,
} = Categories;

export const {
  MOCK_STORES,
  withDistance,
  getStoreById,
  getStreakPartnerStores,
  getStoresByCategory,
  getStoresByFilterKey,
} = Stores;

export const {
  MOCK_PRODUCTS,
  getProductById,
  getProductsByStore,
  getProductsByCategory,
  searchProducts,
  getPromotionalProducts,
} = Products;

export const {
  MOCK_DEALS,
  MOCK_PROMO_DEALS_HELPER,
  getDealsByStore,
  getPromoDeals,
  getNonPromoDeals,
  getRandomDealSample,
} = Deals;

export const { MOCK_BANNERS } = Banners;
export const { MOCK_NOTIFICATIONS, getUnreadNotifications } = Notifications;
export const {
  MOCK_WALLET_INFO,
  MOCK_TRANSACTIONS,
  MOCK_WITHDRAWALS,
} = Wallet;
export const {
  MOCK_FAVORITE_STORE_IDS,
  MOCK_FAVORITE_PRODUCT_IDS,
  getFavoriteStoresList,
  getFavoriteProductsList,
} = Favorites;
export const {
  MOCK_REFERRAL_CODE,
  MOCK_REFERRAL_STATS,
  MOCK_REFERRALS,
} = Referral;
export const {
  MOCK_TIERS,
  MOCK_REWARDS_WALLET,
  MOCK_EARN_TRANSACTIONS,
  MOCK_REDEEM_TRANSACTIONS,
} = Rewards;
export const {
  MOCK_STREAK_STATUS,
  MOCK_COFFEE_STREAK_ENROLLMENTS,
  getStreakStatusForStore,
  getStreakHistoryForStore,
  getStreakPartnerStoresResponse,
  getStreakScanResponse,
} = CoffeeStreak;
export const { MOCK_REVIEWS, getReviewsByStore, getReviewStats } = Reviews;
export const { MOCK_TASKS } = Tasks;
export const {
  SEARCH_SUGGESTIONS,
  SEARCH_HISTORY,
  getSearchSuggestions,
  getSearchResponse,
  getInventoryByProductId,
  getInventoryByUpc,
} = Search;
export const { MOCK_PROMO_PRODUCTS } = PromoProducts;
export const { MOCK_RECEIPTS } = Receipts;
export const {
  MOCK_USER,
  MOCK_AUTH_TOKEN,
  MOCK_SIGN_IN_RESPONSE,
  MOCK_SIGN_UP_RESPONSE,
  MOCK_SESSION_RESPONSE,
  MOCK_OTP_RESPONSE,
  MOCK_FORGOT_PASSWORD_RESPONSE,
  MOCK_RESET_PASSWORD_RESPONSE,
  MOCK_GENERIC_SUCCESS,
  makeUserFromId,
} = Auth;
export const { buildHomeFeed } = HomeFeed;
export const {
  buildNearbyDealsResponse,
  buildPersonalizedDealsResponse,
  buildSmartBasketResponse,
  buildSmartBasketSearchResponse,
  buildSavedSmartBaskets,
} = DealsHub;
