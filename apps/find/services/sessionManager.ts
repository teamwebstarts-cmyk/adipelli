import { Platform } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from "../utils/logger";
import { User } from "./user";
import { Session as SessionApi } from "./session";

const AUTHINFO_KEY = 'authInfo';

// Instantiate services locally to avoid circular dependency with index.ts
const userService = new User("users");
const sessionService = new SessionApi("session");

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
            logger.warn("[Storage] Error reading from storage", { error });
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
            logger.warn("[Storage] Error writing to storage", { error });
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
            logger.warn("[Storage] Error removing from storage", { error });
        }
    }
};

// Session invalidation callback type
type SessionInvalidationCallback = () => void;

class Session {
    private get authInfo() {
        logger.debug("[Session] Reading authInfo from storage");
        return JSON.parse(storage.getItem(AUTHINFO_KEY) ?? "null");
    }

    private isEndingSession = false;
    private invalidationCallbacks: Set<SessionInvalidationCallback> = new Set();
    private apiInstance: any = null;
    private lastSessionCheck: { result: boolean; timestamp: number } | null = null;
    private readonly SESSION_CHECK_CACHE_MS = 2000; // Cache session check for 2 seconds

    // Register callback for session invalidation
    onInvalidation(callback: SessionInvalidationCallback) {
        this.invalidationCallbacks.add(callback);
        return () => {
            this.invalidationCallbacks.delete(callback);
        };
    }

    // Trigger session invalidation callbacks
    triggerInvalidation() {
        logger.debug('[Session] Triggering session invalidation callbacks');
        this.invalidationCallbacks.forEach(callback => {
            try {
                callback();
            } catch (error) {
                logger.error('[Session] Error in invalidation callback', { error });
            }
        });
    }

    private async getAuthInfo() {
        logger.debug('[Session] Reading authInfo from storage');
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
        logger.debug('[Session] Get user', { hasUser: !!authInfo?.user });
        return authInfo?.user;
    }

    async getToken() {
        const authInfo = await this.getAuthInfo();
        logger.debug('[Session] Get token', { hasToken: !!authInfo?.token });
        return authInfo?.token;
    }

    /**
     * Check if there's an active session by validating with the server
     * This ensures the session is still valid on the server side
     * Uses caching to prevent excessive API calls
     */
    async hasActiveSession(forceCheck: boolean = false): Promise<boolean> {
        try {
            const token = await this.getToken();
            const user = await this.getUser();

            // If no token or user locally, no active session
            if (!token || !user) {
                logger.debug('[Session] No token or user found locally');
                this.lastSessionCheck = { result: false, timestamp: Date.now() };
                return false;
            }

            // Use cached result if available and not forcing check
            if (!forceCheck && this.lastSessionCheck) {
                const cacheAge = Date.now() - this.lastSessionCheck.timestamp;
                if (cacheAge < this.SESSION_CHECK_CACHE_MS) {
                    logger.debug('[Session] Using cached session check result');
                    return this.lastSessionCheck.result;
                }
            }

            // Validate session with server — bounded wait so cold starts don't block the app.
            const VALIDATION_TIMEOUT_MS = 4000;
            try {
                const currentUser = await Promise.race([
                    userService.get(user._id),
                    new Promise<null>((_, reject) =>
                        setTimeout(() => reject(new Error('SESSION_VALIDATION_TIMEOUT')), VALIDATION_TIMEOUT_MS)
                    ),
                ]);

                if (currentUser && currentUser._id) {
                    logger.info('[Session] Session validated successfully with server');
                    this.lastSessionCheck = { result: true, timestamp: Date.now() };
                    return true;
                }

                logger.warn('[Session] User not found on server - session invalid');
                await this.clearSession();
                this.lastSessionCheck = { result: false, timestamp: Date.now() };
                return false;
            } catch (apiError: any) {
                const status = apiError?.response?.status;
                const code = apiError?.response?.data?.code;

                if (status === 401 || status === 403) {
                    logger.warn('[Session] Session validation failed - 401/403 received');
                    await this.clearSession();
                    this.lastSessionCheck = { result: false, timestamp: Date.now() };
                    return false;
                }

                const isTransient =
                    apiError?.message === 'SESSION_VALIDATION_TIMEOUT' ||
                    apiError?.isNetworkError ||
                    status === 503 ||
                    status === 500 ||
                    code === 'STARTING_UP' ||
                    code === 'DATABASE_UNAVAILABLE';

                if (isTransient) {
                    logger.warn('[Session] Server unavailable during validation — keeping local session', {
                        message: apiError?.message,
                        status,
                        code,
                    });
                    return true;
                }

                logger.warn('[Session] Error validating session with server', { message: apiError?.message });
                return true;
            }
        } catch (error) {
            logger.error('[Session] Error checking active session', { error });
            this.lastSessionCheck = { result: false, timestamp: Date.now() };
            return false;
        }
    }

