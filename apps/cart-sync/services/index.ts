// Import entity modules

import { User } from "./user";
import { Auth } from "./auth";
import { Session } from "./session";
import { Product } from "./product";
import { Cart } from "./cart";
import { Inventory } from "./inventory";
import { Purchase } from "./purchase";
import { Organization } from "./organization";
import { Event } from "./event";
import { AdCampaign } from "./adCampaign";
import { Notification } from "./notification";
import { Store } from "./store";
import { Upload } from "./upload";
import { PasswordReset } from "./passwordReset";
import { CategoryService } from "./category";
import { CompanyService } from "./company";
import { issueService } from "./issue";
import { streakService } from "./streak";
import { StoreProductConfigService } from "./storeProductConfig";

export * from "./utils";
export { session } from "./sessionManager";
export { apiBaseUrl } from "./config";
export { makeSseApi } from "./sse";
// Lazy export for pushNotificationService to avoid loading expo-notifications in Expo Go
export { pushNotificationService } from "./pushNotification";

// Define mount paths
const userMountPath = "users";
const authMountPath = "auth";
const sessionMountPath = "session";
const productMountPath = "products";
const storeMountPath = "stores";
const inventoryMountPath = "inventories";
const cartMountPath = "carts";
const purchaseMountPath = "purchases";
const notificationMountPath = "notifications";
const adCampaignMountPath = "ad-campaigns";
const passwordResetMountPath = "password-reset";
const categoryMountPath = "categories";
const companyMountPath = "companies";
const storeProductConfigMountPath = "store-product-configs";

// Export APIs centrally

export const userService = new User(userMountPath);
export const authService = new Auth(authMountPath);
export const sessionService = new Session(sessionMountPath);
export const productService = new Product(productMountPath);
export const inventoryService = new Inventory(inventoryMountPath);
export const storeService = new Store(storeMountPath);
export const cartService = new Cart(cartMountPath);
export const purchaseService = new Purchase(purchaseMountPath);
export const notificationService = new Notification(notificationMountPath);
export const adCampaignService = new AdCampaign(adCampaignMountPath);
export const uploadService = new Upload("upload");
export const passwordResetService = new PasswordReset(passwordResetMountPath);
export const categoryService = new CategoryService(categoryMountPath);
export const companyService = new CompanyService(companyMountPath);
export const storeProductConfigService = new StoreProductConfigService(storeProductConfigMountPath);
export { issueService };
export { streakService };

