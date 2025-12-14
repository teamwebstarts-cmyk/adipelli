import React, { useState, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { session } from '../services/utils';

/**
 * Custom hook to manage session state and check for active sessions
 * Handles app state changes and session persistence
 * Listens for session invalidation events (e.g., 401 errors)
 */
export function useSession() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null); // null = checking, true = logged in, false = not logged in
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const isCheckingRef = useRef(false);
  const checkSessionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const checkSession = React.useCallback(async () => {
    // Prevent multiple simultaneous checks
    if (isCheckingRef.current) {
      return;
    }

    try {
      isCheckingRef.current = true;
      console.log('[useSession] Checking for existing session...');
      setIsCheckingSession(true);
      
      // Add a small delay to ensure smooth transition (prevents flash)
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Use cached result if available to prevent excessive API calls
      const hasActiveSession = await session.hasActiveSession(false);
      
      if (hasActiveSession) {
        console.log('[useSession] Active session found and validated');
        setIsLoggedIn(true);
      } else {
        console.log('[useSession] No active session found or session invalid');
        setIsLoggedIn(false);
      }
    } catch (error) {
      console.error('[useSession] Error checking session:', error);
      setIsLoggedIn(false);
    } finally {
      // Add a small delay before hiding loading to prevent flash
      if (checkSessionTimeoutRef.current) {
        clearTimeout(checkSessionTimeoutRef.current);
      }
      checkSessionTimeoutRef.current = setTimeout(() => {
        setIsCheckingSession(false);
        isCheckingRef.current = false;
      }, 150);
    }
  }, []);

  useEffect(() => {
    // Check session on mount only once
    checkSession();
    
    // Listen for session invalidation events (e.g., 401 errors)
    const unsubscribe = session.onInvalidation(() => {
      console.log('[useSession] Session invalidated, updating state');
      setIsLoggedIn(false);
      setIsCheckingSession(false);
      isCheckingRef.current = false;
    });
    
    // Listen for app state changes (when app comes to foreground)
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && !isCheckingRef.current) {
        // Re-validate session when app comes to foreground (only if not already checking)
        checkSession();
      }
    });
    
    return () => {
      unsubscribe();
      subscription.remove();
      if (checkSessionTimeoutRef.current) {
        clearTimeout(checkSessionTimeoutRef.current);
      }
    };
  }, [checkSession]);

  return {
    isLoggedIn,
    isCheckingSession,
    refreshSession: checkSession,
  };
}

