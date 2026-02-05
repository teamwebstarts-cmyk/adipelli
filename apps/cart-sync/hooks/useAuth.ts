import { useState, useEffect, useCallback } from 'react';
import { session } from '../services/utils';
import { IUser, UserRole } from '@adipeli/shared-types/src/user';
import { storeService, userService } from '../services';
import { IStore } from '@adipeli/shared-types/src/store';

export interface AuthInfo {
  user: IUser | null;
  store: IStore | null;
  isLoading: boolean;
  error: string | null;
  refreshAuthInfo: () => Promise<void>;
}

/**
 * Hook to get current authenticated user and their store
 */
export function useAuth(): AuthInfo {
  const [user, setUser] = useState<IUser | null>(null);
  const [store, setStore] = useState<IStore | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAuthInfo = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Get current user from session
      const currentUser = await session.getUser();
      if (!currentUser) {
        setUser(null);
        setStore(null);
        setIsLoading(false);
        return;
      }

      // Fetch full user from API so we have latest fields (e.g. inventoryTourViewed)
      let userToUse: IUser | null = currentUser;
      try {
        const fullUser = await userService.get(currentUser._id);
        userToUse = fullUser || currentUser;
        setUser(userToUse);
      } catch {
        setUser(currentUser);
      }

      const userId = String((userToUse || currentUser)._id);

      // Get store for this user
      try {
        let store: IStore | null = null;
        
        if (currentUser.role === UserRole.OWNER) {
          // Owner: find store by ownerId
          const stores = await storeService.find({ ownerId: userId });
          if (stores && stores.length > 0) {
            store = stores[0];
          }
        } else if (currentUser.role === UserRole.STORE_MANAGER) {
          // Store Manager: find store where user is in storeManagers array
          const allStores = await storeService.find();
          store = allStores.find((s: IStore) => 
            s.storeManagers && s.storeManagers.some((managerId: any) => 
              managerId.toString() === userId
            )
          ) || null;
        }
        
        setStore(store);
      } catch (storeErr: any) {
        console.warn('[useAuth] Error fetching store:', storeErr);
        setStore(null);
        // Don't set error for store fetch failure - user might not have a store yet
      }
    } catch (err: any) {
      console.error('[useAuth] Error loading auth info:', err);
      setError(err?.message || 'Failed to load authentication info');
      setUser(null);
      setStore(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuthInfo();
  }, [loadAuthInfo]);

  return { user, store, isLoading, error, refreshAuthInfo: loadAuthInfo };
}

/**
 * Hook to get just the current user
 */
export function useUser(): { user: IUser | null; isLoading: boolean } {
  const [user, setUser] = useState<IUser | null>(null);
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
 * Hook to get the current user's store
 */
export function useStore(): { store: IStore | null; isLoading: boolean } {
  const { user, isLoading: userLoading } = useUser();
  const [store, setStore] = useState<IStore | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadStore = async () => {
      if (userLoading) return;

      if (!user) {
        setStore(null);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const stores = await storeService.find({ ownerId: user._id });
        if (stores && stores.length > 0) {
          setStore(stores[0]);
        } else {
          setStore(null);
        }
      } catch (err) {
        console.error('[useStore] Error loading store:', err);
        setStore(null);
      } finally {
        setIsLoading(false);
      }
    };

    loadStore();
  }, [user, userLoading]);

  return { store, isLoading: userLoading || isLoading };
}

