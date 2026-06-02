import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { session } from '../services/utils';
import { registerRefreshAuth } from '../utils/authRefreshRegistry';
import { IUser, UserRole } from '@adipeli/shared-types/src/user';
import { storeService, userService } from '../services';
import { IStore } from '@adipeli/shared-types/src/store';
import { prefetchCache } from '../utils/prefetchCache';
import { useSession } from './SessionContext';
import { queryClient } from '../lib/queryClient';

const STORE_PENDING_POLL_INTERVAL_MS = 3000;

export interface AuthInfo {
  user: IUser | null;
  store: IStore | null;
  isLoading: boolean;
  /** True after the first post-login / session-restore auth+store fetch completes. */
  isAuthReady: boolean;
  error: string | null;
  /** Refresh user and store. Use silent: true to avoid showing loading (e.g. after profile email change). */
  refreshAuthInfo: (options?: { silent?: boolean }) => Promise<void>;
}

const AuthContext = createContext<AuthInfo | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isLoggedIn } = useSession();
  const [user, setUser] = useState<IUser | null>(null);
  const [store, setStore] = useState<IStore | null>(null);
  /** False by default — never block AppTabs; refreshAuthInfo can opt into loading UI. */
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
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

      const userId = String(currentUser._id);
      // Fetch user and store in parallel to reduce login wait time
      const [userResult, storeResult] = await Promise.allSettled([
        userService.get(currentUser._id),
        currentUser.role === UserRole.OWNER
          ? storeService.find({ ownerId: userId }).then((stores) => (stores && stores.length > 0 ? stores[0] : null))
          : currentUser.role === UserRole.STORE_MANAGER
            ? storeService.find().then((allStores) =>
                allStores?.find((s: IStore) =>
                  s.storeManagers?.some((managerId: any) => String(managerId) === userId)
                ) ?? null
              )
            : Promise.resolve(null),
      ]);

      const userToUse =
        userResult.status === 'fulfilled' && userResult.value ? userResult.value : currentUser;
      setUser(userToUse);

      if (storeResult.status === 'fulfilled') {
        setStore(storeResult.value ?? null);
      } else {
        if (storeResult.reason) {
          console.warn('[AuthContext] Error fetching store:', storeResult.reason);
        }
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

  const refreshAuthInfo = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    await loadAuthInfo(!silent, true);
  }, [loadAuthInfo]);

  // Load auth when session says we're logged in — hydrate user from storage first for instant UI
  useEffect(() => {
    if (isLoggedIn === true) {
      let cancelled = false;
      setIsAuthReady(false);
      (async () => {
        try {
          const cachedUser = await session.getUser();
          if (cancelled) return;
          if (cachedUser) {
            setUser(cachedUser);
          }
          await loadAuthInfo(false, false);
        } catch (err) {
          console.warn('[AuthContext] Background auth load failed:', err);
        } finally {
          if (!cancelled) setIsAuthReady(true);
        }
      })();
      return () => {
        cancelled = true;
      };
    }
    if (isLoggedIn === false) {
      prefetchCache.clear();
      queryClient.clear(); // Clear all query caches on logout to avoid leaking data to subsequent sessions
      setUser(null);
      setStore(null);
      setIsLoading(false);
      setIsAuthReady(false);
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

  const value = useMemo<AuthInfo>(
    () => ({
      user,
      store,
      isLoading,
      isAuthReady,
      error,
      refreshAuthInfo,
    }),
    [user, store, isLoading, isAuthReady, error, refreshAuthInfo]
  );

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
