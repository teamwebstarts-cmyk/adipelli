import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { session } from '../services/utils';
import { registerRefreshAuth } from '../utils/authRefreshRegistry';
import { IUser, UserRole } from '@adipeli/shared-types/src/user';
import { storeService, userService } from '../services';
import { IStore } from '@adipeli/shared-types/src/store';
import { prefetchCache } from '../utils/prefetchCache';
import { useSession } from './SessionContext';

const STORE_PENDING_POLL_INTERVAL_MS = 3000;

export interface AuthInfo {
  user: IUser | null;
  store: IStore | null;
  isLoading: boolean;
  error: string | null;
  refreshAuthInfo: () => Promise<void>;
}

const AuthContext = createContext<AuthInfo | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isLoggedIn } = useSession();
  const [user, setUser] = useState<IUser | null>(null);
  const [store, setStore] = useState<IStore | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastAppStateRef = useRef<AppStateStatus>('active');

  const loadAuthInfo = useCallback(async (showLoading = true, invalidateStoreCache = false) => {
    try {
      if (showLoading) {
        setIsLoading(true);
      }
      setError(null);

      if (invalidateStoreCache) {
        storeService.invalidateCache();
      }

      const currentUser = await session.getUser();
      if (!currentUser) {
        prefetchCache.clear();
        setUser(null);
        setStore(null);
        setIsLoading(false);
        return;
      }

      let userToUse: IUser | null = currentUser;
      try {
        const fullUser = await userService.get(currentUser._id);
        userToUse = fullUser || currentUser;
        setUser(userToUse);
      } catch {
        setUser(currentUser);
      }

      const userId = String((userToUse || currentUser)._id);

      try {
        let storeData: IStore | null = null;

        if (currentUser.role === UserRole.OWNER) {
          const stores = await storeService.find({ ownerId: userId });
          if (stores && stores.length > 0) {
            storeData = stores[0];
          }
        } else if (currentUser.role === UserRole.STORE_MANAGER) {
          const allStores = await storeService.find();
          storeData = allStores.find((s: IStore) =>
            s.storeManagers && s.storeManagers.some((managerId: any) =>
              managerId.toString() === userId
            )
          ) || null;
        }

        setStore(storeData);
      } catch (storeErr: any) {
        console.warn('[AuthContext] Error fetching store:', storeErr);
        setStore(null);
      }
    } catch (err: any) {
      console.error('[AuthContext] Error loading auth info:', err);
      setError(err?.message || 'Failed to load authentication info');
      setUser(null);
      setStore(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshAuthInfo = useCallback(async () => {
    await loadAuthInfo(true, true);
  }, [loadAuthInfo]);

  // Load auth when session says we're logged in (including right after login)
  useEffect(() => {
    if (isLoggedIn === true) {
      loadAuthInfo();
    } else if (isLoggedIn === false) {
      prefetchCache.clear();
      setUser(null);
      setStore(null);
      setIsLoading(false);
    }
  }, [isLoggedIn, loadAuthInfo]);

  useEffect(() => {
    const unregister = registerRefreshAuth(() => refreshAuthInfo());
    return unregister;
  }, [refreshAuthInfo]);

  useEffect(() => {
    if (!store || store.verified) {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      return;
    }

    const poll = () => loadAuthInfo(false, false);
    pollIntervalRef.current = setInterval(poll, STORE_PENDING_POLL_INTERVAL_MS);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [store?._id, store?.verified, loadAuthInfo]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active' && lastAppStateRef.current !== 'active') {
        if (store && !store.verified) {
          loadAuthInfo(false, false);
        }
      }
      lastAppStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [store?.verified, loadAuthInfo]);

  const value: AuthInfo = {
    user,
    store,
    isLoading,
    error,
    refreshAuthInfo,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthInfo {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
