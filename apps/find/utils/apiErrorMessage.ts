import type { AxiosError } from "axios";

type ErrorBody = {
  success?: boolean;
  code?: string;
  message?: string;
  error?: string;
  errors?: Array<{ path?: string; message?: string }>;
  description?: string;
};

/** Optional hints when the server sends a `code` but a generic message */
const CODE_MESSAGES: Record<string, string> = {
  TOKEN_EXPIRED: "Your session has expired. Please log in again.",
  UNAUTHORIZED: "Please log in to continue.",
  SESSION_CONFLICT: "You're already signed in on another device.",
  FORBIDDEN: "You don't have permission to do that.",
  NOT_FOUND: "We couldn't find that. It may have been removed.",
  ALREADY_EXISTS: "This already exists. Try refreshing.",
  DUPLICATE_KEY: "That value is already in use.",
  INVALID_INPUT: "Please check your input and try again.",
  INVALID_DATA: "Something in the request wasn't valid.",
  VALIDATION_FAILED: "Please fix the highlighted fields.",
  INTERNAL_ERROR: "Something went wrong on our side. Please try again.",
  RATE_LIMITED: "Too many requests. Please wait a moment.",
  MAINTENANCE: "We're doing maintenance. Please try again shortly.",
  MFA_REQUIRED: "Additional verification is required to continue.",
};

function messageFromValidationErrors(errors: unknown): string | null {
  if (!Array.isArray(errors) || errors.length === 0) return null;
  const parts = errors
    .map((e: { message?: string }) => (typeof e?.message === "string" ? e.message.trim() : ""))
    .filter(Boolean);
  return parts.length ? parts.join(" ") : null;
}

/**
 * Builds the string to show in app toasts/alerts from an Axios error.
 * Prefer the server's `message` (and structured `errors`) over generic status text.
 */
export function getApiErrorUserMessage(error: AxiosError | undefined | null): string {
  if (!error) return "Something went wrong. Please try again.";

  const existing = (error as any).userFriendlyMessage as string | undefined;
  if (existing && typeof existing === "string" && existing.trim()) {
    return existing.trim();
  }

  if (!error.response) {
    const code = String(error.code || "").toLowerCase();
    const msg = (error.message || "").toLowerCase();
    // Timeouts often surface as message "Network Error" in RN — check code first.
    if (
      code === "econnaborted" ||
      code === "etimedout" ||
      msg.includes("timeout")
    ) {
      return "The server is taking too long. Pull to refresh or try again.";
    }
    if (
      msg.includes("network error") ||
      msg.includes("network request failed") ||
      code === "err_network"
    ) {
      return "Please check your internet connection and try again.";
    }
    if (["econnrefused", "enotfound"].includes(code)) {
      return "We couldn't reach the server. Try again in a moment.";
    }
    return "Something went wrong. Please try again.";
  }

  const status = error.response.status;
  const data = error.response.data as ErrorBody | string | undefined;
  const payload = typeof data === "string" ? undefined : data;

  const serverMessage =
    typeof payload?.message === "string" ? payload.message.trim() : "";
  const description =
    typeof payload?.description === "string" ? payload.description.trim() : "";
  const code = typeof payload?.code === "string" ? payload.code.trim() : "";
  const alt = typeof payload?.error === "string" ? payload.error.trim() : "";

  const fromErrors = payload?.errors
    ? messageFromValidationErrors(payload.errors)
    : null;

  if (fromErrors) return fromErrors;
  if (serverMessage) return serverMessage;
  if (description) return description;
  if (alt) return alt;
  if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code];

  switch (status) {
    case 400:
      return "Invalid request. Please check your input.";
    case 401:
      if (code === "TOKEN_EXPIRED" || /session expired|token expired/i.test(serverMessage)) {
        return CODE_MESSAGES.TOKEN_EXPIRED;
      }
      return "Authentication failed. Check your credentials or log in again.";
    case 403:
      return "You don't have permission to do that.";
    case 404:
      return "We couldn't find what you're looking for.";
    case 408:
      return "The request took too long. Please try again.";
    case 409:
      return "This action conflicts with the current state. Try refreshing.";
    case 422:
      return "We couldn't process that request. Check your details.";
    case 429:
      return "Too many requests. Please wait a moment.";
    case 500:
    case 502:
    case 503:
    case 504:
      return "Server error. Please try again shortly.";
    default:
      return "Something went wrong. Please try again.";
  }
}
