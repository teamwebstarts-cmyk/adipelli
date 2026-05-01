import logger from "../../utils/src/logger";

let registered = false;

/**
 * Register once so importing errorHandler middleware multiple times does not stack listeners.
 */
export function registerProcessErrorHandlers(): void {
  if (registered) return;
  registered = true;

  process.on("uncaughtException", (err: Error) => {
    logger.error("Uncaught exception", { message: err.message, stack: err.stack });
  });

  process.on("unhandledRejection", (reason: unknown, promise: Promise<unknown>) => {
    logger.error("Unhandled rejection", {
      reason:
        reason instanceof Error
          ? { message: reason.message, stack: reason.stack }
          : reason,
      promise: String(promise),
    });
  });
}
