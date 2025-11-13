import { Request, Response, NextFunction } from "express";
import { Exception } from "../../utils/src/exception";
import logger from "../../utils/src/logger";
import jwt from 'jsonwebtoken';

// Define your getResponseCode function if not defined
function getResponseCode(err: any): number {
  switch ((err as Exception)?.type) {
    case Exception.Type.InvalidParam:
    case Exception.Type.AlreadyExists:
    case Exception.Type.NotFound:
      return 404;
    case Exception.Type.InternalError:
      return 500;
    case Exception.Type.InvalidData:
      return 400;
    case Exception.Type.AuthFailed:
      return 403;
    case Exception.Type.SessionConflict:
      return 409;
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
    body: JSON.stringify(body, null, 2).slice(0, 500), // Limit body size
  };
  logger.error("Request Context", requestDetails);
}

process.on("uncaughtException", (err: Error) => {
  logger.error("Uncaught exception", { message: err.message, stack: err.stack });
});

process.on("unhandledRejection", (reason: any) => {
  logger.error("Unhandled rejection", reason);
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
    return res.status(409).json({
      code: 'SESSION_CONFLICT',
      message: err.message,
      // ...any other info you want to send
    });
  }

  // Determine status code
  const statusCode = getResponseCode(err);

  // Handle predictable errors
  if (err instanceof jwt.TokenExpiredError) {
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
