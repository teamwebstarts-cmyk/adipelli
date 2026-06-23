// Import entity modules

import { User } from "./user";
import { Auth } from "./auth";
import { sessionService } from "./sessionService";
import { Product } from "./product";
import { Cart } from "./cart";
import { Inventory } from "./inventory";
import { Organization } from "./organization";
import { Event } from "./event";
import { AdCampaign } from "./adCampaign";
import { Notification } from "./notification";
import { Search } from "./search";
import { Store } from "./store"
import { CategoryService } from "./category"; // <-- newly added
import { LocationService } from "./location"; // <-- newly added
import { FavoriteService } from "./favorite"; // <-- newly added
import { Review } from "./review"; // <-- newly added
import { StreakService } from "./streak";
export type { StreakHistoryItem, StreakStatusResponse, ScanReceiptResponse } from "./streak";
import { ReferralService } from "./referral";
export type {
  ReferralStats,
  ReferralRecord,
  ReferralStatus,
  CanClaimResponse,
  ClaimStatusResponse
} from "./referral";
import { WalletService } from "./wallet";
export type {
  WalletBalance,
  WalletTransaction,
  TransactionType,
  WithdrawalRecord,
  WithdrawalStatus,
  WalletInfoResponse,
  PayPalWalletInfo,
} from "./wallet";
import { StoreProductConfigService } from "./storeProductConfig";
import { taskCustomerService } from "./task";
import { purchaseRewardsService } from "./purchaseRewards";
import { DealsHubService } from "./dealsHub";
import { HomeService } from "./home";
import { PasswordReset } from "./passwordReset";
import { CoffeeStreakEnrollmentsService } from "./coffeeStreakEnrollments";
import { PromoProductService } from "./promoProduct";

export * from "./utils";
export { session } from "./sessionManager";
export * from "./ageRestriction";
export { pushNotificationService } from "./pushNotification";

// Define mount paths
const userMountPath = "users";
const authMountPath = "auth";
const productMountPath = "products"
const searchMountPath = "search"
const inventoryMountPath = "inventories"; // <-- matches backend router prefix ('/inventory')


const categoryMountPath = "categories"; // <-- newly added
const storeMountPath = "stores"; // <-- newly added
const locationMountPath = "location"; // <-- newly added
const favoriteMountPath = "favorites"; // <-- newly added
const reviewMountPath = "reviews"; // <-- newly added
const notificationMountPath = "notifications";
const adCampaignMountPath = "ad-campaigns";
const streakMountPath = "streak";
const storeProductConfigMountPath = "store-product-configs";
const dealsHubMountPath = "deals-hub";
const homeMountPath = "home";
const passwordResetMountPath = "password-reset";
const coffeeStreakEnrollmentsMountPath = "coffee-streak-enrollments";

// Export APIs centrally

export const userService = new User(userMountPath);
export const authService = new Auth(authMountPath);
export { sessionService }
export const productService = new Product(productMountPath)
export const searchService = new Search(searchMountPath)
export const storeService = new Store(storeMountPath)
// new export for inventoryService
export const inventoryService = new Inventory(inventoryMountPath);
export const categoryService = new CategoryService(categoryMountPath); // <-- newly added
export const locationService = new LocationService(locationMountPath); // <-- newly added
export const favoriteService = new FavoriteService(favoriteMountPath); // <-- newly added
export const reviewService = new Review(reviewMountPath); // <-- newly added
export const notificationService = new Notification(notificationMountPath);
export const adCampaignService = new AdCampaign(adCampaignMountPath);
export const streakService = new StreakService(streakMountPath);
export const dealsHubService = new DealsHubService(dealsHubMountPath);
export const homeService = new HomeService(homeMountPath);
export const passwordResetService = new PasswordReset(passwordResetMountPath);
export const coffeeStreakEnrollmentsService = new CoffeeStreakEnrollmentsService(
  coffeeStreakEnrollmentsMountPath
);
export const promoProductService = new PromoProductService("promo-products");
export { isActivePromo } from "./promoProduct";
export const cartService = new Cart("carts");

// Referral & Wallet services
const referralMountPath = "referral";
const walletMountPath = "wallet";
export const referralService = new ReferralService(referralMountPath);
export const walletService = new WalletService(walletMountPath);
export const storeProductConfigService = new StoreProductConfigService(storeProductConfigMountPath);
export { taskCustomerService, purchaseRewardsService };
export type { RewardsWallet } from "./task";
