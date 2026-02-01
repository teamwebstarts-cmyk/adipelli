import { Request, Response, NextFunction } from "express";
import { Exception } from "../../utils/src/exception";
import logger from "../../utils/src/logger";

// Define your getResponseCode function if not defined
function getResponseCode(err: any): number {
  switch ((err as Exception)?.type) {
    case Exception.Type.InvalidParam:
      return 400; // Bad Request
    case Exception.Type.NotFound:
      return 404; // Not Found
    case Exception.Type.AlreadyExists:
      return 409; // Conflict
    case Exception.Type.InternalError:
      return 500; // Internal Server Error
    case Exception.Type.InvalidData:
      return 401; // Unauthorized
    case Exception.Type.AuthFailed:
      return 403; // Forbidden
    case Exception.Type.SessionConflict:
      return 409; // Conflict
    default:
      return 500;
  }
}

function logRequestContext(req: Request) {
  const { baseUrl, path, method, query, headers, body, protocol } = req;
  const requestDetails = {
    baseUrl,
    path,
    method,
    query,
    headers: {
      authorization: headers.authorization,
      "user-agent": headers["user-agent"],
      origin: headers.origin,
      referrer: headers.referer,
    },
    protocol,
    body: (JSON.stringify(body, null, 2) || "").slice(0, 500), // Limit body size
  };
  logger.error("Request Context", requestDetails);
}

process.on("uncaughtException", (err: Error) => {
  logger.error("Uncaught exception", { message: err.message, stack: err.stack });
});

process.on("unhandledRejection", (reason: any, promise: Promise<any>) => {
  logger.error("Unhandled rejection", {
    reason: reason instanceof Error ? { message: reason.message, stack: reason.stack } : reason,
    promise: promise?.toString(),
  });
  // In production, you might want to exit the process
  // For now, just log it
});

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  logRequestContext(req);

  // Log the error for debugging with detailed stack and custom fields if available
  logger.error("Error occurred", {
    message: err.message,
    stack: err.stack,
    type: (err as Exception)?.type || "Unknown",
    ...(err.code ? { code: err.code } : {}),
    ...(err.path ? { path: err.path } : {}),
    ...(err.data ? { data: err.data } : {}),
  });

  // --- HANDLE SESSION CONFLICT FIRST ---
  if (err instanceof Exception && err.type === Exception.Type.SessionConflict) {
    // Extract session conflict data from the exception
    const conflictData = err.data && err.data.length > 0 ? err.data[0] : {};
    return res.status(409).json({
      code: 'SESSION_CONFLICT',
      message: err.message,
      existingSession: conflictData.existingSession || null,
      userId: conflictData.userId || null,
      description: conflictData.message || 'You are already logged in on another device.',
    });
  }

  // Determine status code
  const statusCode = getResponseCode(err);

  // Handle predictable errors
  if (err instanceof Exception && err.type === Exception.Type.InvalidData) {
    res.status(401).json({ message: "Token expired. Please log in again." });
    return;
  }

  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((val: any) => val.message);
    res.status(400).json({ message: `Validation failed: ${errors.join(". ")}` });
    return;
  }

  if (err.name === "CastError") {
    res.status(400).json({ message: `Invalid value for ${err.path}: ${err.value}` });
    return;
  }

  if (err.code === 11000) {
    const key = Object.keys(err.keyValue)[0];
    const value = err.keyValue[key];
    res.status(400).json({ message: `Duplicate key error: ${key} (${value})` });
    return;
  }

  // Handle unpredictable errors
  const responseMessage =
    process.env.NODE_ENV !== "production"
      ? `Unexpected error: ${err.message}`
      : "Server error. Try again. If it repeats, contact admin.";

  // Include the error stack in non-production environments for debugging
  res.status(statusCode).json({
    message: statusCode === 500 ? responseMessage : err.message,
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
    ...(err.data ? { data: err.data } : {}),
  });
}
