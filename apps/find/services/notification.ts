import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import {INotification} from "@adipeli/shared-types/src/notification"

export class Notification {
  private readonly mfind!: ReturnType<typeof memoizeFind<INotification[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<INotification>>;


  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<INotification[]>(this.mountPath);
    this.mget = memoizeGet<INotification>(this.mountPath);
  }

  async find(queryParams?: { categoryId?: string } & { [key: string]: any }): Promise<INotification[]> {
    return await this.mfind(queryParams);
  }

  async add(properties: { [key: string]: any }): Promise<INotification> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as INotification;
  }

  async get(entityId: string): Promise<INotification | undefined> {
    return await this.mget(entityId);
  }

  async delete(entityId: string): Promise<INotification> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`);
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<INotification> {
    this.clearCache();
    return await apiWithAuth.patch(`${this.mountPath}/${entityId}`, properties) as INotification;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}

