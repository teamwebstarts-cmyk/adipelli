/**
 * Endpoint router for mock mode.
 *
 * Every entry here mirrors one real backend endpoint. Path matching is done
 * on a normalized string (no `/api/v1`, no query string, no leading slash) so
 * `POST /deals-hub/nearby-deals` arrives as `deals-hub/nearby-deals`.
 */

import { mockAuthHandlers } from "./fixtures/auth";
import { mockCategoryHandlers } from "./fixtures/category";
import { mockDealsHubHandlers } from "./fixtures/dealsHub";
import { mockFavoriteHandlers } from "./fixtures/favorite";
import { mockHomeHandlers } from "./fixtures/home";
import { mockLocationHandlers } from "./fixtures/location";
import { mockMiscHandlers } from "./fixtures/misc";
import { mockNotificationHandlers } from "./fixtures/notification";
import { mockProductHandlers } from "./fixtures/product";
import { mockPromoProductHandlers } from "./fixtures/promoProduct";
import { mockReferralHandlers } from "./fixtures/referral";
import { mockRewardsHandlers } from "./fixtures/rewards";
import { mockReviewHandlers } from "./fixtures/review";
import { mockSearchHandlers } from "./fixtures/search";
import { mockStoreHandlers } from "./fixtures/store";
import { mockUserHandlers } from "./fixtures/user";
import { mockWalletHandlers } from "./fixtures/wallet";

export type MockRouteResult = {
  data: unknown;
  status?: number;
  /** True when no handler matched (used for the `[MOCK MISS]` log). */
  missed?: boolean;
};

export type MockRequest = {
  method: string;
  path: string;
  params: Record<string, unknown>;
  body: unknown;
};

/** A handler returns `null` when it does not recognise the request. */
export type MockHandler = (request: MockRequest) => MockRouteResult | null;

export const MOCK_HANDLERS: MockHandler[] = [
  ...mockAuthHandlers,
  ...mockUserHandlers,
  ...mockHomeHandlers,
  ...mockDealsHubHandlers,
  ...mockStoreHandlers,
  ...mockProductHandlers,
  ...mockPromoProductHandlers,
  ...mockSearchHandlers,
  ...mockCategoryHandlers,
  ...mockLocationHandlers,
  ...mockRewardsHandlers,
  ...mockWalletHandlers,
  ...mockReferralHandlers,
  ...mockNotificationHandlers,
  ...mockFavoriteHandlers,
  ...mockReviewHandlers,
  ...mockMiscHandlers,
];

/**
 * Fallbacks for paths we do not model explicitly. Returning a well-shaped
 * empty value keeps screens in their "empty state" instead of crashing.
 */
function fallbackFor(request: MockRequest): MockRouteResult {
  const { method, path } = request;

  // Anything that looks like a list endpoint gets an empty array.
  const looksLikeList =
    method === "get" &&
    !/\/(my-|created|generate|stats|status|check|can-|claim-|validate)/i.test(path);

  if (looksLikeList) {
    return { data: [], status: 200, missed: true };
  }

  if (method === "delete" || method === "patch" || method === "put") {
    return { data: { success: true }, status: 200, missed: true };
  }

  if (method === "post") {
    return { data: { success: true }, status: 200, missed: true };
  }

  return { data: {}, status: 200, missed: true };
}

export function resolveMockRoute(request: MockRequest): MockRouteResult {
  for (const handler of MOCK_HANDLERS) {
    const result = handler(request);
    if (result) return result;
  }
  return fallbackFor(request);
}

// ---------------------------------------------------------------------------
// Small shared helpers used by fixtures
// ---------------------------------------------------------------------------

/** Match `prefix/anything` and return `anything`, else null. */
export function matchId(path: string, prefix: string): string | null {
  if (!path.startsWith(`${prefix}/`)) return null;
  const rest = path.slice(prefix.length + 1);
  if (!rest || rest.includes("/")) return null;
  return decodeURIComponent(rest);
}

export function ok(data: unknown): MockRouteResult {
  return { data, status: 200 };
}

export function notFound(message = "Not found"): MockRouteResult {
  return { data: { message, code: "NOT_FOUND" }, status: 200 };
}

export function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? (value as Record<string, any>) : {};
}
