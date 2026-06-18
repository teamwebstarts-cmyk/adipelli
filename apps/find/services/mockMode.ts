/**
 * Mock data mode toggle for the Fyngo Find app.
 *
 * When `MOCK_CONFIG.enabled` is `true`, every axios call made through
 * `apiWithAuth` / `apiWithoutAuth` is intercepted by `mockAxiosAdapter`
 * and answered with rich, hand-crafted mock data. This lets us test the UI
 * end-to-end without a live backend.
 *
 * Default: `enabled = true` so the user can launch the app and see
 * populated screens immediately. To turn it off, set
 * `MOCK_CONFIG.enabled = false` (or call `disableMockMode()`) — the
 * adapter is wired defensively so a `false` switch is a no-op.
 */

export type MockConfig = {
  /** When true, all API calls are intercepted by the mock adapter. */
  enabled: boolean;
  /** When true, every intercepted request is logged to the console. */
  logRequests: boolean;
};

export const MOCK_CONFIG: MockConfig = {
  enabled: false,
  logRequests: false,
};

export function isMockModeEnabled(): boolean {
  return MOCK_CONFIG.enabled === true;
}

export function enableMockMode(): void {
  MOCK_CONFIG.enabled = true;
  // eslint-disable-next-line no-console
  console.log("[FIND APP] Mock data mode ENABLED");
}

export function disableMockMode(): void {
  MOCK_CONFIG.enabled = false;
  // eslint-disable-next-line no-console
  console.log("[FIND APP] Mock data mode DISABLED — real API calls will resume on next request");
}

/**
 * Allow opting out via `process.env.EXPO_PUBLIC_FIND_MOCK_MODE=0` from a
 * `.env` file. We only honor the `0` / `false` values to disable; any
 * other value keeps mock mode on (which is the default).
 */
try {
  if (typeof process !== "undefined") {
    const envFlag = (process as any)?.env?.EXPO_PUBLIC_FIND_MOCK_MODE;
    if (envFlag === "0" || envFlag === "false" || envFlag === "FALSE") {
      MOCK_CONFIG.enabled = false;
    }
  }
} catch {
  // ignore — `process` may be undefined in some runtimes
}

// One-time banner so anyone running the app can see mock mode is active.
// We use a stable, recognizable prefix (`[FIND APP]`) to make it greppable.
if (MOCK_CONFIG.enabled) {
  // eslint-disable-next-line no-console
  console.log(
    "[FIND APP] Mock data mode ACTIVE — all API calls return mock data. " +
      "Disable via MOCK_CONFIG.enabled = false in apps/find/services/mockMode.ts"
  );
}
