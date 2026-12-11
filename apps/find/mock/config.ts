/**
 * Mock mode switch + demo credentials.
 *
 * MOCK MODE IS ON BY DEFAULT. This build is a frontend-only demo:
 * every API call is answered locally by `mock/mockAdapter.ts`, so the app
 * works with no backend, no internet, and no database.
 *
 * To run against a real backend, set `EXPO_PUBLIC_USE_MOCKS=0`.
 */

function readEnvFlag(): boolean | null {
  try {
    const raw =
      typeof process !== "undefined" ? process.env?.EXPO_PUBLIC_USE_MOCKS : undefined;
    if (raw == null || String(raw).trim() === "") return null;
    const normalized = String(raw).trim().toLowerCase();
    if (["0", "false", "off", "no"].includes(normalized)) return false;
    if (["1", "true", "on", "yes"].includes(normalized)) return true;
    return null;
  } catch {
    return null;
  }
}

/** Mock mode is enabled unless explicitly disabled via env. */
export const MOCK_ENABLED: boolean = readEnvFlag() ?? true;

/**
 * Demo account.
 *
 * Auth in mock mode is intentionally NOT a gate: any identifier the user
 * types (email, phone, user id, or even a username) plus any password that
 * is not empty will sign in. These values are only used to prefill the form
 * and to reject a truly empty submission.
 */
/**
 * Declared without `as const` on purpose: fixtures mutate a copy of this
 * object (name/email from the login form), and the user screen also writes
 * back to it, so the fields must stay plain `string`.
 */
export const MOCK_USER: {
  _id: string;
  userCode: string;
  role: string;
  email: string;
  phone: string;
  name: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  authType: string;
  age: number;
  interests: string[];
  onboardingCompleted: boolean;
  inventoryTourViewed: boolean;
  timezone: string;
  promoCoins: number;
  referralCoins: number;
  rewardsCashbackByTier: { bronze: number; silver: number; gold: number };
  profile: {
    address: {
      street: string;
      city: string;
      state: string;
      zip: string;
      geo: { type: string; coordinates: number[] };
    };
  };
} = {
  _id: "mock-user-0001",
  userCode: "cus1000001",
  role: "customer",
  email: "demo@fyngo.app",
  phone: "+15551234567",
  name: "Anurag",
  emailVerified: true,
  phoneVerified: true,
  authType: "local",
  age: 29,
  interests: ["Grocery", "Snacks", "Coffee", "Drinks", "Bakery"],
  onboardingCompleted: true,
  inventoryTourViewed: true,
  timezone: "America/New_York",
  promoCoins: 250,
  referralCoins: 150,
  rewardsCashbackByTier: { bronze: 4.25, silver: 12.8, gold: 0 },
  profile: {
    address: {
      street: "14 Victoria Rd",
      city: "Nottingham",
      state: "NG",
      zip: "NG1 2EW",
      geo: { type: "Point", coordinates: [-1.1505, 52.9548] },
    },
  },
};

/** Shown on the sign-in screen as a hint. */
export const MOCK_LOGIN_HINT = {
  identifier: MOCK_USER.email,
  password: "Fyngo@123",
  note: "Any email / phone / ID + any password also works.",
} as const;

/** Fake bearer token persisted into AsyncStorage as `authInfo.token`. */
export const MOCK_TOKEN = "mock-session-token.fyngo.demo";

/** Default coordinates used by every mock location-aware endpoint. */
export const MOCK_HOME_COORDS = { lat: 52.9548, lng: -1.1505 } as const;

/**
 * Artificially delay mock responses (ms) so loading skeletons are visible.
 * Set to 0 for instant responses.
 */
export const MOCK_LATENCY_MS = 180;
