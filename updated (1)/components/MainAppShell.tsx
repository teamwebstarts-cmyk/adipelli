import React from 'react';
import { StyleSheet, View } from 'react-native';

import AppBottomNav from './AppBottomNav';
import InventoryScreen from './InventoryScreen';
import SelfCartScreen from './SelfCartScreen';
import ProfileSettingsScreen from './ProfileSettingsScreen';
import PurchaseHistoryScreen from './PurchaseHistoryScreen';
import StoreDashboardScreen from './StoreDashboardScreen';
import { useMainNav } from '../context/MainNavContext';

type Props = {
  storeName: string;
  onResetSetup: () => void;
};

/**
 * Post-setup shell: tabbed main areas + fixed Figma-bottom-nav (101:6859).
 */
export default function MainAppShell(props: Props) {
  const { tab, setTab } = useMainNav();

  return (
    <View style={styles.root}>
      <View style={styles.body}>
        {tab === 'home' && <StoreDashboardScreen onBack={() => setTab('profile')} />}
        {tab === 'inventory' && <InventoryScreen onBack={() => setTab('profile')} />}
        {tab === 'selfCart' && <SelfCartScreen onBack={() => setTab('profile')} />}
        {tab === 'purchases' && <PurchaseHistoryScreen onBack={() => setTab('profile')} />}
        {tab === 'profile' && (
          <ProfileSettingsScreen onBack={() => setTab('home')} onLogout={props.onResetSetup} />
        )}
      </View>
      <AppBottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f2f2f2',
  },
  body: {
    flex: 1,
  },
});
