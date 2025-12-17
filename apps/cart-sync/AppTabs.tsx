import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useAuth } from "./hooks/useAuth";
import { UserRole } from "@adipeli/shared-types/src/user";

import HomeScreen from "./screens/Dashboard";
import InventoryScreen from "./screens/Inventory";
import CartScreen from "./screens/Cart";
import NotificationScreen from "./screens/Notifications";
import SettingsScreen from "./screens/Settings";
import PurchaseHistoryScreen from "./screens/PurchaseHistory";

import BottomBar from "./components/BottomBar";
import StoreSetupWizard from "./screens/StoreSetup";

const Tab = createBottomTabNavigator();

export default function AppTabs() {
  const { user } = useAuth();
  const isStoreManager = user?.role === UserRole.STORE_MANAGER;

  return (
    <Tab.Navigator
      screenOptions={{ 
        headerShown: false,
        tabBarStyle: { bottom: 140 },
        animation: 'none', // Disable animation to prevent flash
      }}
      tabBar={(props) => <BottomBar {...props} />}
    >
      {!isStoreManager && <Tab.Screen name="home" component={HomeScreen} />}
      <Tab.Screen name="inventory" component={InventoryScreen} />
      <Tab.Screen name="cart" component={CartScreen} />
      {!isStoreManager && <Tab.Screen name="purchase-history" component={PurchaseHistoryScreen} />}
      <Tab.Screen name="profile" component={SettingsScreen} />
      {!isStoreManager && <Tab.Screen name="store-setup" component={StoreSetupWizard} />}
      {!isStoreManager && <Tab.Screen name="alerts" component={NotificationScreen} />}
    </Tab.Navigator>
  );
}
