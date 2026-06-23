import mongoose, { Connection } from "mongoose";
import { Models } from "../../models/src";
import { Exception } from "../../utils/src/exception";
import { config } from "../../utils/src/config";
import logger from "../../utils/src/logger";

mongoose.set("runValidators", true);
mongoose.set("strictQuery", false);

export class DatabaseManager {
  private connections: Map<string, Connection>;
  private models: Models | null;

  constructor() {
    this.connections = new Map<string, Connection>();
    this.models = null;
  }

  async connect(uri: string) {
    try {
      if (this.models) {
        return this.connections.get(uri); // Already connected
      }

      console.log("Connecting to MongoDB...");

      const isProduction = process.env.NODE_ENV === "production";
      const options = {
        serverSelectionTimeoutMS: isProduction ? 10000 : 30000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10,
      };

      const connection = mongoose.createConnection(uri, options);

      // Important: Wait for connection to actually establish
      connection.on('connected', () => {
        console.log('MongoDB connection established successfully');
      });

      connection.on('error', (err) => {
        console.error('MongoDB connection error:', err);
      });

      connection.on('disconnected', () => {
        console.log('MongoDB disconnected');
      });

      // Wait for the connection to be ready
      await connection.asPromise();

      this.connections.set(uri, connection);
      this.models = new Models(connection);

      console.log("Database models initialized");
      return connection;
    } catch (error) {
      console.error("Error connecting to database:", error);
      throw error;
    }
  }

  getModels(): Models {
    if (!this.models) {
      throw new Error("Models not initialized");
    }
    return this.models;
  }
}

const databaseManager = new DatabaseManager();

function resolveMongoEnvKey(): string {
  switch (process.env.NODE_ENV) {
    case "production":
      return "MONGO_PROD_URI";
    case "development":
      return "MONGO_DEV_URI";
    case "staging":
      return "MONGO_STAGE_URI";
    case "loadtest":
      return "MONGO_LOADTEST_URI";
    default:
      logger.warn(`Unknown NODE_ENV "${process.env.NODE_ENV}", falling back to MONGO_DEV_URI`);
      return "MONGO_DEV_URI";
  }
}

function resolveMongoCandidates(): string[] {
  const primaryKey = resolveMongoEnvKey();
  const primary = config(primaryKey);
  const fallbackKey = `${primaryKey}_FALLBACK`;
  const fallback = process.env[fallbackKey];
  const uris = [primary, fallback].filter(
    (uri): uri is string => typeof uri === "string" && uri.trim().length > 0
  );
  return Array.from(new Set(uris));
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const connectDB = async () => {
  mongoose.set("strictQuery", true);

  const candidates = resolveMongoCandidates();
  let lastError: unknown;

  for (const mongoURI of candidates) {
    const maskedUri = mongoURI.replace(/\/\/([^:]+):([^@]+)@/, "//$1:***@");
    console.log("DEBUG: Trying MongoDB URI:", maskedUri);

    try {
      const connection = await databaseManager.connect(mongoURI);
      if (!connection) {
        throw new Exception("Failed to establish connection to MongoDB");
      }

      const models = databaseManager.getModels();
      console.log("Mongo DB Connected");
      return models;
    } catch (error) {
      lastError = error;
      console.error(`MongoDB connection failed for ${maskedUri}:`, error);
    }
  }

  console.error(lastError);
  throw lastError ?? new Exception("DB not configured");
};

/** Retry DB connection in the background (dev-friendly). */
export async function connectDBWithRetry(
  onConnected: (models: Models) => void,
  onAttemptFailed?: (attempt: number, error: unknown) => void
): Promise<Models> {
  const isProduction = process.env.NODE_ENV === "production";
  const maxAttempts = isProduction ? 5 : Number.POSITIVE_INFINITY;
  let attempt = 0;

  while (attempt < maxAttempts) {
    attempt += 1;
    try {
      const models = await connectDB();
      onConnected(models);
      return models;
    } catch (error) {
      onAttemptFailed?.(attempt, error);
      const delayMs = Math.min(5000 * attempt, 30000);
      console.warn(`[Database] Retry ${attempt} in ${delayMs}ms...`);
      await sleep(delayMs);
    }
  }

  throw new Exception("Failed to connect to database after maximum retries");
}

export { databaseManager };
