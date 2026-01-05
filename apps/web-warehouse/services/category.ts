import { apiWithAuth } from './utils';
import type { ICategory } from '@adipeli/shared-types/src/category';

class CategoryService {
    private baseUrl: string;

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl;
    }

    async getAll(): Promise<ICategory[]> {
        const response = await apiWithAuth.get(this.baseUrl);
        return response as any; // Interceptor already returns data
    }
}

export const categoryService = new CategoryService('/categories');
