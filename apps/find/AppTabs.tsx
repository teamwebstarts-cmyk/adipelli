import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import HomeScreen from "./screens/Dashboard";
import NotificationScreen from "./screens/Notifications";
import ProfileScreen from "./screens/Profile";
import BottomBar from "./components/BottomBar";

const Tab = createBottomTabNavigator();

// just this flag controls visibility
const SHOW_TAB_BAR = false;

export default function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={
        SHOW_TAB_BAR
          ? (props) => <BottomBar {...props} /> // show when true
          : () => null                           // hide when false
      }
    >
      <Tab.Screen name="home" component={HomeScreen} />
      <Tab.Screen name="alerts" component={NotificationScreen} />
      <Tab.Screen name="profile" component={ProfileScreen} />
      {/* Detail screens moved to App.tsx Stack for proper Back behavior */}
    </Tab.Navigator>
  );
}
