/**
 * Coffee Streak Enrollments service — Find app.
 *
 * Powers the "Coffee Streak" enrollments list screen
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
 * When the network call fails, the service throws — the screen is
 * responsible for rendering an empty / error state. The previous mock
 * fallback was removed; the screen now relies on the real API and
 * shows the existing `FyngoEmptyState` component when the user has
 * no active enrollments.
 */
import type { ICoffeeStreakEnrollment } from "@adipeli/shared-types/src/coffeeStreakEnrollment";

import { apiWithAuth } from "./utils";

export class CoffeeStreakEnrollmentsService {
  constructor(private readonly mountPath: string) {}

  /**
   * List the user's active Coffee Streak enrollments.
   *
   * @param options.route Optional override. Pass `"/coffee-streak"` to use
   *   the deals-hub route or `"/streak/enrollments"` to use the streak
   *   mount. Defaults to the service's `mountPath`.
   */
  async getEnrollments(
    options: { route?: string } = {}
  ): Promise<ICoffeeStreakEnrollment[]> {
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
        const res = await apiWithAuth.get(fallback);
        const payload = (res?.data ?? res) as
          | { enrollments?: ICoffeeStreakEnrollment[] }
          | ICoffeeStreakEnrollment[]
          | undefined;
        return unwrap(payload);
      }

      // Any other failure (network, 5xx, auth) — surface the error to
      // the caller so the screen can show its empty / error state.
      throw err;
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
