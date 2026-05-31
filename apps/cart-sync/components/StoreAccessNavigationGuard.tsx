import React, { useCallback, useEffect, useRef } from 'react';
import type { NavigationContainerRef } from '@react-navigation/native';
import { CommonActions } from '@react-navigation/native';

import { useAuth } from '../hooks/useAuth';
import { shouldEnforceStoreAccess } from '../utils/storeAccessNavigation';

type Props = {
  navigationRef: React.RefObject<NavigationContainerRef<any> | null>;
  onRegisterEnforce?: (enforce: (() => void) | null) => void;
};

/**
 * Keeps unverified owners on manage-store until admin approval.
 * Blocks tab and stack routes outside store-setup.
 */
export function StoreAccessNavigationGuard({ navigationRef, onRegisterEnforce }: Props) {
  const { user, store, isAuthReady } = useAuth();
  const isEnforcingRef = useRef(false);

  const enforceStoreAccess = useCallback(() => {
    const nav = navigationRef.current;
    if (!nav?.isReady() || !isAuthReady || !user || isEnforcingRef.current) return;

    const rootState = nav.getRootState();
    const decision = shouldEnforceStoreAccess(rootState, store, { authReady: true });
    if (!decision) return;

    isEnforcingRef.current = true;
    try {
      nav.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [
            {
              name: 'AppTabs',
              params: { screen: decision.redirectToTab },
            },
          ],
        }),
      );
    } finally {
      requestAnimationFrame(() => {
        isEnforcingRef.current = false;
      });
    }
  }, [navigationRef, isAuthReady, user, store?._id, store?.verified]);

  useEffect(() => {
    enforceStoreAccess();
  }, [enforceStoreAccess]);

  useEffect(() => {
    onRegisterEnforce?.(enforceStoreAccess);
    return () => onRegisterEnforce?.(null);
  }, [enforceStoreAccess, onRegisterEnforce]);

  return null;
}
