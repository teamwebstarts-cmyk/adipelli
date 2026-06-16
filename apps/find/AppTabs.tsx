import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { FyngoBottomTabBar } from "./components/navigation";
import HomeScreen from "./screens/Dashboard";
import ProfileScreen from "./screens/Profile";
import PlayEmptyScreen from "./screens/PlayEmptyScreen";
import DealsHubScreen from "./screens/DealsHub";
import ScanTabPlaceholder from "./screens/ScanTabPlaceholder";

const Tab = createBottomTabNavigator();

export default function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <FyngoBottomTabBar {...props} />}
    >
      <Tab.Screen name="home" component={HomeScreen} />
      <Tab.Screen name="deals" component={DealsHubScreen} />
      <Tab.Screen name="scan" component={ScanTabPlaceholder} />
      <Tab.Screen name="play" component={PlayEmptyScreen} />
      <Tab.Screen name="profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
