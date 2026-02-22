import mongoose, { Connection } from "mongoose";
import { Models } from "../../models/src";
import { Exception } from "../../utils/src/exception";
import { config } from "../../utils/src/config";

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
      
      // MongoDB connection options for Atlas
      const options = {
        serverSelectionTimeoutMS: 10000, // Timeout after 10s instead of 30s
        socketTimeoutMS: 45000,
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

export const connectDB = async () => {
  try {
    mongoose.set("strictQuery", true);

    const mongoURI = config((() => {
      switch(process.env.NODE_ENV) {
        case "production": return "MONGO_PROD_URI";
        case "development": return "MONGO_DEV_URI";
        case "staging": return "MONGO_STAGE_URI";
        case "loadtest": return "MONGO_LOADTEST_URI";
        default:
          throw new Exception(`Invalid NODE_ENV: ${process.env.NODE_ENV}`);
      }
    })());
    
    console.log("DEBUG: Using MongoDB URI:", mongoURI);

    if (!mongoURI) {
      throw new Exception("DB not configured");
    }

    const connection = await databaseManager.connect(mongoURI);
    if (!connection) {
      throw new Exception("Failed to establish connection to MongoDB");
    }

    const models = databaseManager.getModels();

    console.log("Mongo DB Connected");
    return models;
  } catch (error) {
    console.error(error);
    throw error;
  }
};

export { databaseManager };
