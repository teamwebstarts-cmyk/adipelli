import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import logger from "./utils/src/logger";
import { connectDB } from "./database/src";
import { Exception } from "./utils/src/exception";
import { initialize } from "./auth/src";
import { config } from "./utils/src/config";
import { router as controllerRouter } from "./controller/src";
import { errorHandler } from "./middleware/src/errorHandler";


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
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// Body parsing: Stripe webhooks MUST receive the raw body (signature verification).
// If express.json() runs first, req.body is a parsed object and constructEvent fails with 400.
app.use((req: Request, res: Response, next: NextFunction) => {
  const pathOnly = req.originalUrl.split("?")[0];
  if (pathOnly === "/api/v1/wallet/stripe/webhook") {
    return express.raw({ type: "application/json", limit: "2mb" })(req, res, next);
  }
  return express.json({ limit: "10mb" })(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: '10mb' })); // 10MB limit for URL-encoded payloads

// Connect to the database
connectDB()
  .then((models) => {
    Object.defineProperty(app.request, "models", {
      configurable: true,
      enumerable: true,
      get() {
        if (!models) throw new Exception("No valid database setup");
        return models;
      },
    });

    // Initialize Passport with authentication strategies
    initialize(models);
    logger.info("[Auth] Passport initialized successfully");

    // Initialize Scheduler
    const { startScheduler } = require('./services/src/scheduler');
    startScheduler(models);

    // In development, clear any leftover sessions on startup to avoid stale session conflicts
    if (!isProduction) {
      (async () => {
        try {
          if (models && (models as any).session) {
            const deleted = await (models as any).session.deleteMany({});
            logger.info(`[Startup] Cleared sessions on startup, deleted count: ${deleted?.deletedCount ?? 0}`);
          }
        } catch (err) {
          logger.warn('[Startup] Failed to clear sessions on startup', { error: err });
        }
      })();
    }
  })
  .catch((error) => {
    logger.error("Failed to connect to database:", error);
    process.exit(1);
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

app.use("/api/v1", controllerRouter);
logger.info("Main Router connected successfully");
// Health check endpoint
app.get("/health", (req, res) => res.json({ status: "ok" }));

// Error handler must be registered last
app.use(errorHandler);


// Start the server
const PORT = parseInt(config("PORT") || "8000", 10);
// HOST is optional - use process.env directly to avoid throwing error if not set
const HOST = process.env.HOST || (isProduction ? "0.0.0.0" : "0.0.0.0"); // Listen on all interfaces
app.listen(PORT, HOST, () => {
  logger.info(`Server running on http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}`);
  if (!isProduction) {
    // Only log local network IP in development
    const os = require('os');
    const networkInterfaces = os.networkInterfaces();
    let localIP = 'localhost';
    for (const interfaceName in networkInterfaces) {
      const addresses = networkInterfaces[interfaceName];
      if (addresses) {
        for (const addr of addresses) {
          if (addr.family === 'IPv4' && !addr.internal) {
            localIP = addr.address;
            break;
          }
        }
        if (localIP !== 'localhost') break;
      }
    }
    logger.info(`Backend is accessible at http://${localIP}:${PORT}/api/v1/`);
    logger.info(`Backend is also accessible at http://localhost:${PORT}/api/v1/`);
  } else {
    logger.info(`Backend API available at /api/v1/`);
  }
});
// Force restart
