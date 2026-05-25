import { IStore } from '@adipeli/shared-types/src/store';

export type PostLoginTab = 'home' | 'store-setup';

/**
 * Prefer home (dashboard) after login. Store may still be loading in AuthContext — do not
 * treat `store === null` as "needs setup" or users flash the manage-store tab first.
 * Dashboard handles: no store (setup CTA), pending approval, and verified store.
 */
export function resolvePostLoginTab(store: IStore | null, options?: { authReady?: boolean }): PostLoginTab {
  const authReady = options?.authReady === true;
  if (authReady && !store) {
    return 'store-setup';
  }
  return 'home';
}
