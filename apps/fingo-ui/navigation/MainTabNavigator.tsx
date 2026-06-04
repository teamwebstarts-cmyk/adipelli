import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';

import DealsNavigator from './DealsNavigator';
import { FyngoBottomTabBar } from '@/components/navigation';
import HomeNavigator from './HomeNavigator';
import ProfileNavigator from './ProfileNavigator';
import RewardsNavigator from './RewardsNavigator';
import ScanNavigator from './ScanNavigator';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <FyngoBottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeNavigator}
        options={({ route }) => {
          const routeName = getFocusedRouteNameFromRoute(route) ?? 'Home';
          const hideTabBar = routeName === 'SelectLocationMap';
          return {
            tabBarLabel: 'Home',
            tabBarStyle: hideTabBar ? { display: 'none' } : undefined,
          };
        }}
      />
      <Tab.Screen name="DealsTab" component={DealsNavigator} options={{ tabBarLabel: 'Deals' }} />
      <Tab.Screen name="ScanTab" component={ScanNavigator} options={{ tabBarLabel: 'Scan' }} />
      <Tab.Screen
        name="RewardsTab"
        component={RewardsNavigator}
        options={{ tabBarLabel: 'Play' }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileNavigator}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}
