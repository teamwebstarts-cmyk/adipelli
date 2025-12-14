// Import entity modules

import { User } from "./user";
import { Auth } from "./auth";
import { Session } from "./session";
import { Product } from "./product";
import { Cart } from "./cart";
import { Inventory } from "./inventory";
import { Organization } from "./organization";
import { Event } from "./event";
import { AdCampaign } from "./adCampaign";
import { Notification } from "./notification";
import { CategoryService } from "./category"; // <-- newly added

export * from "./utils";
export { session } from "./sessionManager";

// Define mount paths
const userMountPath = "users";
const authMountPath = "auth";
const sessionMountPath = "session";
const productMountPath = "product"
const categoryMountPath = "categories"; // <-- newly added



// Export APIs centrally

export const userService = new User(userMountPath);
export const authService = new Auth(authMountPath);
export const sessionService = new Session(sessionMountPath)
export const productService = new Product(productMountPath)
export const categoryService = new CategoryService(categoryMountPath); // <-- newly added

