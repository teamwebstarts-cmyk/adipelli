import axios, { AxiosInstance, AxiosError, AxiosResponse } from "axios";
import { Platform } from "react-native";
import { sessionService } from ".";
import { makeSseApi } from "./sse";

const AUTHINFO_KEY = 'authInfo';

// Track last network error log time to prevent spam
let lastNetworkErrorLog = 0;

class Session {
  private get authInfo() {
    console.log("[Session] Reading authInfo from storage");
    if (typeof sessionStorage !== "undefined") {
      try {
        return JSON.parse(sessionStorage.getItem(AUTHINFO_KEY) ?? "null");
      } catch (e) {
        console.warn('[Session] Failed to parse authInfo from sessionStorage', e);
        return null;
      }
    }
    console.log('[Session] sessionStorage not available; returning null');
    return null;
  }

    private isEndingSession = false;

    get active() {
        const active = this.authInfo != null;
        console.log("[Session] Active:", active);
        return active;
    }

    get user() {
        console.log("[Session] Get user:", this.authInfo?.user);
        return this.authInfo?.user;
    }

    get token() {
        console.log("[Session] Get token:", this.authInfo?.token);
        return this.authInfo?.token;
    }

    async start(authToken: string, force: boolean = false) {
        console.log(`[Session] Starting session with authToken=${authToken}, force=${force}`);
        try {
            const { token, user } = await sessionService.add(authToken, force);
        if (typeof sessionStorage !== "undefined") {
          sessionStorage.setItem(AUTHINFO_KEY, JSON.stringify({ token, user }));
        } else {
          try {
            const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
            await AsyncStorage.setItem(AUTHINFO_KEY, JSON.stringify({ token, user }));
          } catch (e) {
            console.warn('[Session] AsyncStorage not available to persist authInfo', e);
          }
        }
            console.log("[Session] Session started successfully:", { token, user });
            return { token, user };
        } catch (error) {
            console.error("[Session] Failed to start session:", error);
            throw error;
        }
    }

    async end(): Promise<string> {
        console.log("[Session] Ending session...");
        if (this.isEndingSession) {
            console.warn("[Session] Session end already in progress");
            return '#/home/login';
        }

        this.isEndingSession = true;
        const authInfo = this.authInfo;
        console.log("[Session] Current authInfo:", authInfo);

        try {
            if (authInfo) {
                try {
                    await sessionService.remove();
                    console.log("[Session] Session removed from server");
                } catch (error: any) {
                    // 401 errors are expected when session is already expired/invalid
                    // Silently handle them without showing to UI
                    if (error?.response?.status === 401) {
                        console.log("[Session] Session already expired/invalid, skipping server removal");
                    } else {
                        // Only log non-401 errors, but don't propagate them
                        console.warn("[Session] Error removing session (non-critical):", error?.response?.status || error?.message);
                    }
                }
                if (typeof sessionStorage !== "undefined") {
                  sessionStorage.removeItem(AUTHINFO_KEY);
                } else {
                  try {
                    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
                    await AsyncStorage.removeItem(AUTHINFO_KEY);
                  } catch (e) {
                    console.warn('[Session] AsyncStorage not available to remove authInfo', e);
                  }
                }
                console.log("[Session] Session removed from storage");
            }
            return authInfo?.user?.orgId?.loginURL ?? '#/home/login';
        } finally {
            this.isEndingSession = false;
        }
    }
}

export const session = new Session();

// API Base URL Configuration
// For Android Emulator: use http://10.0.2.2:8000/api/v1 (10.0.2.2 is the special IP to access host machine)
// For iOS Simulator: use http://localhost:8000/api/v1
// For Physical Device: use your computer's local IP (e.g., http://10.153.219.172:8000/api/v1)
// You can also set this via environment variable: EXPO_PUBLIC_API_BASE_URL
const getApiBaseUrl = (): string => {
  // Check for environment variable first
  if (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }
  
  // Default based on platform
  if (__DEV__) {
    // Development mode
    if (Platform.OS === 'android') {
      // For Android: Use local IP address (works for both emulator and physical devices)
      // Android emulator can also use 10.0.2.2, but local IP is more reliable
      // Update this IP if your computer's IP changes
      return "http://192.168.1.10:8000/api/v1/";
    } else if (Platform.OS === 'ios') {
      // iOS simulator can use localhost
      return "http://192.168.1.10:8000/api/v1/";
    } else {
      // Web can use localhost
      return "https://api.adipelli.com/api/v1/";
    }
  }
  
  // Production: update with your production URL
  return "https://api.adipelli.com/api/v1/";
};

export const apiBaseUrl = getApiBaseUrl();
export const serverBaseUrl = apiBaseUrl.replace(/\/api\/v1\/?$/, "");

