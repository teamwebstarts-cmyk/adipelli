import { apiWithAuth } from './utils';
import { memoizeFind, memoizeGet } from './cache';
import {IOrganization} from "@adipeli/shared-types/src/organization"

export class Organization {
  private readonly mfind!: ReturnType<typeof memoizeFind<IOrganization[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<IOrganization>>;


  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<IOrganization[]>(this.mountPath);
    this.mget = memoizeGet<IOrganization>(this.mountPath);
  }

  async find(queryParams?: { categoryId?: string } & { [key: string]: any }): Promise<IOrganization[]> {
    return await this.mfind(queryParams);
  }

  async add(properties: { [key: string]: any }): Promise<IOrganization> {
    this.clearCache();
    return await apiWithAuth.post(this.mountPath, properties) as IOrganization;
  }

  async get(entityId: string): Promise<IOrganization | undefined> {
    return await this.mget(entityId);
  }

  async delete(entityId: string): Promise<IOrganization> {
    this.clearCache();
    return await apiWithAuth.delete(`${this.mountPath}/${entityId}`);
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<IOrganization> {
    this.clearCache();
    return await apiWithAuth.patch(`${this.mountPath}/${entityId}`, properties) as IOrganization;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }

}

