/**
 * Mock auth bootstrap — invoked on first app startup.
 *
 * When `MOCK_CONFIG.enabled` is true, the Find app still needs an
 * `authInfo` entry in AsyncStorage so `session.hasActiveSession()`
 * returns true and the user lands on the authenticated home screen.
 * Without this, the app would bounce to the sign-in screen because
 * the auth bootstrap would think the user is logged out.
 *
 * The bootstrap is a tiny write to AsyncStorage — it does NOT make
 * any HTTP calls of its own. The session manager will then call
 * `userService.get(user._id)` on the next render and our mock adapter
 * will return a mock user.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { AUTHINFO_KEY } from "./apiConfig";
import { MOCK_USER, MOCK_AUTH_TOKEN } from "./mockData";
import { isMockModeEnabled } from "./mockMode";

let bootstrapped = false;

export async function bootstrapMockAuth(): Promise<void> {
  if (!isMockModeEnabled()) return;
  if (bootstrapped) return;
  bootstrapped = true;

  try {
    const existing = await AsyncStorage.getItem(AUTHINFO_KEY);
    if (existing) {
      try {
        const parsed = JSON.parse(existing);
        if (parsed?.token && parsed?.user?._id) {
          // eslint-disable-next-line no-console
          console.log("[mockAuthBootstrap] Existing authInfo found — leaving as is");
          return;
        }
      } catch {
        // Fall through and write a fresh one.
      }
    }

    const authInfo = {
      token: MOCK_AUTH_TOKEN,
      user: MOCK_USER,
    };
    await AsyncStorage.setItem(AUTHINFO_KEY, JSON.stringify(authInfo));
    // eslint-disable-next-line no-console
    console.log("[mockAuthBootstrap] Wrote mock authInfo to AsyncStorage — user is signed in as", MOCK_USER.name);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[mockAuthBootstrap] Failed to write authInfo", err);
  }
}
