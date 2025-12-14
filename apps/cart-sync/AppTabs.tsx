import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import HomeScreen from "./screens/Dashboard";
import InventoryScreen from "./screens/Inventory";
import CartScreen from "./screens/Cart";
import NotificationScreen from "./screens/Notifications";
import SettingsScreen from "./screens/Settings";
import PurchaseHistoryScreen from "./screens/PurchaseHistory";

import BottomBar from "./components/BottomBar";
import StoreSetupWizard from "./screens/StoreSetup";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
const Tab = createBottomTabNavigator();

export default function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false,tabBarStyle: { bottom: 140 } }}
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
