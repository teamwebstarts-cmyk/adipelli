import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import {IEvent} from "@adipeli/shared-types/src/event"

export class Event {
  private readonly mfind!: ReturnType<typeof memoizeFind<IEvent[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<IEvent>>;


  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<IEvent[]>(this.mountPath);
    this.mget = memoizeGet<IEvent>(this.mountPath);
  }

  async find(queryParams?: { categoryId?: string } & { [key: string]: any }): Promise<IEvent[]> {
    return await this.mfind(queryParams);
  }

  async add(properties: { [key: string]: any }): Promise<IEvent> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as IEvent;
  }

  async get(entityId: string): Promise<IEvent | undefined> {
    return await this.mget(entityId);
  }

  async delete(entityId: string): Promise<IEvent> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`);
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<IEvent> {
    this.clearCache();
    return await apiWithAuth.patch(`${this.mountPath}/${entityId}`, properties) as IEvent;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}

