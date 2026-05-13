import { IStore } from '@adipeli/shared-types/src/store';

export type PostLoginTab = 'home' | 'store-setup';

/** Route owners/managers to store setup until a store exists and is approved. */
export function resolvePostLoginTab(store: IStore | null): PostLoginTab {
  if (!store || !store.verified) {
    return 'store-setup';
  }
  return 'home';
}
