/**
 * Auth + session endpoints.
 *
 * IMPORTANT: mock auth is deliberately permissive — no real credential check.
 * Any non-empty identifier (email / phone / id / username) with any non-empty
 * password succeeds, exactly as requested: the app should never block a tester
 * at the login screen.
 */

import { MOCK_TOKEN, MOCK_USER } from "../config";
import { asRecord, ok, type MockHandler, type MockRequest } from "../router";

function buildSessionPayload() {
  return {
    token: MOCK_TOKEN,
    user: MOCK_USER,
  };
}

function readIdentifier(body: unknown): string {
  const record = asRecord(body);
  const candidates = [
    record.username,
    record.email,
    record.phone,
    record.identifier,
    record.userId,
    record.userCode,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  return "";
}

/**
 * The only rejection left in mock mode: completely empty credentials.
 * This keeps basic form validation meaningful while never locking anyone out.
 */
function hasCredentials(body: unknown): boolean {
  const record = asRecord(body);
  if (readIdentifier(body)) return true;
  const password = record.password;
  return typeof password === "string" && password.length > 0;
}

export const mockAuthHandlers: MockHandler[] = [
  // POST /auth  → login (local or google)
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "auth") return null;

    const body = asRecord(request.body);
    const authType = String(body.authType ?? "local");

    // Google sign-in is auto-approved in mock mode.
    if (authType === "google") {
      return ok({ authToken: MOCK_TOKEN, user: MOCK_USER });
    }

    if (!hasCredentials(request.body)) {
      return {
        data: {
          message: "Please enter your email / phone and password.",
          code: "MISSING_CREDENTIALS",
        },
        status: 400,
      };
    }

    const identifier = readIdentifier(request.body);
    return ok({
      authToken: MOCK_TOKEN,
      // Echo the identifier back into the profile so the header greets the tester.
      user: {
        ...MOCK_USER,
        email: identifier.includes("@") ? identifier : MOCK_USER.email,
        phone: identifier.startsWith("+") || /^\d+$/.test(identifier) ? identifier : MOCK_USER.phone,
        name: identifier.includes("@")
          ? identifier.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
          : MOCK_USER.name,
      },
    });
  },

  // GET /auth → current user info
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "auth") return null;
    return ok({ user: MOCK_USER });
  },

  // POST /session → exchange authToken for a session
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "session") return null;
    return ok(buildSessionPayload());
  },

  // DELETE /session → logout
  (request: MockRequest) => {
    if (request.method !== "delete" || request.path !== "session") return null;
    return ok({ success: true });
  },
];
