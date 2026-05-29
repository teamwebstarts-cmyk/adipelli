import type { INotification } from '@adipeli/shared-types/src/notification';

import type { NotificationAccent } from './NotificationsFigmaView';
import type { NotificationIconKind } from './notificationSvgAssets';

/** Figma Webstart — Notification screen + list row + empty + detail sheet */
export const NOTIFICATION_FIGMA_NODES = {
  screen: '101:12849',
  listRow: '420:854',
  emptyOrDetail: '420:886',
} as const;

/** Figma 420:854 — type icon tile (SVG artboard 45×45, rendered smaller on device). */
export const NOTIFICATION_ROW_ICON_PT = 40;
export const NOTIFICATION_ROW_ICON_GAP_PT = 12;
export const NOTIFICATION_ROW_H_PAD_PT = 16;
export const NOTIFICATION_ROW_V_PAD_PT = 14;
/** Body mint gradient height ratio (428 × 1040), same as Settings / Help Center. */
export const NOTIFICATION_BODY_GRAD_H_RATIO = 1040 / 428;
export const NOTIFICATION_ROW_DIVIDER_COLOR = 'rgba(233, 233, 233, 0.95)';
export const NOTIFICATION_ROW_REVIEW_BG = '#fffbf0';
export const NOTIFICATION_BODY_TALL_CHARS = 95;

export function notificationU(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function normalizeDataRecord(data: INotification['data']): Record<string, string> {
  if (!data) return {};
  if (data instanceof Map) {
    const out: Record<string, string> = {};
    data.forEach((value, key) => {
      out[String(key)] = String(value ?? '');
    });
    return out;
  }
  if (typeof data === 'object') {
    return Object.fromEntries(
      Object.entries(data as Record<string, unknown>).map(([k, v]) => [k, String(v ?? '')]),
    );
  }
  return {};
}

export function getNotificationDataType(notification: INotification): string | undefined {
  const type = normalizeDataRecord(notification.data).type;
  return type || undefined;
}

export function getNotificationDataField(notification: INotification, key: string): string | undefined {
  const value = normalizeDataRecord(notification.data)[key];
  return value || undefined;
}

/** Figma time copy — e.g. "10 Min Ago" */
export function formatNotificationTimeLabel(date: Date | string | undefined): string {
  if (!date) return 'Just Now';
  const now = new Date();
  const notificationDate = new Date(date);
  const diffInSeconds = Math.floor((now.getTime() - notificationDate.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Just Now';
  if (diffInSeconds < 3600) {
    const mins = Math.floor(diffInSeconds / 60);
    return mins === 1 ? '1 Min Ago' : `${mins} Min Ago`;
  }
  if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return hours === 1 ? '1 Hour Ago' : `${hours} Hours Ago`;
  }
  if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    return days === 1 ? '1 Day Ago' : `${days} Days Ago`;
  }
  const weeks = Math.floor(diffInSeconds / 604800);
  return weeks === 1 ? '1 Week Ago' : `${weeks} Weeks Ago`;
}

export function getNotificationAccent(notification: INotification): NotificationAccent {
  const type = getNotificationDataType(notification)?.toLowerCase();
  const title = notification.title?.toLowerCase() || '';
  const body = notification.body?.toLowerCase() || '';

  if (
    type === 'out_of_stock' ||
    type === 'critical_stock' ||
    title.includes('out of stock') ||
    body.includes('out of stock') ||
    title.includes('critical stock')
  ) {
    return 'alert';
  }

  if (
    type === 'low_stock' ||
    title.includes('low stock') ||
    body.includes('low stock')
  ) {
    return 'alert';
  }

  if (
    type === 'product_pending_approval' ||
    type === 'store_pending' ||
    title.includes('pending approval') ||
    title.includes('under review') ||
    body.includes('pending approval') ||
    body.includes('under review')
  ) {
    return 'pending';
  }

  if (
    type === 'store_approved' ||
    type === 'product_approved' ||
    title.includes('approved') ||
    body.includes('approved') ||
    body.includes('verified') ||
    title.includes('store approved') ||
    title.includes('product approved')
  ) {
    return 'success';
  }

  if (type === 'streak_reminder' || type === 'smart_nearby') {
    return 'success';
  }

  return 'success';
}

export function isNotificationBodyTall(body: string): boolean {
  return body.trim().length > NOTIFICATION_BODY_TALL_CHARS;
}

export function getNotificationIconKind(notification: INotification): NotificationIconKind {
  const type = getNotificationDataType(notification)?.toLowerCase();
  const title = notification.title?.toLowerCase() || '';

  if (type === 'low_stock' || title.includes('low stock')) {
    return 'low_stock';
  }

  if (
    type === 'product_pending_approval' ||
    type === 'store_pending' ||
    title.includes('under review') ||
    title.includes('pending approval')
  ) {
    return 'product_review';
  }

  if (type === 'store_approved' || title.includes('store approved')) {
    return 'store_approved';
  }

  if (type === 'product_approved' || title.includes('product approved')) {
    return 'product_approved';
  }

  if (
    type === 'out_of_stock' ||
    type === 'critical_stock' ||
    title.includes('inventory stock') ||
    title.includes('stock summary')
  ) {
    return 'inventory_document';
  }

  return 'store_approved';
}

/** Figma 420:854 — title dot for alert/pending rows; omitted for store approved */
export function notificationShowsTitleDot(notification: INotification, accent: NotificationAccent): boolean {
  const type = getNotificationDataType(notification)?.toLowerCase();
  const title = notification.title?.toLowerCase() || '';

  if (type === 'store_approved' || title.includes('store approved')) {
    return false;
  }

  return accent === 'alert' || accent === 'pending';
}

export function notificationRowHasReviewTint(notification: INotification): boolean {
  const type = getNotificationDataType(notification)?.toLowerCase();
  const title = notification.title?.toLowerCase() || '';

  return (
    type === 'product_pending_approval' ||
    type === 'store_pending' ||
    title.includes('under review') ||
    title.includes('pending approval')
  );
}