export const resolveImageUrl = (imageInput?: string | { url?: string } | null) => {
  if (!imageInput) return undefined;

  let imagePath: string;
  if (typeof imageInput === 'object' && imageInput !== null) {
    if (imageInput.url) {
      imagePath = imageInput.url;
    } else {
      return undefined;
    }
  } else if (typeof imageInput === 'string') {
    imagePath = imageInput;
  } else {
    return undefined;
  }

  if (imagePath.startsWith("http") || imagePath.startsWith("file")) return imagePath;
  // If it's a short string (e.g. emoji), return as is (but callers need to handle text vs image)
  if (imagePath.length < 5 && !imagePath.includes("/")) return imagePath;

  if (imagePath.startsWith("/")) {
    return `${serverBaseUrl}${imagePath}`;
  }
  return `${serverBaseUrl}/${imagePath}`;
};

/**
 * Calculate stock status consistently across the application
 * @param quantity - Current stock quantity
 * @param thresholdLow - Low stock threshold (default: 5)
 * @param status - Optional status string from API (e.g., "OUT_OF_STOCK", "LOW_STOCK", "IN_STOCK")
 * @returns Object with status, label, color, and background color
 */
export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface StockStatusInfo {
  status: StockStatus;
  label: string;
  color: string;
  bgColor: string;
  isInStock: boolean;
  isLowStock: boolean;
  isOutOfStock: boolean;
}

export function calculateStockStatus(
  quantity: number = 0,
  thresholdLow: number = 5,
  status?: string | null
): StockStatusInfo {
  const qty = Number(quantity ?? 0);
  const threshold = Number(thresholdLow ?? 5);

  // If status is provided from API, use it (normalize it first)
  let finalStatus: StockStatus;
  if (status) {
    const normalizedStatus = status.toString().toUpperCase().trim();
    if (normalizedStatus.includes("OUT") || normalizedStatus === "OUT_OF_STOCK") {
      finalStatus = "OUT_OF_STOCK";
    } else if (normalizedStatus.includes("LOW") || normalizedStatus === "LOW_STOCK") {
      finalStatus = "LOW_STOCK";
    } else {
      finalStatus = "IN_STOCK";
    }
  } else {
    // Derive status from quantity and threshold
    if (qty === 0) {
      finalStatus = "OUT_OF_STOCK";
    } else if (qty <= threshold) {
      finalStatus = "LOW_STOCK";
    } else {
      finalStatus = "IN_STOCK";
    }
  }

  // Generate label, color, and background color
  const label =
    finalStatus === "IN_STOCK"
      ? "In Stock"
      : finalStatus === "LOW_STOCK"
      ? "Low Stock"
      : "Out of Stock";

  const color =
    finalStatus === "OUT_OF_STOCK"
      ? "#EF4444" // Red
      : finalStatus === "LOW_STOCK"
      ? "#F59E0B" // Yellow/Orange
      : "#10B981"; // Green

  const bgColor =
    finalStatus === "OUT_OF_STOCK"
      ? "#FEE2E2" // Light red
      : finalStatus === "LOW_STOCK"
      ? "#FEF3C7" // Light yellow
      : "#DCFCE7"; // Light green

  return {
    status: finalStatus,
    label,
    color,
    bgColor,
    isInStock: finalStatus === "IN_STOCK" || finalStatus === "LOW_STOCK",
    isLowStock: finalStatus === "LOW_STOCK",
    isOutOfStock: finalStatus === "OUT_OF_STOCK",
  };
}

