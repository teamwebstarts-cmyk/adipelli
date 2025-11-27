import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import HomeScreen from "./screens/Dashboard";
import NotificationScreen from "./screens/Notifications";
import ProfileScreen from "./screens/Profile";
import StattionProfile from "./screens/StattionProfile";
import BottomBar from "./components/BottomBar";

const Tab = createBottomTabNavigator();

export default function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BottomBar {...props} />}
    >
      <Tab.Screen name="home" component={HomeScreen} />
      <Tab.Screen name="alerts" component={NotificationScreen} />
      <Tab.Screen name="profile" component={ProfileScreen} />
      <Tab.Screen name="station-profile" component={StattionProfile} />
    </Tab.Navigator>
  );
}
