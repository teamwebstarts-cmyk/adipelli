import { apiWithAuth } from "./utils";
import type { IIssue, IssueStatus } from "@adipeli/shared-types/src/issue";

const issueMountPath = "issues";

export class IssueService {
  constructor(private readonly mountPath: string) {}

  async list(entityType: string, entityId: string): Promise<IIssue[]> {
    return apiWithAuth.get(this.mountPath, {
      params: { entityType, entityId },
    }) as Promise<IIssue[]>;
  }

  /** Get products that have at least one issue (admin only) */
  async getProductsWithIssues(entityType: string = "product"): Promise<
    Array<{ _id: string; name: string; category?: string; images?: string[]; issueCount: number; openCount: number; inProgressCount: number }>
  > {
    return apiWithAuth.get(`${this.mountPath}/products-with-issues`, {
      params: { entityType },
    }) as Promise<any[]>;
  }

  async create(entityType: string, entityId: string, description: string): Promise<IIssue> {
    return apiWithAuth.post(this.mountPath, {
      entityType,
      entityId,
      description,
    }) as Promise<IIssue>;
  }

  async get(id: string): Promise<IIssue> {
    return apiWithAuth.get(`${this.mountPath}/${id}`) as Promise<IIssue>;
  }

  async addComment(id: string, text: string): Promise<IIssue> {
    return apiWithAuth.post(`${this.mountPath}/${id}/comments`, { text }) as Promise<IIssue>;
  }

  async updateStatus(id: string, status: IssueStatus): Promise<IIssue> {
    return apiWithAuth.put(`${this.mountPath}/${id}/status`, { status }) as Promise<IIssue>;
  }
}

export const issueService = new IssueService(issueMountPath);
