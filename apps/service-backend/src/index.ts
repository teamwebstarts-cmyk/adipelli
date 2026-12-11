import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import logger from "./utils/src/logger";
import { connectDBWithRetry } from "./database/src";
import type { Models } from "./models/src";
import { Exception } from "./utils/src/exception";
import { initialize } from "./auth/src";
import { config } from "./utils/src/config";
import { router as controllerRouter } from "./controller/src";
import { errorHandler } from "./middleware/src/errorHandler";
import { registerProcessErrorHandlers } from "./middleware/src/processErrorHandlers";

registerProcessErrorHandlers();


const DEFAULT_CLIENT_URL = config("CLIENT_URL");
if (!DEFAULT_CLIENT_URL) {
  logger.error("CLIENT_URL is not defined in the .env file");
  process.exit(1);
}

// Production environment check
const NODE_ENV = process.env.NODE_ENV || "development";
const isProduction = NODE_ENV === "production";

if (isProduction) {
  logger.info("Running in PRODUCTION mode");
  // Validate required production environment variables
  const requiredProdVars = ["MONGO_PROD_URI", "AUTH_JWT_SECRET", "CLIENT_URL"];
  const missingVars = requiredProdVars.filter(varName => !process.env[varName]);
  if (missingVars.length > 0) {
    logger.error(`Missing required production environment variables: ${missingVars.join(", ")}`);
    process.exit(1);
  }
} else {
  logger.info(`Running in ${NODE_ENV.toUpperCase()} mode`);
}

const app = express();

let authReady = false;
let dbModels: Models | null = null;
let dbStatus: "connecting" | "connected" | "retrying" = "connecting";

// Security headers with Helmet
app.use(helmet({
  contentSecurityPolicy: isProduction ? undefined : false, // Disable in dev for easier debugging
  crossOriginEmbedderPolicy: false, // Allow embedding if needed
}));

// CORS configuration - Environment-based
const getAllowedOrigins = (): string[] | boolean => {
  if (isProduction) {
    console.log("isProduction", isProduction);
    // In production, use specific allowed origins
    const allowedOriginsEnv = process.env.ALLOWED_ORIGINS;
    if (allowedOriginsEnv) {
      console.log("allowedOriginsEnv", allowedOriginsEnv);
      return allowedOriginsEnv.split(",").map(origin => origin.trim());
    }
    // Fallback to CLIENT_URL if ALLOWED_ORIGINS not set
    console.log("DEFAULT_CLIENT_URL", DEFAULT_CLIENT_URL);
    return [DEFAULT_CLIENT_URL];
  }
  // In development, allow all origins (needed for React Native apps)
  return true;
};

app.use(cors({
  origin: getAllowedOrigins(),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  // The mobile apps send X-Client-App so the server can pick the right default
  // role and reject cross-app logins; X-Client-Url and Device-Id are used by the
  // session handlers. Without these in the allowlist the browser preflight for
  // an Expo web build fails, so login never reaches the API.
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-Client-App',
    'X-Client-Url',
    'Device-Id',
    'X-Device-Name',
    'X-Device-Platform',
    'X-Device-Model',
    'X-Device-OS',
    'X-Suppress-Global-Error',
  ],
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: '10mb' })); // 10MB limit for URL-encoded payloads

function attachModelsToRequest(models: Models) {
  Object.defineProperty(app.request, "models", {
    configurable: true,
    enumerable: true,
    get() {
      if (!models) throw new Exception("No valid database setup");
      return models;
    },
  });
}

function onDatabaseReady(models: Models) {
  dbModels = models;
  attachModelsToRequest(models);
  initialize(models);
  authReady = true;
  dbStatus = "connected";
  logger.info("[Auth] Passport initialized successfully");

  const { startScheduler } = require('./services/src/scheduler');
  startScheduler(models);

  if (process.env.CLEAR_SESSIONS_ON_STARTUP === "true") {
    (async () => {
      try {
        if (models && (models as any).session) {
          const deleted = await (models as any).session.deleteMany({});
          logger.info(`[Startup] Cleared sessions on startup, deleted count: ${deleted?.deletedCount ?? 0}`);
        }
      } catch (err) {
        logger.warn("[Startup] Failed to clear sessions on startup", { error: err });
      }
    })();
  }
}

// Connect to the database with background retries (keeps HTTP server alive in dev).
connectDBWithRetry(
  onDatabaseReady,
  (attempt, error) => {
    dbStatus = "retrying";
    authReady = false;
    logger.error(`[Database] Connection attempt ${attempt} failed`, {
      message: (error as Error)?.message,
    });
    if (isProduction && attempt >= 5) {
      logger.error("[Database] Exhausted production retry budget — shutting down");
      process.exit(1);
    }
  }
).catch((error) => {
  logger.error("Failed to connect to database:", error);
  if (isProduction) {
    process.exit(1);
  }
});

// Middleware to define dynamic `reroute`
app.use((req: Request, res: Response, next) => {
  Object.defineProperty(res, "reroute", {
    configurable: true,
    enumerable: false,
    value: function (route: string) {
      const clientUrl = (req.headers["x-client-url"] as string) || DEFAULT_CLIENT_URL;
      return this.redirect(`${clientUrl}/#${route}`);
    },
  });
  next();
});

app.use("/api/v1", (req: Request, res: Response, next) => {
  if (!authReady || !dbModels) {
    return res.status(503).json({
      message:
        dbStatus === "retrying"
          ? "Database is temporarily unavailable. Retrying connection."
          : "Server is starting up. Please retry shortly.",
      code: dbStatus === "retrying" ? "DATABASE_UNAVAILABLE" : "STARTING_UP",
    });
  }
  next();
});
app.use("/api/v1", controllerRouter);
logger.info("Main Router connected successfully");
// Health check endpoint
app.get("/health", (_req, res) =>
  res.json({
    status: authReady ? "ok" : "degraded",
    database: dbStatus,
    authReady,
  })
);

// Error handler must be registered last
app.use(errorHandler);

const PORT = parseInt(config("PORT") || "8000", 10);
const HOST = process.env.HOST || "0.0.0.0";
app.listen(PORT, HOST, () => {
  logger.info(`Server running on http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}`);
  if (!isProduction) {
    const os = require("os");
    const networkInterfaces = os.networkInterfaces();
    let localIP = "localhost";
    for (const interfaceName in networkInterfaces) {
      const addresses = networkInterfaces[interfaceName];
      if (addresses) {
        for (const addr of addresses) {
          if (addr.family === "IPv4" && !addr.internal) {
            localIP = addr.address;
            break;
          }
        }
        if (localIP !== "localhost") break;
      }
    }
    logger.info(`Backend is accessible at http://${localIP}:${PORT}/api/v1/`);
    logger.info(`Backend is also accessible at http://localhost:${PORT}/api/v1/`);
  } else {
    logger.info("Backend API available at /api/v1/");
  }
});
