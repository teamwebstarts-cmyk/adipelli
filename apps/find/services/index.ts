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
import { Search } from "./search";
import {Store} from "./store"
import { CategoryService } from "./category"; // <-- newly added

export * from "./utils";

// Define mount paths
const userMountPath = "users";
const authMountPath = "auth";
const sessionMountPath = "session";
const productMountPath = "products"
const searchMountPath = "search"
const storeMountPath = "stores"
const inventoryMountPath = "inventories"; // <-- matches backend router prefix ('/inventory')


const categoryMountPath = "categories"; // <-- newly added



// Export APIs centrally

export const userService = new User(userMountPath);
export const authService = new Auth(authMountPath);
export const sessionService = new Session(sessionMountPath)
export const productService = new Product(productMountPath)
export const searchService = new Search(searchMountPath)
export const storeService = new Store(storeMountPath)
// new export for inventoryService
export const inventoryService = new Inventory(inventoryMountPath);
export const categoryService = new CategoryService(categoryMountPath); // <-- newly added

