import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { session } from '../services/utils';

interface SessionContextType {
  isLoggedIn: boolean | null;
  isCheckingSession: boolean;
  refreshSession: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const isCheckingRef = useRef(false);
  const checkSessionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasInitializedRef = useRef(false);
  const lastAppStateRef = useRef<string>('active');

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
      
      // Add a small delay to ensure smooth transition (prevents flash) - only on initial load
      if (showLoading && !hasInitializedRef.current) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      // Use cached result if available to prevent excessive API calls
      const hasActiveSession = await session.hasActiveSession(false);
      
      if (hasActiveSession) {
        console.log('[SessionContext] Active session found and validated');
        setIsLoggedIn(true);
      } else {
        console.log('[SessionContext] No active session found or session invalid');
        setIsLoggedIn(false);
      }
    } catch (error) {
      console.error('[SessionContext] Error checking session:', error);
      setIsLoggedIn(false);
    } finally {
      // Add a small delay before hiding loading to prevent flash - only on initial load
      if (checkSessionTimeoutRef.current) {
        clearTimeout(checkSessionTimeoutRef.current);
      }
      checkSessionTimeoutRef.current = setTimeout(() => {
        if (showLoading && !hasInitializedRef.current) {
          setIsCheckingSession(false);
        }
        isCheckingRef.current = false;
        hasInitializedRef.current = true; // Mark as initialized after first check
      }, hasInitializedRef.current ? 0 : 150); // No delay if already initialized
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
    <SessionContext.Provider value={{ isLoggedIn, isCheckingSession, refreshSession: checkSession }}>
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

