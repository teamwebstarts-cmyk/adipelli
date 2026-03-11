/**
 * API configuration - no imports from other services to avoid require cycles.
 * Import this from session, user, etc. instead of utils.
 */
import axios, { AxiosInstance, AxiosError, AxiosResponse } from "axios";
import { Platform } from "react-native";

export const AUTHINFO_KEY = "authInfo";

let lastNetworkErrorLog = 0;

const getApiBaseUrl = (): string => {
  if (typeof process !== "undefined" && process.env?.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }
  if (__DEV__) {
    if (Platform.OS === "android") {
      return "https://api.adipelli.com/api/v1/";
    } else if (Platform.OS === "ios") {
      return "https://api.adipelli.com/api/v1/";
    } else {
      return "https://api.adipelli.com/api/v1/";
    }
  }
  return "https://api.adipelli.com/api/v1/";
};

export const apiBaseUrl = getApiBaseUrl();
export const serverBaseUrl = apiBaseUrl.replace(/\/api\/v1\/?$/, "");

export async function getAuthToken(): Promise<string | null> {
  try {
    if (typeof sessionStorage !== "undefined") {
      const info = JSON.parse(sessionStorage.getItem(AUTHINFO_KEY) ?? "null");
      return info?.token ?? null;
    } else {
      const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
      const json = await AsyncStorage.getItem(AUTHINFO_KEY);
      return json ? JSON.parse(json).token : null;
    }
  } catch {
    return null;
  }
}

function showErrorToast(
  errorCode: "403" | "500",
  type: "subscription" | "generic",
  errorMsg?: string
) {
  let message = errorMsg || "An unexpected error occurred.";
  if (errorCode === "403") {
    message =
      type === "subscription"
        ? errorMsg || "Access denied. Check your subscription."
        : errorMsg || "You don't have permission to access this resource.";
  } else if (errorCode === "500") {
    message = errorMsg || "Server is currently unavailable. Try again later.";
  }
  console.error("[API ERROR]", message);
}

export function makeApi(
  withAuth: boolean = true,
  options: { baseUrl?: string; contentType?: string } = {}
): AxiosInstance {
  const { baseUrl = apiBaseUrl, contentType = "application/json" } = options;
  console.log("[makeApi] Creating API instance, withAuth =", withAuth, "baseUrl =", baseUrl);

  const api = axios.create({
    baseURL: baseUrl,
    headers: { "Content-Type": contentType },
    withCredentials: true,
  });

  if (withAuth) {
    console.log("[makeApi] Adding auth interceptors");
    api.interceptors.request.use(
      async (config: any) => {
        let token: string | null = null;
        try {
          if (typeof sessionStorage !== "undefined") {
            const info = JSON.parse(sessionStorage.getItem(AUTHINFO_KEY) ?? "null");
            token = info?.token ?? null;
          } else {
            const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
            const json = await AsyncStorage.getItem(AUTHINFO_KEY);
            token = json ? JSON.parse(json).token : null;
          }
        } catch (e) {
          console.warn("[API Request] Failed to read token from storage", e);
        };

        console.log("[API Request] URL:", config.url, "Method:", config.method);
        console.log("[API Request] Token:", !!token);

        if (!token) {
          console.error("[API Request] No token found! Throwing error.");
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
        console.log("[API Response] Success:", response.config.url, response.data);
        return response.data;
      },
      async (error: AxiosError) => {
        const isNetworkError =
          !error.response &&
          (error.message === "Network Error" || error.code === "ERR_NETWORK");

        if (isNetworkError) {
          const now = Date.now();
          if (now - lastNetworkErrorLog > 60000) {
            console.warn("[API Response] Network Error - Check your internet connection");
            lastNetworkErrorLog = now;
          }
        } else if (error.response) {
          const status = error.response.status;
          const data: any = error.response.data;
          const errorMessage = data?.message || "Unexpected error";

          const isExpected403 =
            status === 403 &&
            (errorMessage.includes("Only customers") ||
              errorMessage.includes("Only owners") ||
              errorMessage.includes("permission") ||
              errorMessage.includes("access denied"));

          if (status === 401) {
            console.warn("[API Response] Session expired. Navigate to login.");
            try {
              const { session } = await import("./sessionManager");
              session.clearSessionCache();
              const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
              await AsyncStorage.removeItem(AUTHINFO_KEY);
              if (typeof sessionStorage !== "undefined") {
                sessionStorage.removeItem(AUTHINFO_KEY);
              }
              session.triggerInvalidation();
              console.log("[API Response] Session cleared due to 401 error");
            } catch (clearError) {
              console.error("[API Response] Failed to clear session on 401", clearError);
            }
          } else if (status === 403) {
            if (!isExpected403) {
              console.error("[API Response] Error intercepted:", status, error?.response?.data);
              showErrorToast("403", "subscription", errorMessage);
            } else {
              console.log(`[API Response] Access denied (expected): ${errorMessage}`);
            }
          } else if (status >= 500) {
            console.error("[API Response] Error intercepted:", status, error?.response?.data);
            showErrorToast("500", "generic", errorMessage);
          } else {
            console.error("[API Response] Error intercepted:", status, error?.response?.data);
          }
        } else {
          console.error("[API Response] Error intercepted:", error?.message);
        }

        return Promise.reject(error);
      }
    );
  } else {
    console.log("[makeApi] Adding response interceptor for no-auth API");
    api.interceptors.response.use(
      (response: AxiosResponse) => {
        console.log("[API Response] Success (no auth):", response.config.url, response.data);
        return response.data;
      },
      (error: AxiosError) => {
        console.error("[API Response] Error (no auth):", error?.response?.status, error?.response?.data);
        if (
          error.response &&
          error.response.status === 409 &&
          (error.response.data as any)?.code === "SESSION_CONFLICT"
        ) {
          console.warn("[API Response] Session conflict detected", error.response.data);
        }
        return Promise.reject(error);
      }
    );
  }

  console.log("[makeApi] API instance created successfully");
  return api;
}

export const apiWithAuth = makeApi(true);
export const apiWithoutAuth = makeApi(false);
