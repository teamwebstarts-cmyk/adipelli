import { apiWithAuth } from "./utils";
import type { IIssue, IssueStatus } from "@adipeli/shared-types/src/issue";

const issueMountPath = "issues";

export class Issue {
  constructor(private readonly mountPath: string) {}

  /** List issues for an entity (e.g. product). ownOnly: true = only current user's issues (used in cart-sync). */
  async list(entityType: string, entityId: string, ownOnly = true): Promise<IIssue[]> {
    return await apiWithAuth.get(this.mountPath, {
      params: { entityType, entityId, ownOnly: ownOnly ? "true" : undefined },
    }) as IIssue[];
  }

  /** Create a new issue */
  async create(entityType: string, entityId: string, description: string): Promise<IIssue> {
    return await apiWithAuth.post(this.mountPath, {
      entityType,
      entityId,
      description,
    }) as IIssue;
  }

  /** Get a single issue by ID */
  async get(id: string): Promise<IIssue> {
    return await apiWithAuth.get(`${this.mountPath}/${id}`) as IIssue;
  }

  /** Add a comment to an issue */
  async addComment(id: string, text: string): Promise<IIssue> {
    return await apiWithAuth.post(`${this.mountPath}/${id}/comments`, { text }) as IIssue;
  }

  /** Update issue status */
  async updateStatus(id: string, status: IssueStatus): Promise<IIssue> {
    return await apiWithAuth.put(`${this.mountPath}/${id}/status`, { status }) as IIssue;
  }
}

export const issueService = new Issue(issueMountPath);
