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
// 1. EXPO_PUBLIC_API_BASE_URL
// 2. Local Expo LAN host in development
// 3. Platform localhost fallback in development
// 4. Production API
const getApiBaseUrl = (): string => {
  if (typeof process !== "undefined" && process.env?.EXPO_PUBLIC_API_BASE_URL) {
    return normalizeApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL);
  }
  
  // Default to local development
  // In production, this should be set via environment variable
  return "http://10.59.169.172:8000/api/v1/";
};

export const apiBaseUrl = getApiBaseUrl();