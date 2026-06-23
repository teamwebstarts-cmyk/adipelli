import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Exception } from "../../utils/src/exception";
import logger from "../../utils/src/logger";
import {
  ApiErrorCode,
  buildApiErrorBody,
  getApiCodeForException,
  getHttpStatusForException,
  invalidDataLooksLikeAuth,
} from "../../utils/src/apiErrors";

function logRequestContext(req: Request) {
  const { baseUrl, path, method, query, headers, body, protocol } = req;
  const isProduction = process.env.NODE_ENV === "production";
  const requestDetails = {
    baseUrl,
    path,
    method,
    query,
    headers: {
      authorization: headers.authorization ? "[present]" : undefined,
      "user-agent": headers["user-agent"],
      origin: headers.origin,
      referrer: headers.referer,
    },
    protocol,
    body: isProduction ? "[redacted]" : (JSON.stringify(body, null, 2) || "").slice(0, 500),
  };
  logger.error("Request Context", requestDetails);
}

function statusForUnknownError(err: unknown): number {
  if (err instanceof Exception) {
    return getHttpStatusForException(err);
  }
  return 500;
}

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) {
    return next(err);
  }

  logRequestContext(req);

  const anyErr = err as any;
  logger.error("Error occurred", {
    message: anyErr?.message,
    stack: anyErr?.stack,
    type: err instanceof Exception ? Exception.Type[err.type] : "Unknown",
    ...(anyErr?.code !== undefined ? { code: anyErr.code } : {}),
    ...(anyErr?.path ? { path: anyErr.path } : {}),
    ...(anyErr?.data !== undefined ? { data: anyErr.data } : {}),
  });

  const isProduction = process.env.NODE_ENV === "production";

  // --- Session conflict (keep extra fields for existing clients) ---
  if (err instanceof Exception && err.type === Exception.Type.SessionConflict) {
    const conflictData = err.data && err.data.length > 0 ? err.data[0] : {};
    return res.status(409).json({
      success: false,
      code: ApiErrorCode.SESSION_CONFLICT,
      message: err.message,
      existingSession: conflictData.existingSession || null,
      userId: conflictData.userId || null,
      description:
        conflictData.message || "You are already logged in on another device.",
    });
  }

  // --- JWT (Passport / jsonwebtoken) ---
  if (err instanceof jwt.TokenExpiredError) {
    return res
      .status(401)
      .json(
        buildApiErrorBody(
          ApiErrorCode.TOKEN_EXPIRED,
          "Your session has expired. Please log in again."
        )
      );
  }
  if (err instanceof jwt.JsonWebTokenError) {
    return res
      .status(401)
      .json(
        buildApiErrorBody(
          ApiErrorCode.UNAUTHORIZED,
          "Invalid or missing authentication. Please log in again."
        )
      );
  }

  // --- App Exception ---
  if (err instanceof Exception) {
    const status = getHttpStatusForException(err);
    const code = getApiCodeForException(err);

    let details: unknown =
      err.data?.length === 1 ? err.data[0] : err.data?.length ? err.data : undefined;

    const tokenCopy =
      err.type === Exception.Type.InvalidData && invalidDataLooksLikeAuth(err.message)
        ? "Your session has expired. Please log in again."
        : err.message;

    return res.status(status).json(
      buildApiErrorBody(code, tokenCopy, {
        ...(details !== undefined ? { details } : {}),
      })
    );
  }

  // --- Mongoose validation ---
  if (anyErr?.name === "ValidationError" && anyErr.errors) {
    const errors = Object.values(anyErr.errors).map((val: any) => ({
      path: val?.path,
      message: val?.message ?? String(val),
    }));
    const message = errors.map((e) => e.message).filter(Boolean).join(". ") || "Validation failed.";
    return res.status(400).json(
      buildApiErrorBody(ApiErrorCode.VALIDATION_FAILED, message, { errors })
    );
  }

  // --- Mongoose cast ---
  if (anyErr?.name === "CastError") {
    return res.status(400).json(
      buildApiErrorBody(
        ApiErrorCode.INVALID_VALUE,
        `Invalid value for ${anyErr.path}: ${anyErr.value}`
      )
    );
  }

  // --- Duplicate key ---
  if (anyErr?.code === 11000 && anyErr.keyValue && typeof anyErr.keyValue === "object") {
    const keys = Object.keys(anyErr.keyValue);
    const key = keys[0] ?? "field";
    const value = anyErr.keyValue[key];
    return res.status(409).json(
      buildApiErrorBody(
        ApiErrorCode.DUPLICATE_KEY,
        `An account or record with this ${key} already exists.`
      )
    );
  }

  const statusCode = statusForUnknownError(err);
  const responseMessage = !isProduction
    ? `Unexpected error: ${anyErr?.message ?? String(err)}`
    : "Server error. Try again. If it repeats, contact support.";

  return res.status(statusCode).json({
    ...buildApiErrorBody(ApiErrorCode.INTERNAL_ERROR, statusCode === 500 ? responseMessage : (anyErr?.message ?? responseMessage)),
    ...(!isProduction && anyErr?.stack ? { stack: anyErr.stack } : {}),
  });
}
