/** Generic issue report - can be used for products, orders, or any entity */
export type IssueStatus = "open" | "in_progress" | "resolved" | "closed";

export interface IIssueComment<TId = string> {
  _id?: TId;
  userId: TId;
  text: string;
  role: "user" | "admin";
  createdAt: Date;
}

export interface IIssue<TId = string> {
  _id?: TId;
  /** Entity type: product, order, store, etc. - for generic reuse */
  entityType: string;
  /** ID of the entity (e.g. productId) */
  entityId: TId;
  /** User who raised the issue */
  userId: TId;
  /** Issue description */
  description: string;
  status: IssueStatus;
  /** Conversation between user and admin */
  comments: IIssueComment<TId>[];
  createdAt: Date;
  updatedAt: Date;
}
