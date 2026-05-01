import { Response } from "express";
import { Exception } from "./exception";

/**
 * Stable machine-readable codes for clients (toasts, logging, branching).
 * Human copy always comes from `message`.
 */
export const ApiErrorCode = {
  INVALID_INPUT: "INVALID_INPUT",
  INVALID_DATA: "INVALID_DATA",
  NOT_FOUND: "NOT_FOUND",
  ALREADY_EXISTS: "ALREADY_EXISTS",
  FORBIDDEN: "FORBIDDEN",
  UNAUTHORIZED: "UNAUTHORIZED",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  SESSION_CONFLICT: "SESSION_CONFLICT",
  VALIDATION_FAILED: "VALIDATION_FAILED",
  INVALID_VALUE: "INVALID_VALUE",
  DUPLICATE_KEY: "DUPLICATE_KEY",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ApiErrorCodeType = (typeof ApiErrorCode)[keyof typeof ApiErrorCode];

export type ApiErrorBody = {
  success: false;
  code: ApiErrorCodeType;
  message: string;
  errors?: Array<{ path?: string; message: string }>;
  details?: unknown;
};

/** Heuristic: InvalidData used for JWT/auth token problems vs validation/business rules */
export function invalidDataLooksLikeAuth(message: string): boolean {
  const m = (message || "").toLowerCase();
  return (
    m.includes("authtoken") ||
    (m.includes("token") && m.includes("expir")) ||
    m.includes("jwt") ||
    m.includes("invalid token") ||
    (m.includes("session") &&
      (m.includes("invalid") || m.includes("expir")))
  );
}

export function getHttpStatusForException(ex: Exception): number {
  switch (ex.type) {
    case Exception.Type.InvalidParam:
      return 400;
    case Exception.Type.NotFound:
      return 404;
    case Exception.Type.AlreadyExists:
      return 409;
    case Exception.Type.AuthFailed:
      return 403;
    case Exception.Type.InvalidData:
      return invalidDataLooksLikeAuth(ex.message) ? 401 : 400;
    case Exception.Type.SessionConflict:
      return 409;
    case Exception.Type.InternalError:
    default:
      return 500;
  }
}

export function getApiCodeForException(ex: Exception): ApiErrorCodeType {
  switch (ex.type) {
    case Exception.Type.InvalidParam:
      return ApiErrorCode.INVALID_INPUT;
    case Exception.Type.NotFound:
      return ApiErrorCode.NOT_FOUND;
    case Exception.Type.AlreadyExists:
      return ApiErrorCode.ALREADY_EXISTS;
    case Exception.Type.AuthFailed:
      return ApiErrorCode.FORBIDDEN;
    case Exception.Type.InvalidData:
      return invalidDataLooksLikeAuth(ex.message)
        ? ApiErrorCode.TOKEN_EXPIRED
        : ApiErrorCode.INVALID_DATA;
    case Exception.Type.SessionConflict:
      return ApiErrorCode.SESSION_CONFLICT;
    case Exception.Type.InternalError:
    default:
      return ApiErrorCode.INTERNAL_ERROR;
  }
}

export function buildApiErrorBody(
  code: ApiErrorCodeType,
  message: string,
  extras?: { errors?: ApiErrorBody["errors"]; details?: unknown }
): ApiErrorBody {
  return {
    success: false,
    code,
    message,
    ...(extras?.errors?.length ? { errors: extras.errors } : {}),
    ...(extras?.details !== undefined ? { details: extras.details } : {}),
  };
}

/**
 * Shared JSON error responses for controllers that catch explicitly (outside Express error middleware).
 */
export function sendControllerError(
  res: Response,
  error: unknown,
  logUnexpected?: (msg: string, meta?: Record<string, unknown>) => void
): Response | void {
  if (res.headersSent) {
    return;
  }

  if (error instanceof Exception) {
    const status = getHttpStatusForException(error);
    const code = getApiCodeForException(error);
    const details =
      error.data?.length === 1
        ? error.data[0]
        : error.data?.length
          ? error.data
          : undefined;
    const body = buildApiErrorBody(code, error.message, {
      ...(details !== undefined ? { details } : {}),
    });
    return res.status(status).json(body);
  }

  const msg =
    error instanceof Error ? error.message : "Something went wrong. Please try again.";
  logUnexpected?.("[sendControllerError] Unexpected error", {
    message: msg,
    name: error instanceof Error ? error.name : typeof error,
  });
  return res
    .status(500)
    .json(buildApiErrorBody(ApiErrorCode.INTERNAL_ERROR, "Something went wrong. Please try again."));
}
