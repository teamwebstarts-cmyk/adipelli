import axios, { AxiosInstance, AxiosError, AxiosResponse } from "axios";
import { Platform } from "react-native";
import * as Device from 'expo-device';
import { session } from "./sessionManager";
import { apiBaseUrl, getApiBaseUrlCandidates } from "./config";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AUTHINFO_KEY } from "./sessionManager";
import { logger } from "../utils/logger";
import { handleApiError } from "../utils/apiErrorHandler";

// Get device information for API headers
const getDeviceInfo = () => {
  const brand = Device.brand || '';
  const modelName = Device.modelName || '';
  const osName = Device.osName || Platform.OS;
  const osVersion = Device.osVersion || '';
  
  // Create a clean, readable device description
  // Prioritize brand + model for a clean name like "Motorola Edge 50 Fusion"
  let deviceDescription = '';
  
  if (brand && modelName) {
    // Check if model already contains brand name
    if (modelName.toLowerCase().includes(brand.toLowerCase())) {
      deviceDescription = modelName;
    } else {
      deviceDescription = `${brand} ${modelName}`;
    }
  } else if (modelName) {
    deviceDescription = modelName;
  } else if (brand) {
    deviceDescription = `${brand} Device`;
  } else if (Platform.OS === 'ios') {
    deviceDescription = 'iPhone';
  } else if (Platform.OS === 'android') {
    deviceDescription = 'Android Device';
  } else {
    deviceDescription = 'Mobile Device';
  }
  
  return {
    deviceName: deviceDescription,
    deviceModel: modelName,
    platform: Platform.OS,
    osName,
    osVersion,
    brand,
  };
};

// This function is deprecated - use getUserFriendlyErrorMessage and feedback.error() instead
// Keeping for backward compatibility but it no longer shows toast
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
  // Only log, don't show UI error - errors should be handled by components using feedback.error()
  logger.error("[API ERROR]", { errorCode, type, message });
}

