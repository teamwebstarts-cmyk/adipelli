/**
 * `/users/*` endpoints: profile, onboarding, OTP flows, recent locations.
 */

import { MOCK_USER } from "../config";
import { ok, type MockHandler, type MockRequest } from "../router";

type MockRecentLocation = {
  id: string;
  type: "Home" | "Work" | "Other";
  label?: string;
  address: string;
  lat: number;
  lng: number;
  timestamp?: string;
};

/** In-memory mutable profile so edits made in the app stick for the session. */
const profile: Record<string, any> & { recentLocations: MockRecentLocation[] } = {
  ...MOCK_USER,
  interests: [...MOCK_USER.interests],
  recentLocations: [
    {
      id: "loc-home",
      type: "Home",
      label: "Home",
      address: "14 Victoria Rd, Nottingham, NG1 2EW",
      lat: 52.9548,
      lng: -1.1505,
      timestamp: new Date("2026-12-01T08:30:00.000Z").toISOString(),
    },
    {
      id: "loc-work",
      type: "Work",
      label: "Work",
      address: "1 Station St, Nottingham, NG2 3AJ",
      lat: 52.9473,
      lng: -1.1453,
      timestamp: new Date("2026-11-28T17:45:00.000Z").toISOString(),
    },
  ],
};

function isUsersRoot(request: MockRequest): boolean {
  return request.path === "users";
}

export const mockUserHandlers: MockHandler[] = [
  // GET /users → list (admin-ish screens)
  (request) => {
    if (request.method !== "get" || !isUsersRoot(request)) return null;
    return ok([profile]);
  },

  // POST /users → sign up. Always succeeds; returns the new profile.
  (request) => {
    if (request.method !== "post" || !isUsersRoot(request)) return null;
    const body = (request.body ?? {}) as { userDetails?: Record<string, unknown> };
    const details = body.userDetails ?? {};
    Object.assign(profile, {
      ...MOCK_USER,
      email: (details.email as string) ?? MOCK_USER.email,
      name: (details.name as string) ?? MOCK_USER.name,
      phone: (details.phone as string) ?? MOCK_USER.phone,
      // A brand-new signup should still be able to walk straight into the app.
      onboardingCompleted: true,
    });
    return ok({ user: profile, referral: null });
  },

  // POST /users/bulk
  (request) => {
    if (request.method !== "post" || request.path !== "users/bulk") return null;
    return ok([profile]);
  },

  // POST /users/send-verification-code (+ phone variant) → always succeeds
  (request) => {
    if (request.method !== "post") return null;
    if (
      request.path === "users/send-verification-code" ||
      request.path === "users/send-phone-verification-code" ||
      request.path === "users/send-verification-code-for-deletion" ||
      request.path === "users/send-phone-verification-code-for-deletion" ||
      request.path === "users/send-forgot-password-code"
    ) {
      return ok({
        message: "Verification code sent. In demo mode use 123456.",
        email: profile.email,
        phone: profile.phone,
        expiresIn: 600,
      });
    }
    return null;
  },

  // POST /users/verify-email | verify-phone → accept any code
  (request) => {
    if (request.method !== "post") return null;
    if (request.path === "users/verify-email" || request.path === "users/verify-phone") {
      return ok({ message: "Verified", email: profile.email, phone: profile.phone, verified: true });
    }
    return null;
  },

  // POST /users/reset-password → success
  (request) => {
    if (request.method !== "post" || request.path !== "users/reset-password") return null;
    return ok({ message: "Password updated" });
  },

  // POST /users/update-email | update-phone
  (request) => {
    if (request.method !== "post") return null;
    if (request.path === "users/update-email") {
      const body = (request.body ?? {}) as { newEmail?: string };
      if (body.newEmail) profile.email = body.newEmail;
      return ok({ message: "Email updated", email: profile.email });
    }
    if (request.path === "users/update-phone") {
      const body = (request.body ?? {}) as { newPhone?: string };
      if (body.newPhone) profile.phone = body.newPhone;
      return ok({ message: "Phone updated", phone: profile.phone });
    }
    return null;
  },

  // PUT /users/:id/password
  (request) => {
    if (request.method !== "put" || !/^users\/[^/]+\/password$/.test(request.path)) return null;
    return ok({ message: "Password updated" });
  },

  // Recent locations: /users/:id/recent-locations[/:locId]
  (request) => {
    const match = /^users\/([^/]+)\/recent-locations(?:\/([^/]+))?$/.exec(request.path);
    if (!match) return null;
    const [, , locationId] = match;

    if (request.method === "get") {
      return ok(profile.recentLocations);
    }
    if (request.method === "post") {
      const body = (request.body ?? {}) as { location?: Record<string, unknown> };
      const incoming = body.location ?? {};
      const created = {
        id: String(incoming.id ?? `loc-${Date.now()}`),
        type: (incoming.type as "Home" | "Work" | "Other") ?? "Other",
        address: String(incoming.address ?? ""),
        lat: Number(incoming.lat ?? 0),
        lng: Number(incoming.lng ?? 0),
        label: incoming.label as string | undefined,
        timestamp: new Date().toISOString(),
      };
      profile.recentLocations = [created, ...profile.recentLocations].slice(0, 6);
      return ok(profile.recentLocations);
    }
    if (request.method === "delete" && locationId) {
      profile.recentLocations = profile.recentLocations.filter((row) => row.id !== locationId);
      return ok({ success: true });
    }
    return null;
  },

  // PUT /users/:id/push-token, DELETE /users/:id/push-token
  (request) => {
    if (!/^users\/[^/]+\/push-token$/.test(request.path)) return null;
    if (request.method === "put" || request.method === "delete") return ok({ success: true });
    return null;
  },

  // DELETE /users/:id → account deletion
  (request) => {
    if (request.method !== "delete" || !/^users\/[^/]+$/.test(request.path)) return null;
    return ok({ message: "Account deleted", deleted: profile });
  },

  // GET /users/:id → single profile (must come last; the list check above is exact)
  (request) => {
    if (request.method !== "get" || !/^users\/[^/]+$/.test(request.path)) return null;
    return ok(profile);
  },
];

/** Exposed so screens that read the current user see the latest edits. */
export function getMockProfile() {
  return profile;
}
