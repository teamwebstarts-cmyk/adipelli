import React, { useEffect, useRef } from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useAuth } from "./hooks/useAuth";
import { runPrefetch } from "./utils/prefetch";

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
  const navigation = useNavigation();
  const route = useRoute();
  const hasNavigatedRef = useRef(false);
  const hasPrefetchedRef = useRef(false);

  // Prefetch Cart + Inventory as soon as auth is ready (data ready before user navigates)
  useEffect(() => {
    if (isLoading || !user?._id || !store?._id || hasPrefetchedRef.current) return;
    hasPrefetchedRef.current = true;
    runPrefetch(store._id, user._id, user.role);
  }, [isLoading, user?._id, store?._id]);

  // Get the screen param from parent navigator (currently unused to avoid nested navigation loops)
  // const screenParam = (route.params as any)?.screen;

  // NOTE: Deep-link based tab switching is temporarily disabled here because
  // navigating to "AppTabs" from inside AppTabs caused a maximum update depth loop
  // in some navigation setups. If we re-enable this, we should navigate directly
  // to the inner tab route (e.g. navigation.navigate(screenParam)) or call it
  // from a parent navigator instead of this component.
  useEffect(() => {
    hasNavigatedRef.current = true;
  }, []);

  // Store managers have same tab access as owner; only "Manage Store" (store-setup) is restricted
  const initialRoute = "home";

  return (
    <Tab.Navigator
      initialRouteName={initialRoute}
      {...({ lazy: false } as any)}
      screenOptions={{
        headerShown: false,
        tabBarStyle: { bottom: 140 },
        detachInactiveScreens: false, // Keep screens mounted to prevent product image re-reload on tab switch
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