export function makeApi(
  withAuth: boolean = true,
  options: { baseUrl?: string; contentType?: string } = {}
): AxiosInstance {
  const { baseUrl = apiBaseUrl, contentType = "application/json" } = options;
  const fallbackBaseUrls = [
    baseUrl,
    ...getApiBaseUrlCandidates().filter((candidate) => candidate !== baseUrl),
  ];
  logger.debug("[makeApi] Creating API instance", { withAuth, baseUrl });

  // Get device info for headers
  const deviceInfo = getDeviceInfo();

  const api = axios.create({
    baseURL: baseUrl,
    headers: { 
      "Content-Type": contentType,
      "X-Device-Name": deviceInfo.deviceName,
      "X-Device-Platform": deviceInfo.platform,
      "X-Device-Model": deviceInfo.deviceModel,
      "X-Device-OS": `${deviceInfo.osName} ${deviceInfo.osVersion}`.trim(),
    },
    withCredentials: withAuth, // Only use credentials for authenticated requests
    timeout: 30000, // 30 seconds timeout
  });

  const isRetriableNetworkError = (error: AxiosError) => {
    if (error.response) return false;
    const code = (error.code ?? "").toLowerCase();
    const message = (error.message ?? "").toLowerCase();

    return (
      code === "err_network" ||
      code === "econnaborted" ||
      code === "etimedout" ||
      code === "enotfound" ||
      code === "econnrefused" ||
      message.includes("network error") ||
      message.includes("network request failed") ||
      message.includes("timeout")
    );
  };

  const tryFallbackRequest = (error: AxiosError) => {
    if (!isRetriableNetworkError(error) || !error.config) {
      return null;
    }

    const requestConfig = error.config as any;
    const alreadyTried: string[] = Array.isArray(requestConfig.__triedBaseUrls)
      ? requestConfig.__triedBaseUrls
      : [requestConfig.baseURL || baseUrl];

    const nextBaseUrl = fallbackBaseUrls.find((candidate) => !alreadyTried.includes(candidate));
    if (!nextBaseUrl) {
      return null;
    }

    requestConfig.__triedBaseUrls = [...alreadyTried, nextBaseUrl];
    requestConfig.baseURL = nextBaseUrl;
    api.defaults.baseURL = nextBaseUrl;

    logger.warn("[API Retry] Network error, switching backend URL", {
      from: alreadyTried[alreadyTried.length - 1],
      to: nextBaseUrl,
      url: requestConfig.url,
    });

    return api.request(requestConfig);
  };

  if (withAuth) {
    logger.debug("[makeApi] Adding auth interceptors");

    // Request interceptor
    api.interceptors.request.use(
        async (config: any) => {
            const token = await session.getToken();
            logger.debug('[API Request] Token retrieved', { hasToken: !!token });

            if (!token) {
                throw new Error('Your session is not active. Please login again.');
            }

            if (!config.headers) config.headers = {};
            config.headers['Authorization'] = `Bearer ${token}`;
            return config;
        },
        (error: AxiosError) => Promise.reject(error)
    );


    // Response interceptor
    api.interceptors.response.use(
      (response: AxiosResponse) => {
        logger.debug("[API Response] Success", { url: response.config.url });
        return response.data;
      },
      async (error: AxiosError) => {
        const fallbackResponse = tryFallbackRequest(error);
        if (fallbackResponse) {
          return fallbackResponse;
        }

        // Check if global error handling is suppressed for this request
        const suppressGlobalError = error.config?.headers?.['X-Suppress-Global-Error'] === 'true';
        
        if (error.response) {
          const status = error.response.status;
          const isSessionEndpoint = error.config?.url?.includes("/session");

          // Handle 401 errors (session expired)
          if (status === 401) {
            // If 401 is from session removal endpoint, it's expected (session already expired)
            // Don't try to call session.end() again to avoid loops
            if (isSessionEndpoint && error.config?.method === 'delete') {
              logger.debug("[API Response] 401 from session removal - session already expired, skipping cleanup");
            } else {
              logger.warn("[API Response] Session expired (401). Clearing session and triggering logout.");
              // Clear session and trigger invalidation callbacks
              try {
                await session.end();
                logger.info("[API Response] Session cleared successfully");
              } catch (sessionError: any) {
                // Silently handle errors during session cleanup (401s are expected)
                if (sessionError?.response?.status === 401) {
                  logger.debug("[API Response] Session already expired during cleanup");
                } else {
                  logger.warn("[API Response] Error clearing session (non-critical)", { message: sessionError?.message });
                }
                // Still try to clear from storage directly
                try {
                  await AsyncStorage.removeItem(AUTHINFO_KEY);
                  // Trigger invalidation manually
                  session.triggerInvalidation();
                } catch (clearError) {
                  logger.warn("[API Response] Error clearing storage", { error: clearError });
                }
              }
            }
            // Show toast message for 401 errors (unless suppressed)
            if (!suppressGlobalError) {
              handleApiError(error, true);
            }
          } else {
            // Handle all other errors (403, 404, 500, etc.) - show toast for all (unless suppressed)
            if (!suppressGlobalError) {
              handleApiError(error, true);
            }
          }
        } else {
          // Handle network errors (no response) - unless suppressed
          if (!suppressGlobalError) {
            handleApiError(error, true);
          }
        }

        return Promise.reject(error);
      }
    );
  } else {
    logger.debug("[makeApi] Adding response interceptor for no-auth API");

    // Add request interceptor to log requests and REMOVE any auth headers
    api.interceptors.request.use(
      (config: any) => {
        // COMPLETELY REMOVE Authorization header to prevent any auth checks
        if (config.headers) {
          delete config.headers['Authorization'];
          delete config.headers['authorization'];
        }
        logger.debug("[API Request (no auth)]", { 
          url: config.baseURL + config.url, 
          method: config.method 
        });
        return config;
      },
      (error: AxiosError) => {
        logger.error("[API Request (no auth)] Error", { error });
        return Promise.reject(error);
      }
    );

    api.interceptors.response.use(
      (response: AxiosResponse) => {
        logger.debug("[API Response] Success (no auth)", { 
          url: response.config.url, 
          status: response.status 
        });
        return response.data;
      },
      (error: AxiosError) => {
        const fallbackResponse = tryFallbackRequest(error);
        if (fallbackResponse) {
          return fallbackResponse;
        }

        const suppressGlobalError =
          error.config?.headers?.["X-Suppress-Global-Error"] === "true";

        // Handle all errors for non-auth API calls - show toast unless suppressed
        if (!suppressGlobalError) {
          handleApiError(error, true);
        }

        // Network errors (no response from server)
        if (!error.response) {
          logger.error("[API Response] Network Error - Backend might not be running or unreachable", {
            message: error.message,
            code: error.code,
            baseURL: error.config?.baseURL,
            url: error.config?.url,
          });
        }

        if (
          error.response &&
          error.response.status === 409 &&
          (error.response.data as any)?.code === "SESSION_CONFLICT"
        ) {
          logger.warn("[API Response] Session conflict detected", { data: error.response.data });
        }
        return Promise.reject(error);
      }
    );
  }

  logger.debug("[makeApi] API instance created successfully");
  return api;
}

// Pre-made instances
export const apiWithAuth = makeApi(true);
export const apiWithoutAuth = makeApi(false);

// Export session and apiBaseUrl for use in other modules
export { session, apiBaseUrl };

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