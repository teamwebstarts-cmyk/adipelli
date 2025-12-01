import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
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


const app = express();

// CORS configuration - Allow all origins for development
app.use(cors({
  origin: true, // Allow any origin (for development)
  credentials: true, // Allow credentials (cookies, auth headers)
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

app.use(express.json());

// COMPLETELY DISABLE AUTHENTICATION - Remove Authorization headers and bypass all auth
app.use((req: Request, res: Response, next: NextFunction) => {
  // Remove Authorization header to prevent Passport from intercepting
  if (req.headers.authorization) {
    delete req.headers.authorization;
    logger.info(`[Auth Bypass] Removed Authorization header from ${req.method} ${req.path}`);
  }
  
  // Skip auth for all routes - set req.user to bypass any auth checks
  (req as any).user = { _id: 'bypass', role: 'guest' };
  (req as any).isAuthenticated = () => true; // Bypass Passport's isAuthenticated check
  logger.info(`[Auth Bypass] ${req.method} ${req.path} - Auth completely bypassed`);
  next();
});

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

    // TEMPORARILY DISABLED - No auth needed for now
    // initialize(models);
    logger.info("[Auth] Passport initialization DISABLED - No authentication required");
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
const PORT = config("PORT") || 8000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Backend is now accessible at http://192.168.1.8:${PORT}/api/v1/`);
});
