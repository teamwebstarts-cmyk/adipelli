import { storeService } from "./store";
import { productService } from "./product";
import { categoryService } from "./category";

export interface DashboardStats {
    totalStores: number;
    pendingStores: number;
    totalProducts: number;
    pendingProducts: number;
    totalCategories: number;
    productsByCategory: Record<string, number>;
    stores: any[]; // Returning full stores list for client-side chart filtering
}

class DashboardService {
    // No mount path needed as we use other services

    async getStats(): Promise<DashboardStats> {
        try {
            // Parallel fetch for efficiency
            const [stores, products, categories] = await Promise.all([
                storeService.find(),
                productService.find(),
                categoryService.find()
            ]);

            // Calculate Store metrics
            const totalStores = stores.length;
            const pendingStores = stores.filter(s => (s as any).status === 'PENDING').length;

            // Calculate Product metrics
            const totalProducts = products.length;
            const pendingProducts = products.filter(p => (p as any).status === 'PENDING').length;

            // Calculate Category metrics
            const totalCategories = categories.length;

            // Products by Category (for charts)
            const productsByCategory: Record<string, number> = {};
            products.forEach(p => {
                const cat = p.category || 'Uncategorized';
                productsByCategory[cat] = (productsByCategory[cat] || 0) + 1;
            });

            return {
                totalStores,
                pendingStores,
                totalProducts,
                pendingProducts,
                totalCategories,
                productsByCategory,
                stores // Expose raw stores
            };
        } catch (error) {
            console.error("Failed to aggregate dashboard stats", error);
            throw error;
        }
    }
}

export const dashboardService = new DashboardService();
