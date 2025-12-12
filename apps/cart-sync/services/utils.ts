import axios, { AxiosInstance, AxiosError, AxiosResponse } from "axios";
import { Platform } from "react-native";
import { sessionService } from ".";
import { makeSseApi } from "./sse";
import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTHINFO_KEY = 'authInfo';

// Storage abstraction for React Native compatibility
const storage = {
  getItem: (key: string): string | null => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.sessionStorage) {
        return window.sessionStorage.getItem(key);
      }
      // For React Native, use in-memory storage
      return (storage as any)._memoryStorage?.[key] || null;
    } catch (error) {
      console.warn("[Storage] Error reading from storage:", error);
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(key, value);
      } else {
        // For React Native, use in-memory storage
        if (!(storage as any)._memoryStorage) {
          (storage as any)._memoryStorage = {};
        }
        (storage as any)._memoryStorage[key] = value;
      }
    } catch (error) {
      console.warn("[Storage] Error writing to storage:", error);
    }
  },
  removeItem: (key: string): void => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem(key);
      } else {
        // For React Native, remove from in-memory storage
        if ((storage as any)._memoryStorage) {
          delete (storage as any)._memoryStorage[key];
        }
      }
    } catch (error) {
      console.warn("[Storage] Error removing from storage:", error);
    }
  }
};

// Session invalidation callback type
type SessionInvalidationCallback = () => void;

class Session {
    private get authInfo() {
        console.log("[Session] Reading authInfo from storage");
        return JSON.parse(storage.getItem(AUTHINFO_KEY) ?? "null");
    }

    private isEndingSession = false;
    private invalidationCallbacks: Set<SessionInvalidationCallback> = new Set();
    private apiInstance: AxiosInstance | null = null;

    // Register callback for session invalidation
    onInvalidation(callback: SessionInvalidationCallback) {
        this.invalidationCallbacks.add(callback);
        return () => {
            this.invalidationCallbacks.delete(callback);
        };
    }

    // Trigger session invalidation callbacks
    triggerInvalidation() {
        console.log('[Session] Triggering session invalidation callbacks');
        this.invalidationCallbacks.forEach(callback => {
            try {
                callback();
            } catch (error) {
                console.error('[Session] Error in invalidation callback:', error);
            }
        });
    }

    private async getAuthInfo() {
        console.log('[Session] Reading authInfo from storage');
        const json = await AsyncStorage.getItem(AUTHINFO_KEY);
        return json ? JSON.parse(json) : null;
    }

    get active() {
        // Note: active cannot be async easily, so use caution in React Native
        // Recommended: maintain a local variable or state for active
        return false; // fallback, check with await getAuthInfo() when needed
    }

    async getUser() {
        const authInfo = await this.getAuthInfo();
        console.log('[Session] Get user:', authInfo?.user);
        return authInfo?.user;
    }

    async getToken() {
        const authInfo = await this.getAuthInfo();
        console.log('[Session] Get token:', authInfo?.token);
        return authInfo?.token;
    }

    /**
     * Check if there's an active session by validating with the server
     * This ensures the session is still valid on the server side
     */
    async hasActiveSession(): Promise<boolean> {
        try {
            const token = await this.getToken();
            const user = await this.getUser();
            
            // If no token or user locally, no active session
            if (!token || !user) {
                console.log('[Session] No token or user found locally');
                return false;
            }

            // Validate session with server by making a lightweight API call
            // We'll use the user service to get current user, which validates the token
            try {
                // Import userService dynamically to avoid circular dependencies
                const { userService } = await import('.');
                
                // Try to fetch current user by ID - this validates the session
                const currentUser = await userService.get(user._id);
                
                if (currentUser && currentUser._id) {
                    console.log('[Session] Session validated successfully with server');
                    return true;
                } else {
                    console.log('[Session] User not found on server - session invalid');
                    await this.clearSession();
                    return false;
                }
            } catch (apiError: any) {
                // If we get 401 or 403, session is invalid
                if (apiError?.response?.status === 401 || apiError?.response?.status === 403) {
                    console.warn('[Session] Session validation failed - 401/403 received');
                    await this.clearSession();
                    return false;
                }
                
                // For other errors (network, etc.), assume session might still be valid
                // but log the error
                console.warn('[Session] Error validating session with server:', apiError?.message);
                // Return true to avoid logging out on network errors
                return true;
            }
        } catch (error) {
            console.error('[Session] Error checking active session:', error);
            return false;
        }
    }

    /**
     * Clear session without making API call (for 401 errors)
     */
    private async clearSession() {
        console.log('[Session] Clearing session due to invalidation');
        try {
            await AsyncStorage.removeItem(AUTHINFO_KEY);
            console.log('[Session] Session cleared from storage');
            this.triggerInvalidation();
        } catch (error) {
            console.error('[Session] Error clearing session:', error);
        }
    }

    async start(authToken: string, force: boolean = false) {
        console.log(`[Session] Starting session with authToken=${authToken}, force=${force}`);
        try {
            const { token, user } = await sessionService.add(authToken, force);
            await AsyncStorage.setItem(AUTHINFO_KEY, JSON.stringify({ token, user }));
            console.log('[Session] Session started successfully:', { token, user });
            return { token, user };
        } catch (error) {
            console.error('[Session] Failed to start session:', error);
            throw error;
        }
    }

