import { apiWithAuth } from "./utils";
import { memoizeFind, memoizeGet } from "./cache";
import { type ICategory } from "@adipeli/shared-types/src/category";

class CategoryService {
    private readonly mountPath: string;
    private readonly mfind: ReturnType<typeof memoizeFind<ICategory[]>>;
    private readonly mget: ReturnType<typeof memoizeGet<ICategory>>;

    constructor(mountPath: string) {
        this.mountPath = mountPath;
        this.mfind = memoizeFind<ICategory[]>(this.mountPath);
        this.mget = memoizeGet<ICategory>(this.mountPath);
        this.clearCache = this.clearCache.bind(this);
    }

    private clearCache() {
        const c1 = this.mfind.cache;
        c1 && typeof c1.clear === "function" && c1.clear();

        const c2 = this.mget.cache;
        c2 && typeof c2.clear === "function" && c2.clear();
    }

    async find(query: any = {}): Promise<ICategory[]> {
        return this.mfind(query);
    }

    async get(id: string): Promise<ICategory | null> {
        return this.mget(id);
    }

    async create(data: Partial<ICategory>): Promise<ICategory> {
        this.clearCache();
        return apiWithAuth.post(this.mountPath, data);
    }

    async update(id: string, data: Partial<ICategory>): Promise<ICategory> {
        this.clearCache();
        return apiWithAuth.patch(`${this.mountPath}/${id}`, data);
    }

    async remove(id: string): Promise<ICategory> {
        this.clearCache();
        return apiWithAuth.delete(`${this.mountPath}/${id}`);
    }

    async getIcons(query: string = ""): Promise<{ count: number; icons: string[] }> {
        // Cache could be added here if needed, but search is dynamic
        return apiWithAuth.get(`${this.mountPath}/icons?q=${encodeURIComponent(query)}`);
    }
}

export const categoryService = new CategoryService("/categories");

