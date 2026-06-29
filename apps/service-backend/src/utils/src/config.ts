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
  // 1. Shared repo config (packages/config/.env) — must override shell env so stale
  // OPENROUTER_* from the parent process does not block file-based model chains.
  const envPath = configPath(file);
  dotenv.config({ path: envPath, override: true });

  // 2. Per-developer overrides (packages/config/.env.local, gitignored)
  const sharedLocalPath = configPath(`${file}.local`);
  if (fs.existsSync(sharedLocalPath)) {
    dotenv.config({ path: sharedLocalPath, override: true });
  }

  // 3. CWD .env (e.g. monorepo root or apps/service-backend) — wins over shared for local overrides
  const localEnvPath = path.resolve(process.cwd(), file);
  if (fs.existsSync(localEnvPath)) {
    dotenv.config({ path: localEnvPath, override: true });
  }

  // 4. CWD .env.local
  const cwdLocalPath = path.resolve(process.cwd(), `${file}.local`);
  if (fs.existsSync(cwdLocalPath)) {
    dotenv.config({ path: cwdLocalPath, override: true });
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