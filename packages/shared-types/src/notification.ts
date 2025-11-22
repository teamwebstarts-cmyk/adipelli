// ---- Constants ----
export const NOTIFICATION_CHANNELS = ["push", "email", "sms", "inapp"] as const;
export type NotificationChannel = typeof NOTIFICATION_CHANNELS[number];

// ---- Interfaces ----
export interface INotification<_Id = string> {
  _id?: _Id;
  userId: _Id;
  channel: NotificationChannel;
  title?: string;
  body?: string;
  data?: Map<string, string>;
  read?: boolean;
  createdAt?: Date;
}