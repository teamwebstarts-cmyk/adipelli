import type { StoreNotSetupScreenProps } from './StoreNotSetupScreen';

type PresetInput = {
  onPressSetUpStore?: () => void;
  /** When true, show login copy and hide the setup CTA. */
  needsAuth?: boolean;
};

export function storeNotSetupPresetDashboard({ onPressSetUpStore }: PresetInput): StoreNotSetupScreenProps {
  return {
    headerTitle: 'Dashboard',
    headerSubtitle: 'Store setup required',
    emptyTitle: 'Store Not Found',
    emptySubtitle:
      'Set up your store to start using the dashboard, manage inventory, and grow your business.',
    showCta: true,
    onPressSetUpStore,
  };
}

export function storeNotSetupPresetInventory({
  onPressSetUpStore,
  needsAuth,
}: PresetInput): StoreNotSetupScreenProps {
  if (needsAuth) {
    return {
      headerTitle: 'Inventory',
      headerSubtitle: 'Authentication required',
      emptyTitle: 'Please Log In',
      emptySubtitle: 'You need to be logged in to manage your inventory and track your products.',
      showCta: false,
    };
  }
  return {
    headerTitle: 'Inventory',
    headerSubtitle: 'Store setup required',
    emptyTitle: 'Store Not Found',
    emptySubtitle:
      'Set up your store to start managing inventory, tracking products, and growing your business.',
    showCta: true,
    onPressSetUpStore,
  };
}

export function storeNotSetupPresetSelfCart({
  onPressSetUpStore,
  needsAuth,
}: PresetInput): StoreNotSetupScreenProps {
  if (needsAuth) {
    return {
      headerTitle: 'Self Cart',
      headerSubtitle: 'Authentication required',
      emptyTitle: 'Please Log In',
      emptySubtitle:
        'You need to be logged in to use the cart feature and manage your products.',
      showCta: false,
    };
  }
  return {
    headerTitle: 'Self Cart',
    headerSubtitle: 'Store setup required',
    emptyTitle: 'Store Not Found',
    emptySubtitle:
      'Set up your store to start using the cart feature, manage inventory, and grow your business.',
    showCta: true,
    onPressSetUpStore,
  };
}

export function storeNotSetupPresetPurchaseHistory({
  onPressSetUpStore,
}: PresetInput): StoreNotSetupScreenProps {
  return {
    headerTitle: 'Purchase History',
    headerSubtitle: 'Store setup required',
    emptyTitle: 'Store Not Found',
    emptySubtitle:
      'Set up your store to start viewing purchase history, tracking orders, and managing your business.',
    showCta: true,
    onPressSetUpStore,
  };
}
