import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import HomeScreen from "./screens/Dashboard";
import NotificationScreen from "./screens/Notifications";
import ProfileScreen from "./screens/Profile";
import RewardsScreen from "./screens/Rewards";
import BottomBar from "./components/BottomBar";

const Tab = createBottomTabNavigator();

export default function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BottomBar {...props} />}
    >
      <Tab.Screen name="home" component={HomeScreen} />
      <Tab.Screen name="rewards" component={RewardsScreen} />
      <Tab.Screen name="alerts" component={NotificationScreen} />
      {/* Detail screens moved to App.tsx Stack for proper Back behavior */}
    </Tab.Navigator>
  );
}