    async end(): Promise<string> {
        console.log('[Session] Ending session...');
        if (this.isEndingSession) {
            console.warn('[Session] Session end already in progress');
            return '#/home/login';
        }

        this.isEndingSession = true;
        const authInfo = await this.getAuthInfo();
        console.log('[Session] Current authInfo:', authInfo);

        try {
            if (authInfo) {
                try {
                    await sessionService.remove();
                    console.log('[Session] Session removed from server');
                } catch (error: any) {
                    // 401 errors are expected when session is already expired/invalid
                    // Silently handle them without showing to UI
                    if (error?.response?.status === 401) {
                        console.log('[Session] Session already expired/invalid, skipping server removal');
                    } else {
                        // Only log non-401 errors, but don't propagate them
                        console.warn('[Session] Error removing session (non-critical):', error?.response?.status || error?.message);
                    }
                }
                await AsyncStorage.removeItem(AUTHINFO_KEY);
                console.log('[Session] Session removed from storage');
            }
            return authInfo?.user?.orgId?.loginURL ?? '#/home/login';
        } finally {
            this.isEndingSession = false;
        }
    }
}

export const session = new Session();

// API Base URL - Backend runs on port 8000 by default
export const apiBaseUrl = "http://192.168.1.6:8000/api/v1/";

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
    withCredentials: withAuth, // Only use credentials for authenticated requests
    timeout: 30000, // 30 seconds timeout
  });

  if (withAuth) {
    console.log("[makeApi] Adding auth interceptors");

    // Request interceptor
    api.interceptors.request.use(
        async (config: any) => {
            const token = await session.getToken();
            console.log('[API Request] Token:', token);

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
        console.log("[API Response] Success:", response.config.url, response.data);
        return response.data;
      },
      async (error: AxiosError) => {
        console.error("[API Response] Error intercepted:", error?.response?.status, error?.response?.data);

        if (error.response) {
          const status = error.response.status;
          const data: any = error.response.data;
          const errorMessage = data?.message || "Unexpected error";
          const isSessionEndpoint = error.config?.url?.includes("/session");

          if (status === 401) {
            // If 401 is from session removal endpoint, it's expected (session already expired)
            // Don't try to call session.end() again to avoid loops
            if (isSessionEndpoint && error.config?.method === 'delete') {
              console.log("[API Response] 401 from session removal - session already expired, skipping cleanup");
            } else {
              console.warn("[API Response] Session expired (401). Clearing session and triggering logout.");
              // Clear session and trigger invalidation callbacks
              try {
                await session.end();
                console.log("[API Response] Session cleared successfully");
              } catch (sessionError: any) {
                // Silently handle errors during session cleanup (401s are expected)
                if (sessionError?.response?.status === 401) {
                  console.log("[API Response] Session already expired during cleanup");
                } else {
                  console.warn("[API Response] Error clearing session (non-critical):", sessionError?.message);
                }
                // Still try to clear from storage directly
                try {
                  await AsyncStorage.removeItem(AUTHINFO_KEY);
                  // Trigger invalidation manually
                  session.triggerInvalidation();
                } catch (clearError) {
                  console.warn("[API Response] Error clearing storage:", clearError);
                }
              }
            }
          } else if (status === 403) {
            showErrorToast("403", "subscription", errorMessage);
          } else if (status >= 500) {
            showErrorToast("500", "generic", errorMessage);
          }
        }

        return Promise.reject(error);
      }
    );
  } else {
    console.log("[makeApi] Adding response interceptor for no-auth API");

    // Add request interceptor to log requests and REMOVE any auth headers
    api.interceptors.request.use(
      (config: any) => {
        // COMPLETELY REMOVE Authorization header to prevent any auth checks
        if (config.headers) {
          delete config.headers['Authorization'];
          delete config.headers['authorization'];
        }
        console.log("[API Request (no auth)] URL:", config.baseURL + config.url, "Method:", config.method);
        console.log("[API Request (no auth)] Data:", config.data);
        console.log("[API Request (no auth)] Params:", config.params);
        console.log("[API Request (no auth)] Headers (auth removed):", config.headers);
        return config;
      },
      (error: AxiosError) => {
        console.error("[API Request (no auth)] Error:", error);
        return Promise.reject(error);
      }
    );

    api.interceptors.response.use(
      (response: AxiosResponse) => {
        console.log("[API Response] Success (no auth):", response.config.url, "Status:", response.status);
        console.log("[API Response] Data (no auth):", response.data);
        return response.data;
      },
      (error: AxiosError) => {
        console.error("[API Response] Error (no auth):", {
          url: error.config?.url,
          status: error?.response?.status,
          statusText: error?.response?.statusText,
          data: error?.response?.data,
          message: error.message,
          code: error.code,
        });

        // Network errors (no response from server)
        if (!error.response) {
          console.error("[API Response] Network Error - Backend might not be running or unreachable");
          console.error("[API Response] Error details:", {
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