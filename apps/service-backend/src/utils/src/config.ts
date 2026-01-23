import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { Exception } from "./exception"; // Keep necessary imports
import json5 from "json5";

// Remove logger import to avoid circular dependency
// import logger from "./logger";

const envFiles = [`.env`];

export function rootPath(...pathSegments: string[]) {
  return path.resolve(__dirname, "../../../../../packages", ...pathSegments);
}

export function configPath(filepath: string) {
  return rootPath("config", filepath);
}

// Load environment variables from the files located in the config directory
envFiles.forEach((file) => {
  // 1. Try Config Directory (shared)
  const envPath = configPath(file);
  const result = dotenv.config({ path: envPath });

  if (result.error) {
    // console.warn(`Warning: Could not load ${envPath}`, result.error);
  }

  // 2. Try Project Root (CWD) - e.g. apps/service-backend/.env
  // This is where users typically put service-specific keys like GOOGLE_MAPS_API_KEY
  const localEnvPath = path.resolve(process.cwd(), file);
  if (fs.existsSync(localEnvPath)) {
    dotenv.config({ path: localEnvPath });
  }
});

export function config(varname: string): string {
  const value = process.env[varname];
  if (value === undefined) {
    throw new Exception(`Config error - missing env.${varname}`);
  }
  return value;
}

export function loadConfigurationFile(filename: string): object | null {
  const configFilePath = configPath(filename);

  try {
    const rawData = fs.readFileSync(configFilePath, "utf8");
    return json5.parse(rawData);
  } catch (err) {
    if (err === "ENOENT") {
      console.warn(`Configuration file not found: ${configFilePath}`);
      return null;
    } else {
      throw new Exception('Failed to load config file', err, ...arguments, configFilePath);
    }
  }
}