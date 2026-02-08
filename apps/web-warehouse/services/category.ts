import { apiWithAuth } from './utils';
import type { ICategory } from '@adipeli/shared-types/src/category';

class CategoryService {
    private baseUrl: string;

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl;
    }

    async getAll(params?: any): Promise<ICategory[]> {
        return await apiWithAuth.get(this.baseUrl, { params });
    }

    async find(params?: any): Promise<ICategory[]> {
        return await this.getAll(params);
    }
}

export const categoryService = new CategoryService('/categories');
