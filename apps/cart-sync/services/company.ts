import { apiWithAuth } from "./utils";
import { memoizeFind, memoizeGet } from "./cache";

export interface ICompany {
  _id?: string;
  name: string;
  storeCategories: string[]; // category IDs
}

export class CompanyService {
  private readonly mfind!: ReturnType<typeof memoizeFind<ICompany[]>>;
  private readonly mget!: ReturnType<typeof memoizeGet<ICompany>>;

  constructor(private readonly mountPath: string) {
    this.mfind = memoizeFind<ICompany[]>(this.mountPath);
    this.mget = memoizeGet<ICompany>(this.mountPath);
  }

  async find(queryParams?: { [key: string]: any }): Promise<ICompany[]> {
    return await this.mfind(queryParams);
  }

  async get(entityId: string): Promise<ICompany | undefined> {
    return await this.mget(entityId);
  }

  async add(properties: { [key: string]: any }): Promise<ICompany> {
    this.clearCache();
    return (await apiWithAuth.post(this.mountPath, properties)) as ICompany;
  }

  async modify(entityId: string, properties: { [key: string]: any }): Promise<ICompany> {
    this.clearCache();
    return (await apiWithAuth.put(`${this.mountPath}/${entityId}`, properties)) as ICompany;
  }

  async delete(entityId: string): Promise<ICompany> {
    this.clearCache();
    return (await apiWithAuth.delete(`${this.mountPath}/${entityId}`)) as ICompany;
  }

  private clearCache() {
    const c1 = this.mfind.cache;
    c1 && typeof c1.clear === "function" && c1.clear();

    const c2 = this.mget.cache;
    c2 && typeof c2.clear === "function" && c2.clear();
  }
}

