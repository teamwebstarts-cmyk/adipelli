/**
 * Mock auth responses — sign-in, sign-up, OTP, password reset, plus
 * a `getUserInfo` user object that mirrors the `IUser` wire shape
 * the Find app expects after authentication.
 */

import { userAvatar } from "./images";
import { newId } from "./helpers";

export const MOCK_USER = {
  _id: "user_mock_frank_001",
  role: "customer" as const,
  userCode: "cus3923403",
  email: "frank.coleman@example.com",
  phone: "+14155550199",
  name: "Frank Coleman",
  emailVerified: true,
  phoneVerified: true,
  authType: "local" as const,
  profile: {
    address: {
      street: "100 Market St",
      city: "San Francisco",
      state: "CA",
      zip: "94103",
      geo: { type: "Point", coordinates: [-122.4194, 37.7749] },
    },
  },
  age: 28,
  interests: ["coffee", "fitness", "tech", "food"],
  onboardingCompleted: true,
  createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
  updatedAt: new Date().toISOString(),
  timezone: "America/Los_Angeles",
  promoCoins: 320,
  rewardsCashbackByTier: { bronze: 18.4, silver: 12.45, gold: 0 },
  avatar: userAvatar(7, "men"),
};

export const MOCK_AUTH_TOKEN = "mock-jwt-token-frank-coleman-2026";

export const MOCK_SIGN_IN_RESPONSE = {
  authToken: MOCK_AUTH_TOKEN,
  user: MOCK_USER,
};

export const MOCK_SIGN_UP_RESPONSE = {
  user: MOCK_USER,
  referral: { code: "FRANK-2026" },
};

export const MOCK_SESSION_RESPONSE = {
  token: MOCK_AUTH_TOKEN,
  user: MOCK_USER,
};

export const MOCK_OTP_RESPONSE = {
  message: "Verification code sent",
  email: MOCK_USER.email,
  expiresIn: 300,
};

export const MOCK_FORGOT_PASSWORD_RESPONSE = {
  message: "Password reset code sent",
  email: MOCK_USER.email,
  expiresIn: 600,
};

export const MOCK_RESET_PASSWORD_RESPONSE = {
  message: "Password updated",
  userId: MOCK_USER._id,
};

export const MOCK_GENERIC_SUCCESS = { success: true };

export function makeUserFromId(id: string) {
  // The session manager calls `userService.get(user._id)` on startup.
  // We synthesize a user object keyed off the requested id so different
  // logins can show different identities.
  return {
    ...MOCK_USER,
    _id: id,
    name: id === MOCK_USER._id ? MOCK_USER.name : `Mock User ${id.slice(-4)}`,
  };
}