export function showErrorToast(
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

    // Request interceptor (async to support AsyncStorage in React Native)
    api.interceptors.request.use(
      async (config: any) => {
        // Try to read token from sessionStorage (web) or AsyncStorage (RN)
        let token: string | null = null;
        try {
          if (typeof sessionStorage !== 'undefined') {
            const info = JSON.parse(sessionStorage.getItem(AUTHINFO_KEY) ?? 'null');
            token = info?.token ?? null;
          } else {
            const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
            const json = await AsyncStorage.getItem(AUTHINFO_KEY);
            token = json ? JSON.parse(json).token : null;
          }
        } catch (e) {
          console.warn('[API Request] Failed to read token from storage', e);
        }

        console.log('[API Request] URL:', config.url, 'Method:', config.method);
        console.log('[API Request] Token:', !!token);

        if (!token) {
          console.error('[API Request] No token found! Throwing error.');
          throw new Error('Your session is not active. Please login again.');
        }

        if (!config.headers) config.headers = {};
        config.headers['Authorization'] = `Bearer ${token}`;
        return config;
      },
      (error: AxiosError) => {
        console.error('[API Request] Error in request interceptor:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    api.interceptors.response.use(
      (response: AxiosResponse) => {
        console.log("[API Response] Success:", response.config.url, response.data);
        return response.data;
      },
      async (error: AxiosError) => {
        // Check if it's a network error (no response)
        const isNetworkError = !error.response && (error.message === "Network Error" || error.code === "ERR_NETWORK");
        
        if (isNetworkError) {
          // Only log network errors once per minute to avoid spam
          const now = Date.now();
          if (now - lastNetworkErrorLog > 60000) { // 1 minute
            console.warn("[API Response] Network Error - Check your internet connection");
            lastNetworkErrorLog = now;
          }
        } else if (error.response) {
          const status = error.response.status;
          const data: any = error.response.data;
          const errorMessage = data?.message || "Unexpected error";
          const url = error.config?.url || '';

          // Check if this is an expected 403 error (e.g., role-based access control)
          const isExpected403 = status === 403 && (
            errorMessage.includes('Only customers') ||
            errorMessage.includes('Only owners') ||
            errorMessage.includes('permission') ||
            errorMessage.includes('access denied')
          );

          if (status === 401) {
            console.warn("[API Response] Session expired. Navigate to login.");
            // Clear the session when 401 is received
            // Use dynamic import to avoid circular dependencies
            try {
              const { session } = await import('./sessionManager');
              // Clear session cache and trigger invalidation
              session.clearSessionCache();
              // Try to clear session storage directly to avoid making another API call
              const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
              await AsyncStorage.removeItem(AUTHINFO_KEY);
              // Also clear from sessionStorage if on web
              if (typeof sessionStorage !== 'undefined') {
                sessionStorage.removeItem(AUTHINFO_KEY);
              }
              // Trigger invalidation callbacks
              session.triggerInvalidation();
              console.log("[API Response] Session cleared due to 401 error");
            } catch (clearError) {
              console.error("[API Response] Failed to clear session on 401", clearError);
            }
          } else if (status === 403) {
            // Only log/show toast for unexpected 403 errors
            if (!isExpected403) {
              console.error("[API Response] Error intercepted:", status, error?.response?.data);
              showErrorToast("403", "subscription", errorMessage);
            } else {
              // Silently handle expected 403 errors (role-based access control)
              // Components will handle these gracefully
              console.log(`[API Response] Access denied (expected): ${errorMessage}`);
            }
          } else if (status >= 500) {
            console.error("[API Response] Error intercepted:", status, error?.response?.data);
            showErrorToast("500", "generic", errorMessage);
          } else {
            // Log other errors
            console.error("[API Response] Error intercepted:", status, error?.response?.data);
          }
        } else {
          // Log other types of errors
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

// Pre-made instances
export const apiWithAuth = makeApi(true);
export const apiWithoutAuth = makeApi(false);
export const sseWithAuth = makeSseApi(true);

// import axios, {
//   AxiosInstance,
//   AxiosError,
//   AxiosResponse
// } from "axios";
// import { sessionService } from './index';
// import { makeSseApi } from './sse';

// const AUTHINFO_KEY = 'authInfo';

// class Session {
//     private get authInfo() {
//         return JSON.parse(sessionStorage.getItem(AUTHINFO_KEY) ?? "null");
//     }

//     private isEndingSession = false;

//     get active() {
//         return this.authInfo != null;
//     }

//     get user() {
//         return this.authInfo?.user;
//     }

//     get token() {
//         return this.authInfo?.token;
//     }

//     async start(authToken: string, force: boolean = false) {
//         console.log(`Starting session with authToken, force=${force}`);
//         try {
//             const { token, user } = await sessionService.add(authToken, force);
//             sessionStorage.setItem(AUTHINFO_KEY, JSON.stringify({ token, user }));
//             console.log('Session started successfully');
//             return { token, user };
//         } catch (error) {
//             console.error('Failed to start session:', error);
//             throw error;
//         }
//     }

//     /*
//    * Ends session.
//    * Might do any handshake with server in future. Hence async
//    * Clears session information from session storage
//    * @return: URL to redirect to for relogging in
//    */

//     async end(): Promise<string> {
//         if (this.isEndingSession) {
//             console.warn("Session end already in progress");
//             return '#/home/login';
//         }
        
//         this.isEndingSession = true;
//         const authInfo = this.authInfo;
//         console.log("session.end", authInfo);
        
//         try {
//             if (authInfo) {
//                 // Call the session service remove method to invalidate the token on the server
//                 try {
//                     await sessionService.remove();
//                 } catch (error) {
//                     console.error("Error removing session:", error);
//                 }
//                 // Clean up local session storage
//                 sessionStorage.removeItem(AUTHINFO_KEY);
//             }
//             return authInfo?.user?.orgId?.loginURL ?? '#/home/login';
//         } finally {
//             this.isEndingSession = false;
//         }
//     }
// }

// export const session = new Session();

// // Function to check if the user is authorized based on their role
// export const isAuthorized = (requiredRoles: string[]) => {
//     const user = session.user;
//     return user && requiredRoles.includes(user.role);
// };

// /**
//  * Create an API with interceptors with/without auth information.
//  * Supply options for baseURL and contentType if different from default
//  */

// // BASE_URL, if set, has where API is hosted; if not, the same server hosts API & app
// // export const apiBaseUrl = new URL('/api/v1', process.env.BASE_URL ? process.env.BASE_URL : window?.location?.href)?.href
// export const apiBaseUrl = 'http://localhost:8000/api/v1'
// console.log("apiBaseUrl", apiBaseUrl)
// export function showErrorToast(errorCode: "403" | "500", type: "subscription" | "generic", errorMsg?: string) {
//     let message = errorMsg || "An unexpected error occurred.";
    
//     if (errorCode === "403") {
//         if (type === "subscription") {
//             message = errorMsg || "Access denied. Please check your subscription or permissions.";
//         } else {
//             message = errorMsg || "You don't have permission to access this resource.";
//         }
//     } else if (errorCode === "500") {
//         message = errorMsg || "Server is currently unavailable. Please try again later.";
//     }

//     // Show toast message instead of redirecting
//     console.error(message);
// }

// export function makeApi(
//   withAuth: boolean = true,
//   options: { baseUrl: string; contentType: string } = {
//     baseUrl: apiBaseUrl,
//     contentType: "application/json"
//   }
// ): AxiosInstance {
//   const api = axios.create({
//     baseURL: options.baseUrl,
//     headers: { "Content-type": options.contentType },
//     withCredentials: true
//   });

//   if (withAuth) {
//     // Add Authorization header
//     api.interceptors.request.use(
//       (config: any) => {
//         const token = session.token;

//         if (!token) {
//           throw new Error(
//             "Your login session is no longer active; please relogin and try again"
//           );
//         }

//         if (!config.headers) config.headers = {};

//         config.headers["Authorization"] = `Bearer ${token}`;
//         return config;
//       },
//       (error: AxiosError) => Promise.reject(error)
//     );

//     // Response interceptor with typed error handling
//     api.interceptors.response.use(
//       (response: AxiosResponse) => response.data,
//       async (error: AxiosError) => {
//         if (error.response) {
//           const status = error.response.status;
//           const data: any = error.response.data;
//           const errorMessage = data?.message || "An unexpected error occurred.";

//           // ------------------------
//           // 401 - Session expired
//           // ------------------------
//           if (status === 401) {
//             if (!session.active) {
//               console.warn("Session already expired");
//               throw error;
//             }

//             // Avoid loop for logout
//             if (
//               error.config?.url?.includes("/session") &&
//               error.config?.method === "DELETE"
//             ) {
//               sessionStorage.removeItem(AUTHINFO_KEY);
//               console.error("Session expired. Please log in again.");
//               window.location.href = "#/home/login";
//               return;
//             }

//             const redirectUrl = await session.end();
//             window.location.href = redirectUrl;
//           }

//           // ------------------------
//           // 403 - Forbidden
//           // ------------------------
//           else if (status === 403) {
//             showErrorToast("403", "subscription", errorMessage);
//           }

//           // ------------------------
//           // 500+ - Server errors
//           // ------------------------
//           else if (status >= 500) {
//             showErrorToast(
//               "500",
//               "generic",
//               "Server is currently unavailable. Please try again later."
//             );
//           }
//         }

//         return Promise.reject(error);
//       }
//     );
//   }

//   // -----------------------------------------------------
//   // Without auth version
//   // -----------------------------------------------------
//   else {
//     api.interceptors.response.use(
//       (response: AxiosResponse) => response.data,
//       async (error: AxiosError) => {
//         if (
//           error.response &&
//           error.response.status === 409 &&
//           (error.response.data as any)?.code === "SESSION_CONFLICT"
//         ) {
//           console.warn("Session conflict detected", error.response.data);
//           // custom logic here…
//         }

//         return Promise.reject(error);
//       }
//     );
//   }

//   return api;
// }

// /**
//  * api to call backend services with authentication, with json content type
//  */
// export const apiWithAuth = makeApi(true);

// export const sseWithAuth = makeSseApi(true);
  

// /**
//  * api to call backend services without authentication, with json content type
//  */
// export const apiWithoutAuth = makeApi(false);