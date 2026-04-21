import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { session } from '../services/utils';
import { getPushNotificationsEnabled, pushNotificationService } from '../services/pushNotification';

interface SessionContextType {
  isLoggedIn: boolean | null;
  isCheckingSession: boolean;
  refreshSession: () => Promise<void>;
  /** Call right after login/session.start() to set logged-in state without an extra server round-trip */
  setLoggedInFromLogin: () => void;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const isCheckingRef = useRef(false);
  const checkSessionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasInitializedRef = useRef(false);
  const lastAppStateRef = useRef<string>('active');

  const setLoggedInFromLogin = useCallback(() => {
    isCheckingRef.current = false;
    hasInitializedRef.current = true;
    setIsCheckingSession(false);
    setIsLoggedIn(true);
  }, []);

  const checkSession = useCallback(async (showLoading: boolean = true) => {
    // Prevent multiple simultaneous checks
    if (isCheckingRef.current) {
      return;
    }

    try {
      isCheckingRef.current = true;
      console.log('[SessionContext] Checking for existing session...');

      // Only show loading state on initial check, not when app comes back from background
      if (showLoading && !hasInitializedRef.current) {
        setIsCheckingSession(true);
      }

      // Trust local storage first (like find app / Swiggy-Zomato): if we have token+user, show app immediately
      const token = await session.getToken();
      const user = await session.getUser();
      const hasStoredSession = !!(token && user);

      if (hasStoredSession) {
        console.log('[SessionContext] Stored session found, restoring login state');
        setIsLoggedIn(true);
        if (showLoading && !hasInitializedRef.current) {
          setIsCheckingSession(false);
        }
        hasInitializedRef.current = true;
        isCheckingRef.current = false;

        // Validate with server in background; only clear if server says session is invalid (401/403)
        session.hasActiveSession(true).then((valid) => {
          if (!valid) {
            console.log('[SessionContext] Server rejected stored session, logging out');
            setIsLoggedIn(false);
          } else {
            // Defer push token registration to avoid 401 at startup
            session.getUser().then((u) => {
              if (u?._id) {
                const userId = u._id;
                let retried = false;
                const registerPush = async () => {
                  try {
                    const t = await session.getToken();
                    if (!t) return;
                    const notificationsEnabled = await getPushNotificationsEnabled();
                    if (!notificationsEnabled) return;
                    await pushNotificationService.registerPushToken(userId);
                  } catch (pushError: any) {
                    if (pushError?.response?.status === 401 && !retried) {
                      retried = true;
                      setTimeout(registerPush, 2000);
                    }
                  }
                };
                setTimeout(registerPush, 800);
              }
            });
          }
        }).catch(() => {
          // On network error keep user logged in (token still in storage)
        });
        return;
      }

      // No stored session: validate with server (e.g. for cache-only path) then set state
      const hasActiveSession = await session.hasActiveSession(false);

      if (hasActiveSession) {
        console.log('[SessionContext] Active session found and validated');
        setIsLoggedIn(true);
        const userForPush = await session.getUser();
        if (userForPush?._id) {
          const userId = userForPush._id;
          let retried = false;
          const registerPush = async () => {
            try {
              const t = await session.getToken();
              if (!t) return;
              const notificationsEnabled = await getPushNotificationsEnabled();
              if (!notificationsEnabled) return;
              await pushNotificationService.registerPushToken(userId);
            } catch (pushError: any) {
              if (pushError?.response?.status === 401 && !retried) {
                retried = true;
                setTimeout(registerPush, 2000);
              }
            }
          };
          setTimeout(registerPush, 800);
        }
      } else {
        console.log('[SessionContext] No active session found or session invalid');
        setIsLoggedIn(false);
        try {
          const u = await session.getUser();
          if (u?._id) {
            await pushNotificationService.unregisterPushToken(u._id);
          }
        } catch (pushError) {
          console.error('[SessionContext] Error unregistering push token:', pushError);
        }
      }
    } catch (error) {
      console.error('[SessionContext] Error checking session:', error);
      setIsLoggedIn(false);
    } finally {
      if (checkSessionTimeoutRef.current) {
        clearTimeout(checkSessionTimeoutRef.current);
      }
      checkSessionTimeoutRef.current = setTimeout(() => {
        if (showLoading && !hasInitializedRef.current) {
          setIsCheckingSession(false);
        }
        isCheckingRef.current = false;
        hasInitializedRef.current = true;
      }, 0);
    }
  }, []);

  useEffect(() => {
    // Check session on mount only once
    checkSession();
    
    // Listen for session invalidation events (e.g., 401 errors)
    const unsubscribe = session.onInvalidation(() => {
      console.log('[SessionContext] Session invalidated, updating state');
      setIsLoggedIn(false);
      setIsCheckingSession(false);
      isCheckingRef.current = false;
    });
    
    // Listen for app state changes (when app comes to foreground)
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      // Only check session if app is coming from background to foreground
      // and we've already initialized (to prevent re-initialization)
      if (
        nextAppState === 'active' && 
        lastAppStateRef.current !== 'active' &&
        hasInitializedRef.current &&
        !isCheckingRef.current
      ) {
        // Quick session check without showing loading state
        // Only validate if session might have changed (e.g., token expired)
        session.hasActiveSession(false).then(hasActive => {
          if (hasActive !== isLoggedIn) {
            // Session state changed, do full check without showing loading
            checkSession(false);
          }
        }).catch(() => {
          // Ignore errors during background check
        });
      }
      lastAppStateRef.current = nextAppState;
    });
    
    return () => {
      unsubscribe();
      subscription.remove();
      if (checkSessionTimeoutRef.current) {
        clearTimeout(checkSessionTimeoutRef.current);
      }
    };
  }, [checkSession]);

  return (
    <SessionContext.Provider value={{ isLoggedIn, isCheckingSession, refreshSession: checkSession, setLoggedInFromLogin }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}

