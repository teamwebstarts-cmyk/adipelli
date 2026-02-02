import { apiWithAuth, apiWithoutAuth } from './utils';
import { IReview, IReviewPopulated, IReviewStats } from "@adipeli/shared-types/src/review";

export class Review {
    constructor(private readonly mountPath: string = "/reviews") {}

    /**
     * Create a new review
     */
    async create(storeId: string, rating: number, comment?: string): Promise<IReviewPopulated> {
        const response = await apiWithAuth.post(this.mountPath, {
            storeId,
            rating,
            comment,
        });
        return response?.data ?? response;
    }

    /**
     * Update an existing review
     */
    async update(reviewId: string, rating: number, comment?: string): Promise<IReviewPopulated> {
        const response = await apiWithAuth.patch(`${this.mountPath}/${reviewId}`, {
            rating,
            comment,
        });
        return response?.data ?? response;
    }

    /**
     * Delete a review
     */
    async delete(reviewId: string): Promise<{ message: string }> {
        const response = await apiWithAuth.delete(`${this.mountPath}/${reviewId}`);
        return response?.data ?? response;
    }

    /**
     * Get reviews for a store with pagination
     */
    async getByStore(
        storeId: string,
        options?: { page?: number; limit?: number }
    ): Promise<{
        reviews: IReviewPopulated[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }> {
        const params = new URLSearchParams();
        if (options?.page) params.append('page', options.page.toString());
        if (options?.limit) params.append('limit', options.limit.toString());
        
        const queryString = params.toString();
        const url = `${this.mountPath}/store/${storeId}${queryString ? `?${queryString}` : ''}`;
        
        console.log("url", url);
        const response = await apiWithoutAuth.get(url);
        return response?.data ?? response;
    }

    /**
     * Get review statistics for a store
     */
    async getStats(storeId: string): Promise<IReviewStats> {
        const response = await apiWithoutAuth.get(`${this.mountPath}/store/${storeId}/stats`);
        return response?.data ?? response;
    }

    /**
     * Get current user's review for a specific store
     */
    async getByUserAndStore(storeId: string): Promise<IReviewPopulated | null> {
        try {
            const response = await apiWithAuth.get(`${this.mountPath}/store/${storeId}/user`);
            return response?.data ?? response;
        } catch (error: any) {
            // If 404 or user not authenticated, return null
            if (error?.response?.status === 404 || error?.response?.status === 401) {
                return null;
            }
            throw error;
        }
    }
}

