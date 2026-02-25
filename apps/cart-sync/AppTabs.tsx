import React, { useEffect, useRef } from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useAuth } from "./hooks/useAuth";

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
  const { user, isLoading } = useAuth();
  const navigation = useNavigation();
  const route = useRoute();
  const hasNavigatedRef = useRef(false);

  // Get the screen param from parent navigator
  const screenParam = (route.params as any)?.screen;

  // Navigate to the correct screen based on params or user role
  // Store managers have same tab access as owner; both start at home (dashboard)
  useEffect(() => {
    // Wait for user data to be loaded before navigating
    if (!isLoading && user && user._id && !hasNavigatedRef.current) {
      const targetScreen = screenParam || "home";
      
      // Small delay to ensure navigator is ready
      const timer = setTimeout(() => {
        try {
          if (targetScreen && (navigation as any).navigate) {
            (navigation as any).navigate(targetScreen);
            hasNavigatedRef.current = true;
          }
        } catch (err: any) {
          console.log('[AppTabs] Navigation to', targetScreen, 'failed:', err?.message);
          hasNavigatedRef.current = true; // Mark as done to prevent retries
        }
      }, 200);
      
      return () => clearTimeout(timer);
    }
  }, [isLoading, user, navigation, screenParam]);

  // Store managers have same tab access as owner; only "Manage Store" (store-setup) is restricted
  const initialRoute = "home";

  return (
    <Tab.Navigator
      initialRouteName={initialRoute}
      screenOptions={{ 
        headerShown: false,
        tabBarStyle: { bottom: 140 },
        animation: 'none', // Disable animation to prevent flash
      }}
      tabBar={(props) => <BottomBar {...props} />}
    >
      <Tab.Screen name="home" component={HomeScreen} />
      <Tab.Screen name="inventory" component={InventoryScreen} />
      <Tab.Screen name="cart" component={CartScreen} />
      <Tab.Screen name="purchase-history" component={PurchaseHistoryScreen} />
      <Tab.Screen name="profile" component={SettingsScreen} />
      <Tab.Screen name="store-setup" component={StoreSetupWizard} />
      <Tab.Screen name="alerts" component={NotificationScreen} />
    </Tab.Navigator>
  );
}
