export * from "./config";
export * from "./sessionManager";
export * from "./utils";
export * from "./cache";

export { storeService } from "./store";
export { productService } from "./product";
export { issueService } from "./issue";
export { categoryService } from "./category";
export { dashboardService } from "./dashboard";
export { userService } from "./user";
export { promoProductService } from "./promoProduct";

import { Auth } from "./auth";
import { sessionService } from "./session";

const authMountPath = "auth";
export const authService = new Auth(authMountPath);
export { sessionService };

