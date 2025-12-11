import { useState, useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { session } from '../services/utils';

/**
 * Custom hook to manage session state and check for active sessions
 * Handles app state changes and session persistence
 */
export function useSession() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null); // null = checking, true = logged in, false = not logged in
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const checkSession = async () => {
    try {
      console.log('[useSession] Checking for existing session...');
      setIsCheckingSession(true);
      
      const hasActiveSession = await session.hasActiveSession();
      
      if (hasActiveSession) {
        console.log('[useSession] Active session found');
        setIsLoggedIn(true);
      } else {
        console.log('[useSession] No active session found');
        setIsLoggedIn(false);
      }
    } catch (error) {
      console.error('[useSession] Error checking session:', error);
      setIsLoggedIn(false);
    } finally {
      setIsCheckingSession(false);
    }
  };

  useEffect(() => {
    // Check session on mount
    checkSession();
    
    // Listen for app state changes (when app comes to foreground)
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        checkSession();
      }
    });
    
    return () => {
      subscription.remove();
    };
  }, []);

  return {
    isLoggedIn,
    isCheckingSession,
    refreshSession: checkSession,
  };
}

