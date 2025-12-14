import { Platform } from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTHINFO_KEY = 'authInfo';

class Session {
    private isEndingSession = false;

    private async getAuthInfo() {
        try {
            const json = await AsyncStorage.getItem(AUTHINFO_KEY);
            return json ? JSON.parse(json) : null;
        } catch (error) {
            console.error("[Session] Error reading authInfo:", error);
            return null;
        }
    }

    get active() {
        // Note: This is synchronous, so it may not be accurate in React Native
        // Use async methods when possible
        return false; // fallback, check with await getAuthInfo() when needed
    }

    async getUser() {
        const authInfo = await this.getAuthInfo();
        return authInfo?.user || null;
    }

    get token() {
        // Note: This is synchronous, so it may not be accurate in React Native
        // Use async methods when possible
        return null;
    }

    async getToken() {
        const authInfo = await this.getAuthInfo();
        return authInfo?.token || null;
    }

    async start(authToken: string, force: boolean = false) {
        console.log(`[Session] Starting session with authToken, force=${force}`);
        try {
            // Dynamic import to avoid circular dependency
            const { sessionService } = await import('./index');
            const { token, user } = await sessionService.add(authToken, force);
            await AsyncStorage.setItem(AUTHINFO_KEY, JSON.stringify({ token, user }));
            console.log('[Session] Session started successfully', { hasToken: !!token, hasUser: !!user });
            return { token, user };
        } catch (error) {
            console.error('[Session] Failed to start session', error);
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
        console.log('[Session] Current authInfo', { hasAuthInfo: !!authInfo });

        try {
            if (authInfo) {
                try {
                    // Dynamic import to avoid circular dependency
                    const { sessionService } = await import('./index');
                    await sessionService.remove();
                    console.log('[Session] Session removed from server');
                } catch (error: any) {
                    // 401 errors are expected when session is already expired/invalid
                    // Silently handle them without showing to UI
                    if (error?.response?.status === 401) {
                        console.log('[Session] Session already expired/invalid, skipping server removal');
                    } else {
                        // Only log non-401 errors, but don't propagate them
                        console.warn('[Session] Error removing session (non-critical)', { 
                            status: error?.response?.status, 
                            message: error?.message 
                        });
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

