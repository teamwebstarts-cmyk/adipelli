/**
 * API configuration - no imports from other services to avoid require cycles.
 * Import this from session, user, etc. instead of utils.
 */
import axios, { AxiosInstance, AxiosError, AxiosResponse } from "axios";
import { Platform } from "react-native";
import Constants from "expo-constants";
import { getApiErrorUserMessage } from "../utils/apiErrorMessage";
import { MOCK_ENABLED } from "../mock/config";
import { mockAdapter } from "../mock/mockAdapter";

export const AUTHINFO_KEY = "authInfo";

let lastNetworkErrorLog = 0;
const NETWORK_ERROR_TOAST_THROTTLE_MS = 8000; // Max one global toast per 8 seconds
let lastNetworkErrorToastAt = 0;

/**
 * Network-status callbacks. The app registers these in `App.tsx` to drive a
 * global toast. We expose both `onError` (show the toast) and `onSuccess`
 * (dismiss it) so that the toast clears as soon as the network is healthy
 * again — otherwise a stale "Please check your internet" banner can linger
 * on screen long after the backend has come back up.
 */
export type NetworkErrorHandler = (message: string) => void;
export type NetworkSuccessHandler = () => void;
let networkErrorHandler: NetworkErrorHandler | null = null;
let networkSuccessHandler: NetworkSuccessHandler | null = null;

export function setNetworkErrorHandler(handler: NetworkErrorHandler | null) {
  networkErrorHandler = handler;
}

export function setNetworkSuccessHandler(handler: NetworkSuccessHandler | null) {
  networkSuccessHandler = handler;
}

function isNetworkError(error: AxiosError): boolean {
  if (!error) return false;
  if (error.response) return false; // Has response = not a network error
  const msg = (error.message || "").toLowerCase();
  const code = (error.code || "").toLowerCase();
  return (
    msg.includes("network error") ||
    msg.includes("network request failed") ||
    code === "err_network" ||
    code === "econnaborted" ||
    code === "etimedout" ||
    code === "enotfound" ||
    code === "econnrefused"
  );
}

/** Timeouts are retryable once — cold Mongo + heavy aggregations often exceed first budget. */
function isRetryableNetworkError(error: AxiosError): boolean {
  return isNetworkError(error);
}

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

/**
 * Per-request timeout overrides. Some backend endpoints are heavy
 * (multi-collection aggregations, geo distance calculations, signed-URL
 * fan-out) and routinely exceed 8s on cold-start. The global 20s default
 * already covers them in most cases, but a few endpoints need even more
 * headroom. Add them here — they win over the default.
 *
 * Key = request URL path (e.g. "/home/feed" or "deals-hub/nearby-deals").
 * Match is "startsWith" so trailing query params / IDs work too.
 */
const REQUEST_TIMEOUT_OVERRIDES: Array<{ match: string; timeoutMs: number }> = [
  // Home feed: rewards + categories + banners + favorites + nearby stores
  // + nearby deals — every screen's first impression. On a cold Mongo
  // connection this easily passes 15s the very first time.
  { match: "/home/feed", timeoutMs: 45000 },
  // Deals hub nearby deals: geo-filtered aggregation over deals + stores.
  { match: "/deals-hub/nearby-deals", timeoutMs: 30000 },
  // Deals hub smart-basket search: cross-store price comparison.
  { match: "/deals-hub/smart-basket", timeoutMs: 30000 },
  { match: "/deals-hub/personalized", timeoutMs: 30000 },
  // Coffee streak scan: OpenRouter receipt OCR routinely takes 15–30s.
  { match: "streak/scan", timeoutMs: 120000 },
];