    /**
     * Clear session check cache (call this after login/logout)
     */
    clearSessionCache() {
        this.lastSessionCheck = null;
    }

    /**
     * Refetch current user from server and update stored authInfo (e.g. after updating age or profile).
     */
    async refreshUser(): Promise<void> {
        const authInfo = await this.getAuthInfo();
        if (!authInfo?.token || !authInfo?.user?._id) return;
        try {
            const freshUser = await userService.get(authInfo.user._id);
            if (freshUser?._id) {
                await AsyncStorage.setItem(AUTHINFO_KEY, JSON.stringify({ token: authInfo.token, user: freshUser }));
                this.clearSessionCache();
            }
        } catch (err) {
            logger.warn('[Session] refreshUser failed', { error: err });
        }
    }

    /**
     * Clear session without making API call (for 401 errors)
     */
    private async clearSession() {
        logger.info('[Session] Clearing session due to invalidation');
        try {
            await AsyncStorage.removeItem(AUTHINFO_KEY);
            // Clear cache when session is cleared
            this.clearSessionCache();
            logger.info('[Session] Session cleared from storage');
            this.triggerInvalidation();
        } catch (error) {
            logger.error('[Session] Error clearing session', { error });
        }
    }

    async start(authToken: string, force: boolean = false) {
        logger.info(`[Session] Starting session`, { force });
        try {
            const { token, user } = await sessionService.add(authToken, force);
            await AsyncStorage.setItem(AUTHINFO_KEY, JSON.stringify({ token, user }));
            // Clear cache when session starts
            this.clearSessionCache();
            logger.info('[Session] Session started successfully', { hasToken: !!token, hasUser: !!user });
            return { token, user };
        } catch (error) {
            // Removed log.error here. It is handled below or rethrown.
            const status = (error as any)?.response?.status;
            const code = (error as any)?.response?.data?.code;

            // If we received a session conflict (409) from the server and
            // this attempt was not forced, automatically retry once with
            // `force=true` to provide a smoother restart/login experience.
            if (!force && status === 409 && code === 'SESSION_CONFLICT') {
                logger.warn('[Session] Session conflict detected, retrying with force=true');
                try {
                    const { token, user } = await sessionService.add(authToken, true);
                    await AsyncStorage.setItem(AUTHINFO_KEY, JSON.stringify({ token, user }));
                    this.clearSessionCache();
                    logger.info('[Session] Session started successfully (forced)', { hasToken: !!token, hasUser: !!user });
                    return { token, user };
                } catch (err2) {
                    logger.error('[Session] Forced start failed', { error: err2 });
                    throw err2;
                }
            }

            logger.error('[Session] Failed to start session', { error });
            throw error;
        }
    }

    async end(): Promise<string> {
        logger.info('[Session] Ending session...');
        if (this.isEndingSession) {
            logger.warn('[Session] Session end already in progress');
            return '#/home/login';
        }

        this.isEndingSession = true;
        const authInfo = await this.getAuthInfo();
        logger.debug('[Session] Current authInfo', { hasAuthInfo: !!authInfo });

        try {
            if (authInfo) {
                try {
                    await sessionService.remove();
                    logger.info('[Session] Session removed from server');
                } catch (error: any) {
                    // 401 errors are expected when session is already expired/invalid
                    // Silently handle them without showing to UI
                    if (error?.response?.status === 401) {
                        logger.debug('[Session] Session already expired/invalid, skipping server removal');
                    } else {
                        // Only log non-401 errors, but don't propagate them
                        logger.warn('[Session] Error removing session (non-critical)', {
                            status: error?.response?.status,
                            message: error?.message
                        });
                    }
                }
                await AsyncStorage.removeItem(AUTHINFO_KEY);
                // Clear cache when session ends
                this.clearSessionCache();
                this.triggerInvalidation();
                logger.info('[Session] Session removed from storage');
            }
            return authInfo?.user?.orgId?.loginURL ?? '#/home/login';
        } finally {
            this.isEndingSession = false;
        }
    }
}

export const session = new Session();
export { AUTHINFO_KEY };
