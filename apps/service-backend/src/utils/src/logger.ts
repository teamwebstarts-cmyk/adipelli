import winston from "winston";
import path from "path";
import { inspect } from "util";
import { setting } from './setting'
import { Exception } from "./exception";

const { combine, timestamp, printf } = winston.format;

const LOGS_FOLDER = setting("logger.folder") || "./logs";
const ERROR_LOG_PATH = path.join(LOGS_FOLDER, "error.log");
const WARN_LOG_PATH = path.join(LOGS_FOLDER, "warn.log");
const COMBINED_LOG_PATH = path.join(LOGS_FOLDER, "combined.log");

// Symbol for additional arguments
const SPLAT = Symbol.for("splat");

const logFormat = printf(({ level, message, timestamp, stack, [SPLAT]: splat }) => {
  let logMessage = `${timestamp} ${level.toUpperCase()}: ${message}`;

  // Extract and process additional parameters
  if (splat && Array.isArray(splat)) {
    const values = splat.map((param) => {
      if (param instanceof Error && !(param instanceof Exception)) {
        return { 
          message: param.message, 
          stack: param.stack, 
          ...( "code" in param ? { code: (param as any).code } : {} ),
          ...( "path" in param ? { path: (param as any).path } : {} ),
          details: `${param}`, 
        };
      }
      return inspect(param, { 
        depth: 3, 
        colors: false });
    });
    
    if (values.length > 0) {
      logMessage += `\nAdditional Parameters: ${values.join(", ")}`;
    }
  }

  // Append error stack if available
  if (stack) {
    logMessage += `\n${stack}`;
  }

  return logMessage;
});

const logger = winston.createLogger({
  level: "debug",
  format: combine(timestamp(), logFormat),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({
      filename: ERROR_LOG_PATH,
      level: "error",
    }),
    new winston.transports.File({
      filename: WARN_LOG_PATH,
      level: "warn",
    }),
    new winston.transports.File({ filename: COMBINED_LOG_PATH }),
  ],
});

export default logger;