/** ponytail: path-prefix match only — avoids `url.includes('/home/feed')` false positives */
function requestPath(url: string): string {
  const bare = url.split("?")[0].replace(/^\//, "");
  return bare;
}

function getRequestTimeout(url: string | undefined): number {
  if (typeof url !== "string" || !url) return 20000;
  const path = requestPath(url);
  for (const override of REQUEST_TIMEOUT_OVERRIDES) {
    const needle = override.match.replace(/^\//, "");
    if (path === needle || path.startsWith(`${needle}/`)) {
      return override.timeoutMs;
    }
  }
  return 20000;
}

function getExpoHost() {
  const candidates = [
    (Constants.expoConfig as any)?.hostUri,
    (Constants as any)?.linkingUri,
    (Constants.expoGoConfig as any)?.debuggerHost,
    (Constants.expoGoConfig as any)?.hostUri,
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

function isLocalhostHost(url: string): boolean {
  const host = url.replace(/^[^:]+:\/\//, "").split("/")[0].split(":")[0].toLowerCase();
  return host === "localhost" || host === "127.0.0.1";
}

/** ponytail: android + physical iOS can't reach dev machine via localhost */
export function orderApiBaseUrlCandidates(
  candidates: string[],
  os: string,
  isPhysicalDevice = false,
): string[] {
  const deprioritize = os === "android" || (os === "ios" && isPhysicalDevice);
  if (!deprioritize) return candidates;
  const remote = candidates.filter((url) => !isLocalhostHost(url));
  const local = candidates.filter((url) => isLocalhostHost(url));
  return remote.length ? [...remote, ...local] : candidates;
}

function isAndroidEmulatorHost(url: string): boolean {
  return url.includes("10.0.2.2");
}

/** Hyper-V / WSL / Docker bridge — reachable on PC, not from phone on Wi-Fi. */
function isVirtualDevHost(url: string): boolean {
  const host = url.replace(/^[^:]+:\/\//, "").split("/")[0].split(":")[0];
  const m = /^172\.(\d+)\./.exec(host);
  if (!m) return false;
  const second = Number(m[1]);
  return second >= 16 && second <= 31;
}

/** ponytail: session pin — after first success, stop retrying dead dev IPs */
let pinnedDevBaseUrl: string | null = null;

export function pinDevBaseUrl(url: string | undefined): void {
  if (!__DEV__ || !url?.trim()) return;
  const normalized = normalizeApiBaseUrl(url);
  if (pinnedDevBaseUrl === normalized) return;
  pinnedDevBaseUrl = normalized;
  if (__DEV__) console.log("[API] Pinned dev base URL:", normalized);
}

function hasExplicitDevApiEnv(): boolean {
  const urls =
    typeof process !== "undefined" ? process.env?.EXPO_PUBLIC_API_BASE_URLS : undefined;
  if (urls && String(urls).trim()) return true;
  const single =
    typeof process !== "undefined" ? process.env?.EXPO_PUBLIC_API_BASE_URL : undefined;
  return !!(single && String(single).trim());
}

/** Merge env + runtime dev URLs. Explicit .env.local → use only those (no auto IP guessing). */
export function finalizeDevApiCandidates(
  urls: string[],
  options?: { preferExplicitOrder?: boolean },
): string[] {
  let list = unique(urls.map(normalizeApiBaseUrl));

  if (Constants.isDevice) {
    list = list.filter((url) => !isAndroidEmulatorHost(url) && !isVirtualDevHost(url));
  }

  if (!options?.preferExplicitOrder) {
    const expoHost = getExpoHost();
    if (expoHost) {
      const expoUrl = normalizeApiBaseUrl(`http://${expoHost}:${LOCAL_API_PORT}/api/v1/`);
      if (!list.includes(expoUrl)) {
        list = [expoUrl, ...list];
      }
    }
  }

  list = orderApiBaseUrlCandidates(list, Platform.OS, Constants.isDevice);

  if (pinnedDevBaseUrl && list.includes(pinnedDevBaseUrl)) {
    list = [pinnedDevBaseUrl, ...list.filter((u) => u !== pinnedDevBaseUrl)];
  }

  return list;
}

function getDevApiBaseUrlCandidates() {
  const devUrls: string[] = [];

  // Same-machine fallbacks:
  //   web / iOS simulator → localhost
  //   Android emulator (AVD) → 10.0.2.2
  // Physical device on Wi-Fi → getExpoHost() inside finalizeDevApiCandidates
  if (Platform.OS === "android" && !Constants.isDevice) {
    devUrls.push(`http://10.0.2.2:${LOCAL_API_PORT}/api/v1/`);
  }
  devUrls.push(`http://localhost:${LOCAL_API_PORT}/api/v1/`);

  return finalizeDevApiCandidates(devUrls);
}

export const getApiBaseUrlCandidates = (): string[] => {
  const envUrls =
    typeof process !== "undefined" ? process.env?.EXPO_PUBLIC_API_BASE_URLS : undefined;
  if (envUrls && String(envUrls).trim()) {
    const parsed = String(envUrls)
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (parsed.length > 0) {
      return finalizeDevApiCandidates(parsed, { preferExplicitOrder: true });
    }
  }

  const envUrl =
    typeof process !== "undefined" ? process.env?.EXPO_PUBLIC_API_BASE_URL : undefined;
  if (envUrl && String(envUrl).trim()) {
    return finalizeDevApiCandidates([String(envUrl).trim()], { preferExplicitOrder: true });
  }

  if (typeof __DEV__ !== "undefined" && __DEV__) {
    return getDevApiBaseUrlCandidates();
  }

  return [PROD_API_BASE_URL];

};

/** Resolve primary API base per call — env may differ after hot reload (SVC-H3). */
export function getApiBaseUrl(): string {
  return getApiBaseUrlCandidates()[0];
}

/** @deprecated prefer getApiBaseUrl() for fresh resolution */
export const apiBaseUrl = getApiBaseUrl();
export const serverBaseUrl = getApiBaseUrl().replace(/\/api\/v1\/?$/, "");

/** ponytail: web-only; Hermes exposes a global sessionStorage that always returns null */
function hasWebSessionStorage(): boolean {
  return Platform.OS === "web" && typeof window !== "undefined" && !!window.sessionStorage;
}

let noTokenInvalidationInFlight = false;

/** ponytail: mutex for parallel no-token clears — tested in P4-17 */
export async function runOnceNoTokenInvalidation(
  fn: () => Promise<void>,
): Promise<void> {
  if (noTokenInvalidationInFlight) return;
  noTokenInvalidationInFlight = true;
  try {
    await fn();
  } finally {
    noTokenInvalidationInFlight = false;
  }
}

/** Clears local session when an authed request has no token; dedupes parallel calls. */
export async function clearSessionOnAuthFailure(): Promise<void> {
  await runOnceNoTokenInvalidation(async () => {
    const { session } = await import("./sessionManager");
    session.clearSessionCache();
    const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
    await AsyncStorage.removeItem(AUTHINFO_KEY);
    if (hasWebSessionStorage()) {
      window.sessionStorage.removeItem(AUTHINFO_KEY);
    }
    session.triggerInvalidation();
  });
}

export async function clearSessionWhenNoToken(): Promise<void> {
  await clearSessionOnAuthFailure();
}

export async function getAuthToken(): Promise<string | null> {
  try {
    if (hasWebSessionStorage()) {
      const info = JSON.parse(window.sessionStorage.getItem(AUTHINFO_KEY) ?? "null");
      return info?.token ?? null;
    }
    const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
    const json = await AsyncStorage.getItem(AUTHINFO_KEY);
    return json ? JSON.parse(json).token : null;
  } catch {
    return null;
  }
}

function normalizeRequestPath(url: string, baseURL?: string): string {
  let path = url || "";
  if (baseURL && path.startsWith(baseURL)) {
    path = path.slice(baseURL.length);
  }
  return path.split("?")[0].replace(/^\//, "");
}

function shouldSuppressGlobalApiToast(error: AxiosError): boolean {
  if (error.config?.headers?.["X-Suppress-Global-Error"] === "true") return true;

  const status = error.response?.status;
  const method = (error.config?.method || "").toLowerCase();
  const path = normalizeRequestPath(error.config?.url || "", error.config?.baseURL);
  const isSessionDelete = path.startsWith("session") && method === "delete";

  if (status === 401 && isSessionDelete) return true;

  // Optional product lookups — missing product must not toast or clear session
  if (method === "get" && (path.startsWith("products/") || path === "products")) {
    if (status === 404 || status === 401) return true;
  }

  // Favorites list failures should not spam global toasts (hearts still work optimistically).
  if (method === "get" && path.startsWith("favorites/products")) {
    return true;
  }

  if (status === 403) {
    const msg =
      getApiErrorUserMessage(error).toLowerCase();
    if (
      msg.includes("only customers") ||
      msg.includes("only owners") ||
      msg.includes("permission") ||
      msg.includes("access denied")
    ) {
      return true;
    }
  }

  // Localized flows (auth/login, user registration, password resets) handle their own error UI
  if (
    path.startsWith("auth") ||
    path.startsWith("users") ||
    path.startsWith("password-reset")
  ) {
    return true;
  }

  return false;
}

export function makeApi(
  withAuth: boolean = true,
  options: { baseUrl?: string; contentType?: string } = {}
): AxiosInstance {
  const { contentType = "application/json" } = options;
  const resolveCandidates = () => {
    const primary = options.baseUrl ? normalizeApiBaseUrl(options.baseUrl) : getApiBaseUrl();
    return unique([primary, ...getApiBaseUrlCandidates().filter((c) => c !== primary)]);
  };

  if (__DEV__) {
    console.log("[makeApi] Creating API instance, withAuth =", withAuth);
    console.log("[makeApi] Dev API URLs:", resolveCandidates());
  }

  const api = axios.create({
    baseURL: getApiBaseUrl(),
    // Mock mode: every request is answered locally by `mock/mockAdapter.ts`.
    // When MOCK_ENABLED is false this is undefined and axios uses its default.
    ...(MOCK_ENABLED ? { adapter: mockAdapter } : null),
    headers: {
      "Content-Type": contentType,
      // Disable HTTP keep-alive: React Native's HTTP stack (and many middleboxes
      // on cellular / corporate Wi-Fi) can serve stale or half-closed sockets,
      // which then look like "Network Error" on the very next request. Sending
      // `Connection: close` forces a fresh TCP handshake per request, at the
      // cost of a small latency bump — well worth the reliability.
      "Connection": "close",
    },
    withCredentials: true,
    // 20s default — gives heavy endpoints (home/feed, deals-hub/nearby-deals)
    // headroom on cold start without making the app feel slow. Per-request
    // overrides in REQUEST_TIMEOUT_OVERRIDES can push this even higher for
    // specific known-slow endpoints. SSE endpoints (apiSse) override this to
    // 0 (no timeout) because they are long-lived streams.
    timeout: 20000,
  });

  // Apply per-request timeout overrides so specific slow endpoints can
  // exceed the 20s default. We do this in a request interceptor (not at
  // call site) so service code stays simple.
  api.interceptors.request.use((config) => {
    config.baseURL = options.baseUrl
      ? normalizeApiBaseUrl(options.baseUrl)
      : getApiBaseUrl();
    const resolved = getRequestTimeout(config.url);
    const requested = config.timeout ?? resolved;
    // Never shrink an explicit per-call timeout (e.g. streak scan at 120s).
    config.timeout = Math.max(requested, resolved);
    return config;
  });

  const tryFallbackRequest = (error: AxiosError) => {
    if (!isRetryableNetworkError(error) || !error.config) {
      return null;
    }

    const fallbackBaseUrls = resolveCandidates();
    const requestConfig = error.config as any;
    const alreadyTried: string[] = Array.isArray(requestConfig.__triedBaseUrls)
      ? requestConfig.__triedBaseUrls
      : [requestConfig.baseURL || getApiBaseUrl()];

    const retryAttempt: number = Number(requestConfig.__retryAttempt) || 0;
    // ponytail: single explicit dev URL — skip same-URL retry (saves ~500ms per call)
    const skipSameUrlRetry = hasExplicitDevApiEnv() && fallbackBaseUrls.length <= 1;
    if (!skipSameUrlRetry && retryAttempt < 1) {
      requestConfig.__retryAttempt = retryAttempt + 1;
      const retryBaseUrl = alreadyTried[alreadyTried.length - 1];
      console.warn(
        "[API Retry] Network error on same URL, retrying once",
        { url: requestConfig.url, attempt: retryAttempt + 1, baseUrl: retryBaseUrl },
      );
      // 500ms backoff — usually enough for a dropped socket to be
      // reaped and a fresh handshake to succeed. Pairs with the 20s
      // request timeout (see getRequestTimeout).
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          api.request(requestConfig).then(resolve, reject);
        }, 500);
      });
    }

    const nextBaseUrl = fallbackBaseUrls.find((candidate) => !alreadyTried.includes(candidate));
    if (!nextBaseUrl) {
      return null;
    }

    requestConfig.__triedBaseUrls = [...alreadyTried, nextBaseUrl];
    requestConfig.__retryAttempt = 0;
    requestConfig.baseURL = nextBaseUrl;

    console.warn("[API Retry] Network error, switching backend URL", {
      from: alreadyTried[alreadyTried.length - 1],
      to: nextBaseUrl,
      url: requestConfig.url,
    });

    return api.request(requestConfig);
  };

  if (withAuth) {
    if (__DEV__) console.log("[makeApi] Adding auth interceptors");
    api.interceptors.request.use(
      async (config: any) => {
        let token: string | null = null;
        try {
          if (hasWebSessionStorage()) {
            const info = JSON.parse(window.sessionStorage.getItem(AUTHINFO_KEY) ?? "null");
            token = info?.token ?? null;
          } else {
            const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
            const json = await AsyncStorage.getItem(AUTHINFO_KEY);
            token = json ? JSON.parse(json).token : null;
          }
        } catch (e) {
          console.warn("[API Request] Failed to read token from storage", e);
        };

        if (__DEV__) {
          console.log("[API Request] URL:", config.url, "Method:", config.method);
        }

        if (!token) {
          try {
            await clearSessionWhenNoToken();
          } catch (clearError) {
            console.error("[API Request] Failed to clear session on no-token", clearError);
          }
          throw new Error("Your session is not active. Please login again.");
        }

        if (!config.headers) config.headers = {};
        config.headers["Authorization"] = `Bearer ${token}`;
        return config;
      },
      (error: AxiosError) => {
        console.error("[API Request] Error in request interceptor:", error);
        return Promise.reject(error);
      }
    );

    api.interceptors.response.use(
      (response: AxiosResponse) => {
        if (__DEV__) {
          pinDevBaseUrl(response.config.baseURL);
          console.log("[API Response] Success:", response.config.url, response.data);
        }
        // A successful response means the network is healthy. Dismiss any
        // stale "Network Error" toast so the user doesn't see a false alarm
        // hanging on screen.
        if (networkSuccessHandler) {
          try {
            networkSuccessHandler();
          } catch (e) {
            console.warn("[API Response] Network success handler failed", e);
          }
        }
        return response.data;
      },
      async (error: AxiosError) => {
        const fallbackResponse = tryFallbackRequest(error);
        if (fallbackResponse) {
          return fallbackResponse;
        }

        const isNetErr = isNetworkError(error);

        if (isNetErr) {
          const now = Date.now();
          const userMessage = getApiErrorUserMessage(error);
          (error as any).userFriendlyMessage = userMessage;
          (error as any).message = userMessage;
          (error as any).isNetworkError = true;

          if (now - lastNetworkErrorLog > 60000) {
            const path = normalizeRequestPath(error.config?.url || "", error.config?.baseURL);
            console.warn("[API Response] Network Error:", userMessage, { path, code: error.code });
            lastNetworkErrorLog = now;
          }
          // Only fire the global "check your internet" toast for true
          // connection errors (no socket, DNS failure, refused). Timeouts
          // mean the server accepted the connection but couldn't reply in
          // time — that's a server slowness / cold-start issue, NOT a user
          // connectivity issue, and showing the toast makes the user
          // restart their Wi-Fi for no reason. Callers (skeleton screens,
          // inline error states) can still surface the error to the user.
          const isTimeout =
            (error.code || "").toLowerCase() === "etimedout" ||
            (error.code || "").toLowerCase() === "econnaborted";
          if (
            !isTimeout &&
            now - lastNetworkErrorToastAt > NETWORK_ERROR_TOAST_THROTTLE_MS &&
            networkErrorHandler
          ) {
            lastNetworkErrorToastAt = now;
            try {
              networkErrorHandler(userMessage);
            } catch (e) {
              console.warn("[API Response] Network error handler failed", e);
            }
          }
        } else if (error.response) {
          const status = error.response.status;
          const userMessage = getApiErrorUserMessage(error);
          (error as any).userFriendlyMessage = userMessage;

          const suppress = shouldSuppressGlobalApiToast(error);

          if (status === 401) {
            const path = normalizeRequestPath(error.config?.url || "", error.config?.baseURL);
            const isSessionDelete =
              path.startsWith("session") &&
              (error.config?.method || "").toLowerCase() === "delete";

            if (!isSessionDelete && !suppress) {
              console.warn("[API Response] Session expired. Navigate to login.");
              try {
                await clearSessionOnAuthFailure();
                if (__DEV__) console.log("[API Response] Session cleared due to 401 error");
              } catch (clearError) {
                console.error("[API Response] Failed to clear session on 401", clearError);
              }
            }
          }

          if (!suppress && networkErrorHandler) {
            try {
              networkErrorHandler(userMessage);
            } catch (e) {
              console.warn("[API Response] Toast handler failed", e);
            }
          } else if (!suppress && __DEV__) {
            console.warn("[API Response]", status, error.response?.data);
          } else if (suppress && __DEV__) {
            console.log("[API Response] Suppressed toast for handled/expected error", status);
          }
        } else {
          console.error("[API Response] Error intercepted:", error?.message);
        }

        return Promise.reject(error);
      }
    );
  } else {
    if (__DEV__) console.log("[makeApi] Adding response interceptor for no-auth API");
    api.interceptors.response.use(
      (response: AxiosResponse) => {
        if (__DEV__) {
          pinDevBaseUrl(response.config.baseURL);
          console.log("[API Response] Success (no auth):", response.config.url, response.data);
        }
        if (networkSuccessHandler) {
          try {
            networkSuccessHandler();
          } catch (e) {
            console.warn("[API Response] Network success handler failed (no-auth)", e);
          }
        }
        return response.data;
      },
      (error: AxiosError) => {
        const fallbackResponse = tryFallbackRequest(error);
        if (fallbackResponse) {
          return fallbackResponse;
        }

        if (isNetworkError(error)) {
          const userMessage = getApiErrorUserMessage(error);
          (error as any).userFriendlyMessage = userMessage;
          (error as any).message = userMessage;
          (error as any).isNetworkError = true;

          const now = Date.now();
          // Same as the with-auth path: don't toast on timeout — that's a
          // server-slowness signal, not a user-connectivity one.
          const isTimeout =
            (error.code || "").toLowerCase() === "etimedout" ||
            (error.code || "").toLowerCase() === "econnaborted";
          if (
            !isTimeout &&
            now - lastNetworkErrorToastAt > NETWORK_ERROR_TOAST_THROTTLE_MS &&
            networkErrorHandler
          ) {
            lastNetworkErrorToastAt = now;
            try {
              networkErrorHandler(userMessage);
            } catch (e) {
              console.warn("[API Response] Network error handler failed", e);
            }
          }
        } else if (error.response) {
          const userMessage = getApiErrorUserMessage(error);
          (error as any).userFriendlyMessage = userMessage;
          const suppress = shouldSuppressGlobalApiToast(error);
          if (
            error.response.status === 409 &&
            (error.response.data as any)?.code === "SESSION_CONFLICT"
          ) {
            console.warn("[API Response] Session conflict detected", error.response.data);
          }
          if (!suppress && networkErrorHandler) {
            try {
              networkErrorHandler(userMessage);
            } catch (e) {
              console.warn("[API Response] Toast handler failed (no-auth)", e);
            }
          }
        }
        return Promise.reject(error);
      }
    );
  }

  if (__DEV__) console.log("[makeApi] API instance created successfully");
  return api;
}

export const apiWithAuth = makeApi(true);
export const apiWithoutAuth = makeApi(false);

// ponytail: self-check — Hyper-V range filtered on device
if (__DEV__) {
  console.assert(
    isVirtualDevHost("http://172.29.160.1:8000/api/v1/"),
    "[apiConfig] 172.29.x should be virtual dev host",
  );
  console.assert(
    !isVirtualDevHost("http://10.172.247.60:8000/api/v1/"),
    "[apiConfig] Wi-Fi LAN 10.x must not be virtual",
  );
}
