/**
 * `/notifications/*` endpoints.
 */

import { MOCK_STORES } from "../data/catalog";
import { MOCK_USER } from "../config";
import { matchId, ok, type MockHandler, type MockRequest } from "../router";

function isoHoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

const notifications = [
  {
    _id: "mock-notif-1",
    userId: MOCK_USER._id,
    channel: "inapp" as const,
    title: "Coffee streak almost complete!",
    body: "One more coffee at Daily Grind and your next one is free.",
    read: false,
    data: { screen: "coffee-streak", storeId: MOCK_STORES[6]._id },
    createdAt: isoHoursAgo(2),
  },
  {
    _id: "mock-notif-2",
    userId: MOCK_USER._id,
    channel: "inapp" as const,
    title: "New deals near you",
    body: `${MOCK_STORES[0].name} just added 12 new offers within 1 mile.`,
    read: false,
    data: { screen: "top-deals-list" },
    createdAt: isoHoursAgo(7),
  },
  {
    _id: "mock-notif-3",
    userId: MOCK_USER._id,
    channel: "inapp" as const,
    title: "You earned 45 coins",
    body: "Your receipt from Victoria Convenience Store was approved.",
    read: false,
    data: { screen: "digital-receipts", receiptId: "mock-receipt-1" },
    createdAt: isoHoursAgo(26),
  },
  {
    _id: "mock-notif-4",
    userId: MOCK_USER._id,
    channel: "inapp" as const,
    title: "Referral reward credited",
    body: "Jordan joined with your code — $5 added to your wallet.",
    read: true,
    data: { screen: "wallet" },
    createdAt: isoHoursAgo(52),
  },
  {
    _id: "mock-notif-5",
    userId: MOCK_USER._id,
    channel: "inapp" as const,
    title: "Silver tier unlocked",
    body: "You reached silver tier. Cashback rate increased to 1.2%.",
    read: true,
    data: { screen: "rewards" },
    createdAt: isoHoursAgo(96),
  },
];

export const mockNotificationHandlers: MockHandler[] = [
  // GET /notifications
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "notifications") return null;
    return ok(notifications);
  },

  // GET /notifications/unread
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "notifications/unread") return null;
    return ok(notifications.filter((row) => !row.read));
  },

  // GET /notifications/unread-count
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "notifications/unread-count") return null;
    return ok({
      userId: MOCK_USER._id,
      count: notifications.filter((row) => !row.read).length,
    });
  },

  // PUT /notifications/:id/read
  (request: MockRequest) => {
    if (request.method !== "put") return null;
    const match = /^notifications\/([^/]+)\/read$/.exec(request.path);
    if (!match) return null;
    const notificationId = decodeURIComponent(match[1]);
    const notification = notifications.find((row) => row._id === notificationId);
    if (notification) notification.read = true;
    return ok(notification ?? notifications[0]);
  },

  // PUT /notifications/mark-all-read
  (request: MockRequest) => {
    if (request.method !== "put" || request.path !== "notifications/mark-all-read") return null;
    let modifiedCount = 0;
    for (const notification of notifications) {
      if (!notification.read) {
        notification.read = true;
        modifiedCount += 1;
      }
    }
    return ok({ modifiedCount });
  },

  // POST /notifications  (create) and /notifications/smart-nearby
  (request: MockRequest) => {
    if (request.method !== "post") return null;
    if (request.path === "notifications/smart-nearby") {
      return ok({ created: false, reason: "already_notified" });
    }
    if (request.path === "notifications") {
      return ok(notifications[0]);
    }
    return null;
  },

  // GET /notifications/:id
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const notificationId = matchId(request.path, "notifications");
    if (!notificationId) return null;
    return ok(notifications.find((row) => row._id === notificationId) ?? notifications[0]);
  },

  // PATCH /notifications/:id, DELETE /notifications/:id
  (request: MockRequest) => {
    if (request.method !== "patch" && request.method !== "delete") return null;
    const notificationId = matchId(request.path, "notifications");
    if (!notificationId) return null;
    return ok({ success: true, _id: notificationId });
  },
];
