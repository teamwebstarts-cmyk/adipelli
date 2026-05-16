import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useAuth } from "./hooks/useAuth";
import { runPrefetch } from "./utils/prefetch";
import { resolvePostLoginTab } from "./utils/postLoginNavigation";

import HomeScreen from "./screens/Dashboard";
import InventoryScreen from "./screens/Inventory";
import CartScreen from "./screens/Cart";
import NotificationScreen from "./screens/Notifications";
import SettingsScreen from "./screens/Settings";
import PurchaseHistoryScreen from "./screens/PurchaseHistory";
import StoreSetupWizard from "./screens/StoreSetup";
import BottomBar from "./components/BottomBar";

const Tab = createBottomTabNavigator();

export default function AppTabs() {
  const { user, isLoading, store } = useAuth();
  const hasPrefetchedRef = useRef(false);

  // Prefetch Cart + Inventory as soon as auth is ready (data ready before user navigates)
  useEffect(() => {
    if (isLoading || !user?._id || !store?._id || hasPrefetchedRef.current) return;
    hasPrefetchedRef.current = true;
    runPrefetch(store._id, user._id, user.role);
  }, [isLoading, user?._id, store?._id]);

  if (isLoading) {
    return <View style={{ flex: 1, backgroundColor: "#ffffff" }} />;
  }

  const initialRoute = resolvePostLoginTab(store);

  return (
    <Tab.Navigator
      initialRouteName={initialRoute}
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
