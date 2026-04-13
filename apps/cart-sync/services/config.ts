import { Platform } from "react-native";
import Constants from "expo-constants";

const PROD_API_BASE_URL = "https://api.adipelli.com/api/v1/";
const LOCAL_API_PORT = "8000";

function normalizeApiBaseUrl(value: string) {
  const trimmed = value.trim().replace(/\/+$/, "");
  if (!trimmed) return PROD_API_BASE_URL;
  if (/\/api\/v1$/i.test(trimmed)) {
    return `${trimmed}/`;
  }
  return `${trimmed}/api/v1/`;
}

function getExpoHost() {
  const candidates = [
    (Constants.expoConfig as any)?.hostUri,
    (Constants.expoConfig as any)?.extra?.expoGo?.debuggerHost,
    (Constants as any)?.manifest2?.extra?.expoClient?.hostUri,
    (Constants as any)?.manifest?.debuggerHost,
    (Constants as any)?.manifest?.hostUri,
  ];

  for (const candidate of candidates) {
    if (typeof candidate !== "string" || !candidate.trim()) continue;
    const withoutProtocol = candidate.replace(/^[a-z]+:\/\//i, "");
    const host = withoutProtocol.split("/")[0].split(":")[0];
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return host;
    }
  }

  return null;
}

// API Base URL configuration
// Priority:
// 1. EXPO_PUBLIC_API_BASE_URL (set in packages/config/.env.local when you need a fixed LAN IP)
// 2. Same host as the Expo/Metro dev server (physical device + QR: matches your PC on Wi‑Fi)
// 3. Emulator: Android 10.0.2.2, iOS localhost
// 4. Production API
const getApiBaseUrl = (): string => {
  const envUrl =
    typeof process !== "undefined" ? process.env?.EXPO_PUBLIC_API_BASE_URL : undefined;
  if (envUrl && String(envUrl).trim()) {
    return normalizeApiBaseUrl(String(envUrl).trim());
  }
  
  // Default to local development
  // In production, this should be set via environment variable
  return "http://192.168.1.9:8000/api/v1/";
};

export const apiBaseUrl = getApiBaseUrl();