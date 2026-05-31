import type { NavigationState, PartialState } from '@react-navigation/native';
import { IStore } from '@adipeli/shared-types/src/store';

export type PostLoginTab = 'home' | 'store-setup';

export type StoreAccessPhase = 'loading' | 'needs-setup' | 'pending-review' | 'verified';

/** Tab route for store setup + manage-store flows. */
export const MANAGE_STORE_TAB = 'store-setup' as const;

/** Stack routes blocked until the store is admin-verified. */
export const BLOCKED_STACK_ROUTES_UNVERIFIED = [
  'CoffeeStreakProgram',
  'CoffeeStreakHistory',
  'StreakRewardScanner',
  'StoreAdCreator',
  'HelpCenter',
  'ContactSupport',
  'TermsService',
  'PrivacyPolicy',
  'SupportChat',
] as const;

const BLOCKED_TAB_ROUTES_UNVERIFIED = new Set([
  'home',
  'inventory',
  'cart',
  'purchase-history',
  'profile',
  'alerts',
]);

export function getStoreAccessPhase(
  store: IStore | null,
  options?: { authReady?: boolean },
): StoreAccessPhase {
  if (!options?.authReady) return 'loading';
  if (!store) return 'needs-setup';
  if (!store.verified) return 'pending-review';
  return 'verified';
}

/**
 * Post-login / cold-start tab target:
 * - no store → store-setup step 1 (wizard)
 * - store pending review → manage-store screen (same tab)
 * - verified → dashboard (home)
 */
export function resolvePostLoginTab(
  store: IStore | null,
  options?: { authReady?: boolean },
): PostLoginTab {
  const phase = getStoreAccessPhase(store, options);
  return phase === 'verified' ? 'home' : MANAGE_STORE_TAB;
}

export function canAccessTabRoute(
  routeName: string,
  store: IStore | null,
  options?: { authReady?: boolean },
): boolean {
  if (!options?.authReady) return true;
  if (getStoreAccessPhase(store, options) === 'verified') return true;
  if (routeName === MANAGE_STORE_TAB) return true;
  return !BLOCKED_TAB_ROUTES_UNVERIFIED.has(routeName);
}

export function canAccessStackRoute(
  routeName: string,
  store: IStore | null,
  options?: { authReady?: boolean },
): boolean {
  if (!options?.authReady) return true;
  if (getStoreAccessPhase(store, options) === 'verified') return true;
  return !BLOCKED_STACK_ROUTES_UNVERIFIED.includes(routeName as (typeof BLOCKED_STACK_ROUTES_UNVERIFIED)[number]);
}

export function getActiveRouteName(
  state: NavigationState | PartialState<NavigationState> | undefined,
): string | undefined {
  if (!state?.routes?.length) return undefined;
  const index = state.index ?? 0;
  const route = state.routes[index];
  if (!route) return undefined;
  if (route.state) return getActiveRouteName(route.state);
  return route.name;
}

export function getActiveTabRouteName(
  rootState: NavigationState | PartialState<NavigationState> | undefined,
): string | undefined {
  if (!rootState?.routes?.length) return undefined;
  const appTabs = rootState.routes.find((r) => r.name === 'AppTabs');
  if (!appTabs?.state?.routes?.length) return undefined;
  const tabIndex = appTabs.state.index ?? 0;
  return appTabs.state.routes[tabIndex]?.name;
}

export function shouldEnforceStoreAccess(
  rootState: NavigationState | PartialState<NavigationState> | undefined,
  store: IStore | null,
  options?: { authReady?: boolean },
): { redirectToTab: PostLoginTab } | null {
  if (!options?.authReady) return null;
  if (getStoreAccessPhase(store, options) === 'verified') return null;

  const redirectToTab = resolvePostLoginTab(store, options);
  const rootRoute = getActiveRouteName(rootState);

  if (rootRoute && rootRoute !== 'AppTabs') {
    if (!canAccessStackRoute(rootRoute, store, options)) {
      return { redirectToTab };
    }
    return null;
  }

  const tabRoute = getActiveTabRouteName(rootState);
  if (tabRoute && !canAccessTabRoute(tabRoute, store, options)) {
    return { redirectToTab };
  }

  return null;
}
