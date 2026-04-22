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

function unique<T>(values: T[]) {
  return Array.from(new Set(values));
}

function getDevApiBaseUrlCandidates() {
  const devUrls: string[] = [];

  const expoHost = getExpoHost();
  if (expoHost) {
    devUrls.push(`http://${expoHost}:${LOCAL_API_PORT}/api/v1/`);
  }

  // Emulator-safe URLs as last-resort local fallbacks.
  if (Platform.OS === "android") {
    devUrls.push(`http://10.0.2.2:${LOCAL_API_PORT}/api/v1/`);
  }
  if (Platform.OS === "ios") {
    devUrls.push(`http://localhost:${LOCAL_API_PORT}/api/v1/`);
  }
  if (Platform.OS === "web") {
    devUrls.push(`http://localhost:${LOCAL_API_PORT}/api/v1/`);
  }

  if (devUrls.length === 0) {
    devUrls.push(`http://localhost:${LOCAL_API_PORT}/api/v1/`);
  }

  return unique(devUrls.map(normalizeApiBaseUrl));
}

// API Base URL candidates configuration
// Priority:
// 1. EXPO_PUBLIC_API_BASE_URL (if explicitly set)
// 2. Expo host + known LAN IPs (supports switching between Wi‑Fi networks)
// 3. Emulator localhost mappings
// 4. Production API
export const getApiBaseUrlCandidates = (): string[] => {
  const envUrls =
    typeof process !== "undefined" ? process.env?.EXPO_PUBLIC_API_BASE_URLS : undefined;
  if (envUrls && String(envUrls).trim()) {
    const parsed = String(envUrls)
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
      .map(normalizeApiBaseUrl);
    if (parsed.length > 0) {
      return unique(parsed);
    }
  }

  const envUrl =
    typeof process !== "undefined" ? process.env?.EXPO_PUBLIC_API_BASE_URL : undefined;
  if (envUrl && String(envUrl).trim()) {
    return [normalizeApiBaseUrl(String(envUrl).trim())];
  }

  if (typeof __DEV__ !== "undefined" && __DEV__) {
    return getDevApiBaseUrlCandidates();
  }

  return [PROD_API_BASE_URL];
};

export const apiBaseUrl = getApiBaseUrlCandidates()[0];