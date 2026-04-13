import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import HomeScreen from "./screens/Dashboard";
import ProfileScreen from "./screens/Profile";
import RewardsScreen from "./screens/Rewards";
import WalletScreen from "./screens/Wallet";
import DealsHubScreen from "./screens/DealsHub";
import BottomBar from "./components/BottomBar";

const Tab = createBottomTabNavigator();

export default function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BottomBar {...props} />}
    >
      <Tab.Screen name="home" component={HomeScreen} />
      <Tab.Screen name="deals" component={DealsHubScreen} />
      <Tab.Screen name="rewards" component={RewardsScreen} />
      <Tab.Screen name="wallet" component={WalletScreen} />
      <Tab.Screen name="profile" component={ProfileScreen} />
      {/* alerts screen moved to App.tsx Stack, accessible from header notification button */}
    </Tab.Navigator>
  );
}
