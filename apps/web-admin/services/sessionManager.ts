

const AUTHINFO_KEY = 'authInfo';

// Session invalidation callback type
type SessionInvalidationCallback = () => void;

class Session {
    private isEndingSession = false;
    private invalidationCallbacks: Set<SessionInvalidationCallback> = new Set();



    // Register callback for session invalidation
    onInvalidation(callback: SessionInvalidationCallback) {
        this.invalidationCallbacks.add(callback);
        return () => {
            this.invalidationCallbacks.delete(callback);
        };
    }

    // Trigger session invalidation callbacks
    triggerInvalidation() {
        console.debug('[Session] Triggering session invalidation callbacks');
        this.invalidationCallbacks.forEach(callback => {
            try {
                callback();
            } catch (error) {
                console.error('[Session] Error in invalidation callback', error);
            }
        });
    }

    private getAuthInfo() {
        try {
            const json = localStorage.getItem(AUTHINFO_KEY);
            return json ? JSON.parse(json) : null;
        } catch (e) {
            console.error("Error reading auth info from localStorage", e);
            return null;
        }
    }

    get active() {
        return !!this.getAuthInfo();
    }

    getUser() {
        const authInfo = this.getAuthInfo();
        return authInfo?.user;
    }

    getToken() {
        const authInfo = this.getAuthInfo();
        return authInfo?.token;
    }

    /**
     * Clear session without making API call (for 401 errors)
     */
    async clearSession() {
        if (this.isEndingSession) {
            console.warn('[Session] Ignoring clearSession while session end is in progress');
            return;
        }
        console.info('[Session] Clearing session due to invalidation');
        try {
            localStorage.removeItem(AUTHINFO_KEY);
            console.info('[Session] Session cleared from storage');
            this.triggerInvalidation();
        } catch (error) {
            console.error('[Session] Error clearing session', error);
        }
    }

    async start(authToken: string, user: any) {
        if (this.isEndingSession) {
            console.warn('[Session] Ignoring start while session end is in progress');
            return { token: authToken, user };
        }
        console.info(`[Session] Starting session`);
        try {
            localStorage.setItem(AUTHINFO_KEY, JSON.stringify({ token: authToken, user }));
            console.info('[Session] Session started successfully');
            return { token: authToken, user };
        } catch (error) {
            console.error('[Session] Failed to start session', error);
            throw error;
        }
    }

    async end(): Promise<string> {
        console.info('[Session] Ending session...');
        if (this.isEndingSession) {
            console.warn('[Session] Session end already in progress');
            return '/login';
        }

        this.isEndingSession = true;
        const authInfo = this.getAuthInfo();

        try {
            if (authInfo) {
                try {
                    const { sessionService } = await import("./session");
                    await sessionService.remove();
                } catch {
                    // Best-effort server logout; still clear local storage
                }

                localStorage.removeItem(AUTHINFO_KEY);
                console.info('[Session] Session removed from storage');
                this.triggerInvalidation();
            }
            // Return login URL or path
            return '/login';
        } finally {
            this.isEndingSession = false;
        }
    }
}

export const session = new Session();
export { AUTHINFO_KEY };
