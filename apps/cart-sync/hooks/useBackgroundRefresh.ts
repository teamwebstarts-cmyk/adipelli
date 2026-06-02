import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

/**
 * If the app was backgrounded for 5+ minutes, silently invalidate all queries
 * when it comes back to the foreground. React Query will refetch stale queries
 * in the background — no spinners are shown to the user.
 */
const BACKGROUND_REFRESH_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes

export function useBackgroundRefresh() {
  const queryClient = useQueryClient();
  const backgroundedAtRef = useRef<number | null>(null);

  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        backgroundedAtRef.current = Date.now();
      } else if (nextState === 'active') {
        const backgroundedAt = backgroundedAtRef.current;
        if (
          backgroundedAt !== null &&
          Date.now() - backgroundedAt >= BACKGROUND_REFRESH_THRESHOLD_MS
        ) {
          // Invalidate all queries — React Query will silently refetch in background
          queryClient.invalidateQueries();
        }
        backgroundedAtRef.current = null;
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, [queryClient]);
}
