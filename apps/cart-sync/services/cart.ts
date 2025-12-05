import { apiWithoutAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import {ICart, ICartItem, CartItemStatus} from "@adipeli/shared-types/src/cart"

export class Cart {
  private readonly mfind!: ReturnType<typeof memoizeFind<ICart[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<ICart>>;


  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<ICart[]>(this.mountPath);
    this.mget = memoizeGet<ICart>(this.mountPath);
  }

  async find(queryParams?: { ownerId?: string; storeId?: string; name?: string } & { [key: string]: any }): Promise<ICart[]> {
    // Use apiWithoutAuth directly instead of memoized function (which uses apiWithAuth)
    return await apiWithoutAuth.get(this.mountPath, { params: queryParams }) as ICart[];
  }

  async add(properties: { ownerId?: string; storeId?: string; name?: string; items?: ICartItem[]; metadata?: { [key: string]: any } }): Promise<ICart> {
    this.clearCache();
    return await apiWithoutAuth.post(this.mountPath, properties) as ICart;
  }

  async get(entityId: string): Promise<ICart | undefined> {
    // Use apiWithoutAuth directly instead of memoized function (which uses apiWithAuth)
    return await apiWithoutAuth.get(`${this.mountPath}/${entityId}`) as ICart | undefined;
  }

  async delete(entityId: string): Promise<ICart> {
    this.clearCache();
    return await apiWithoutAuth.delete(`${this.mountPath}/${entityId}`) as ICart;
  }

  async update(entityId: string, properties: { name?: string; metadata?: { [key: string]: any } }): Promise<ICart> {
    this.clearCache();
    return await apiWithoutAuth.put(`${this.mountPath}/${entityId}`, properties) as ICart;
  }

  // Get cart by storeId and ownerId (convenience method)
  async getByStoreAndOwner(storeId: string, ownerId: string): Promise<ICart | undefined> {
    try {
      return await apiWithoutAuth.get(`${this.mountPath}/store/${storeId}/owner/${ownerId}`) as ICart;
    } catch (error: any) {
      // If the backend returns a 404 or similar for "not found", return undefined
      if (error.response && error.response.status === 404) {
        return undefined;
      }
      throw error; // Re-throw other errors
    }
  }

  async addItem(cartId: string, item: { productId: string; qty?: number; status?: CartItemStatus }): Promise<ICart> {
    this.clearCache();
    return await apiWithoutAuth.post(`${this.mountPath}/${cartId}/items`, item) as ICart;
  }

  async updateItem(cartId: string, productId: string, properties: { qty?: number; status?: CartItemStatus }): Promise<ICart> {
    this.clearCache();
    return await apiWithoutAuth.put(`${this.mountPath}/${cartId}/items/${productId}`, properties) as ICart;
  }

  async removeItem(cartId: string, productId: string): Promise<ICart> {
    this.clearCache();
    return await apiWithoutAuth.delete(`${this.mountPath}/${cartId}/items/${productId}`) as ICart;
  }

  async clearItems(cartId: string): Promise<ICart> {
    this.clearCache();
    return await apiWithoutAuth.delete(`${this.mountPath}/${cartId}/items`) as ICart;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}

