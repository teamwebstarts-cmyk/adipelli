export * from "./config";
export * from "./sessionManager";
export * from "./utils";
export * from "./cache";

export { storeService } from "./store";
export { productService } from "./product";
export { categoryService } from "./category";
export { dashboardService } from "./dashboard";
// export * from "./userService";
// Export APIs centrally
// Define mount paths (if not already defined, or just use string literal)
// Existing services use local variables? Let's check the file content again or just add it carefully.
// The file has export statements. I'll add the instance.

import { Auth } from "./auth";

// ... existing imports

const authMountPath = "auth";
export const authService = new Auth(authMountPath);

