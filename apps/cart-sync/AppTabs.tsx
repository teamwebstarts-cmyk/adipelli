import React, { useEffect, useRef } from "react";
import { View, StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useAuth } from "./hooks/useAuth";
import { runPrefetch } from "./utils/prefetch";
import { resolvePostLoginTab } from "./utils/storeAccessNavigation";
import { useBackgroundRefresh } from "./hooks/useBackgroundRefresh";

import HomeScreen from "./screens/Dashboard";
import InventoryScreen from "./screens/Inventory";
import CartScreen from "./screens/Cart";
import NotificationScreen from "./screens/Notifications";
import SettingsScreen from "./screens/Settings";
import PurchaseHistoryScreen from "./screens/PurchaseHistory";
import StoreSetupWizard from "./screens/StoreSetup";
import BottomBar from "./components/BottomBar";

const Tab = createBottomTabNavigator();

// Tab access for unverified stores is enforced by StoreAccessNavigationGuard in App.tsx
// (root navigation ref + getActiveTabRouteName). Do not add a useNavigation guard here:
// useNavigation() in this screen component resolves to the parent Stack, not Tab.Navigator.

export default function AppTabs() {
  const { user, store, isAuthReady } = useAuth();
  const hasPrefetchedRef = useRef(false);
  const initialTab = isAuthReady
    ? resolvePostLoginTab(store, { authReady: true })
    : "store-setup";

  // Silently refresh all queries when app returns from 5+ min in background
  useBackgroundRefresh();

  // Prefetch Cart + Inventory when store is available (non-blocking; tabs render immediately)
  useEffect(() => {
    if (!user?._id || !store?._id || !store.verified || hasPrefetchedRef.current) return;
    hasPrefetchedRef.current = true;
    runPrefetch(store._id, user._id, user.role);
  }, [user?._id, store?._id, store?.verified, user?.role]);

  useEffect(() => {
    if (!isAuthReady || !user) return;

    const state = navigation.getState();
    const currentTab = state?.routes?.[state.index ?? 0]?.name;
    if (currentTab && !canAccessTabRoute(currentTab, store, { authReady: true })) {
      const targetTab = resolvePostLoginTab(store, { authReady: true });
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: targetTab }],
        }),
      );
    }
  }, [isAuthReady, user?._id, store?._id, store?.verified, navigation, store]);

  if (!isAuthReady) {
    return <View style={styles.authGate} />;
  }

  return (
    <Tab.Navigator
      initialRouteName={initialTab}
      {...({ lazy: false } as any)}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          height: undefined,
        },
        detachInactiveScreens: false, // Keep screens mounted to prevent product image re-reload on tab switch
      }}
      tabBar={(props) => <BottomBar {...props} />}
    >
      <Tab.Screen name="home" component={HomeScreen} />
      <Tab.Screen name="inventory" component={InventoryScreen} />
      <Tab.Screen name="cart" component={CartScreen} />
      <Tab.Screen name="purchase-history" component={PurchaseHistoryScreen} />
      <Tab.Screen name="profile" component={SettingsScreen} />
      <Tab.Screen
        name="store-setup"
        component={StoreSetupWizard}
        options={{
          tabBarStyle: { display: "none" },
        }}
      />
      <Tab.Screen name="alerts" component={NotificationScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  authGate: {
    flex: 1,
    backgroundColor: "#083b30",
  },
});
