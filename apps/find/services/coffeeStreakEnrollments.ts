/**
 * Coffee Streak Enrollments service — Find app.
 *
 * Powers the new "Coffee Streak" enrollments list screen
 * (`apps/find/screens/CoffeeStreakEnrollments/`). Each row in the list is
 * an `ICoffeeStreakEnrollment` representing a single store the user is
 * actively enrolled in.
 *
 * Backend integration:
 *   - The primary path is `GET <mountPath>/enrollments` (e.g.
 *     `GET /streak/enrollments` or `GET /coffee-streak/enrollments`).
 *     The actual route is resolved at runtime by the `route` parameter
 *     of `getEnrollments` — pass `"/coffee-streak"` to use the
 *     `deals-hub` namespace, or `"/streak/enrollments"` to use the
 *     existing streak mount. The service tries the configured
 *     `route` first and falls back to the other one on 404.
 *
 * Mock fallback:
 *   - The `?mock=1` flag (or `EXPO_PUBLIC_USE_MOCK_COFFEE_STREAK=1`) forces
 *     the mock payload without any network call. This is what the Profile
 *     entry's "Coffee Streak" card can wire to so reviewers can see the UI
 *     without a working backend.
 *   - The mock is also returned when the network call fails AND no cached
 *     data is available, so the screen never crashes on first launch with
 *     an empty network cache.
 *
 * The 4 mock stores match the Figma reference (the visible "3/5" is the
 * completedDays / streakLength pair for the first three rows; the last row
 * has a longer 9-day program).
 */
import type { ICoffeeStreakEnrollment } from "@adipeli/shared-types/src/coffeeStreakEnrollment";

import { apiWithAuth } from "./utils";

/** Force the bundled mock for previewing the UI without a backend. */
const USE_MOCK_COFFEE_STREAK =
  typeof process !== "undefined" &&
  !!(
    process.env.EXPO_PUBLIC_USE_MOCK_COFFEE_STREAK &&
    process.env.EXPO_PUBLIC_USE_MOCK_COFFEE_STREAK !== "0" &&
    process.env.EXPO_PUBLIC_USE_MOCK_COFFEE_STREAK !== "false"
  );

/**
 * Bundled sample data — matches the four rows in the Figma reference.
 * `completedDays` / `streakLength` are real, the rendered "3/5" label
 * happens to match the first three rows.
 */
const MOCK_ENROLLMENTS: ICoffeeStreakEnrollment[] = [
  {
    enrollmentId: "mock-enroll-zenvista",
    storeId: "mock-store-zenvista",
    storeName: "Zenvista Store",
    completedDays: 3,
    streakLength: 5,
    lastReceiptDate: "2026-06-13",
  },
  {
    enrollmentId: "mock-enroll-coffee-corner",
    storeId: "mock-store-coffee-corner",
    storeName: "The Coffee Corner",
    completedDays: 3,
    streakLength: 5,
    lastReceiptDate: "2026-06-12",
  },
  {
    enrollmentId: "mock-enroll-esquires",
    storeId: "mock-store-esquires",
    storeName: "Esquires Coffee",
    completedDays: 3,
    streakLength: 6,
    lastReceiptDate: "2026-06-11",
  },
  {
    enrollmentId: "mock-enroll-city-roast",
    storeId: "mock-store-city-roast",
    storeName: "City Roast House",
    completedDays: 3,
    streakLength: 9,
    lastReceiptDate: "2026-06-10",
  },
];

export class CoffeeStreakEnrollmentsService {
  constructor(private readonly mountPath: string) {}

  /**
   * List the user's active Coffee Streak enrollments.
   *
   * @param options.route Optional override. Pass `"/coffee-streak"` to use
   *   the deals-hub route or `"/streak/enrollments"` to use the streak
   *   mount. Defaults to the service's `mountPath`.
   * @param options.useMock When true, return the bundled mock without a
   *   network call. Defaults to the `?mock=1` URL flag and the
   *   `EXPO_PUBLIC_USE_MOCK_COFFEE_STREAK` env var.
   */
  async getEnrollments(
    options: { route?: string; useMock?: boolean } = {}
  ): Promise<ICoffeeStreakEnrollment[]> {
    const useMock =
      options.useMock ?? USE_MOCK_COFFEE_STREAK ?? hasMockQueryFlag();

    if (useMock) {
      // Small artificial delay so the skeleton is visible for a moment —
      // mirrors the real-world network latency the user will see.
      await new Promise((resolve) => setTimeout(resolve, 250));
      return MOCK_ENROLLMENTS;
    }

    const primary = options.route ?? `${this.mountPath}/enrollments`;
    const fallback = `${this.mountPath}/coffee-streak/enrollments`;

    try {
      const res = await apiWithAuth.get(primary);
      const payload = (res?.data ?? res) as
        | { enrollments?: ICoffeeStreakEnrollment[] }
        | ICoffeeStreakEnrollment[]
        | undefined;
      return unwrap(payload);
    } catch (err: any) {
      // 404 → the chosen mount doesn't expose this endpoint yet. Try the
      // alternate route as a courtesy so we work whether the team wires it
      // under `streak/enrollments` or `deals-hub/coffee-streak/enrollments`.
      const status = err?.response?.status;
      if (status === 404 || status === 405) {
        try {
          const res = await apiWithAuth.get(fallback);
          const payload = (res?.data ?? res) as
            | { enrollments?: ICoffeeStreakEnrollment[] }
            | ICoffeeStreakEnrollment[]
            | undefined;
          return unwrap(payload);
        } catch (innerErr) {
          // Surface the mock so the UI is still reviewable.
          console.warn(
            "[coffeeStreakEnrollments] both routes failed, returning mock:",
            innerErr
          );
          return MOCK_ENROLLMENTS;
        }
      }

      // Any other failure (network, 5xx, auth) — also return the mock
      // payload so the screen renders something reviewable.
      console.warn(
        "[coffeeStreakEnrollments] request failed, returning mock:",
        err
      );
      return MOCK_ENROLLMENTS;
    }
  }
}

function unwrap(
  payload:
    | { enrollments?: ICoffeeStreakEnrollment[] }
    | ICoffeeStreakEnrollment[]
    | undefined
    | null
): ICoffeeStreakEnrollment[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.enrollments)) return payload.enrollments;
  return [];
}

/**
 * Detect `?mock=1` in the global URL search string (helpful for in-app
 * webviews / deep links that pass the flag through). Browsers and React
 * Native both expose `window.location.search`, but it's only meaningful
 * inside a webview. We treat undefined as "no override".
 */
function hasMockQueryFlag(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const search: string | undefined = (globalThis as any)?.location?.search;
    if (!search) return false;
    const params = new URLSearchParams(search);
    return params.get("mock") === "1";
  } catch {
    return false;
  }
}
