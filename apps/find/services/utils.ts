import { sessionService } from "./sessionService";
import { makeSseApi } from "./sse";
import {
  apiBaseUrl,
  serverBaseUrl,
  AUTHINFO_KEY,
  apiWithAuth,
  apiWithoutAuth,
  setNetworkErrorHandler,
  setNetworkSuccessHandler,
} from "./apiConfig";

export {
  AUTHINFO_KEY,
  apiBaseUrl,
  serverBaseUrl,
  apiWithAuth,
  apiWithoutAuth,
  setNetworkErrorHandler,
  setNetworkSuccessHandler,
};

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
    imagePath = imageInput.trim();
  } else {
    return undefined;
  }

  if (
    !imagePath ||
    imagePath === 'null' ||
    imagePath === 'undefined' ||
    imagePath === 'none' ||
    imagePath.toLowerCase().includes('placeholder') ||
    imagePath.toLowerCase().includes('default')
  ) {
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