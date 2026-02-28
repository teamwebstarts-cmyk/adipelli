import { useAuthContext } from '../contexts/AuthContext';
import { session } from '../services/utils';
import { storeService } from '../services';
import { useState, useEffect } from 'react';

export type { AuthInfo } from '../contexts/AuthContext';

/**
 * Hook to get current authenticated user and their store.
 * Uses AuthContext so auth is loaded once and shared across all screens.
 */
export function useAuth() {
  return useAuthContext();
}

/**
 * Hook to get just the current user (lightweight; uses session only, no store fetch).
 */
export function useUser(): { user: any; isLoading: boolean } {
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const currentUser = await session.getUser();
        setUser(currentUser);
      } catch (err) {
        console.error('[useUser] Error loading user:', err);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    loadUser();
  }, []);

  return { user, isLoading };
}

/**
 * Hook to get the current user's store (uses useAuth under the hood for consistency).
 */
export function useStore(): { store: any; isLoading: boolean } {
  const { store, isLoading } = useAuthContext();
  return { store, isLoading };
}
