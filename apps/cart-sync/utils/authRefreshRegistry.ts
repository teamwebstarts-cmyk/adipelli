/**
 * Registry for auth refresh callback - allows notification handlers to trigger
 * auth/store refresh when store is approved (without tight coupling to useAuth)
 */
let refreshAuthFn: (() => Promise<void>) | null = null;

export const registerRefreshAuth = (fn: () => Promise<void>): (() => void) => {
  refreshAuthFn = fn;
  return () => {
    refreshAuthFn = null;
  };
};

export const triggerAuthRefresh = (): void => {
  if (refreshAuthFn) {
    refreshAuthFn().catch((err) => {
      console.warn('[authRefreshRegistry] Refresh failed:', err);
    });
  }
};
