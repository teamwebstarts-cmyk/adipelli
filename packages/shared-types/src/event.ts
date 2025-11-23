// ---- Constants ----
export const EVENT_TYPES = ["impression", "click", "conversion", "cart_add", "purchase_request", "sync"] as const;
export type EventType = typeof EVENT_TYPES[number];

// ---- Interfaces ----
export interface IEvent<_Id = string> {
  _id?: _Id;
  type: EventType;
  refId?: _Id;
  userId?: _Id;
  storeId?: _Id;
  createdAt?: Date;
  meta?: Map<string, string>;
}