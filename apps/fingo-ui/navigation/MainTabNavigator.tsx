import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import DealsNavigator from './DealsNavigator';
import FyngoTabBar from './FyngoTabBar';
import HomeNavigator from './HomeNavigator';
import ProfileNavigator from './ProfileNavigator';
import RewardsNavigator from './RewardsNavigator';
import ScanNavigator from './ScanNavigator';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <FyngoTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeNavigator} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="DealsTab" component={DealsNavigator} options={{ tabBarLabel: 'Deals' }} />
      <Tab.Screen name="ScanTab" component={ScanNavigator} options={{ tabBarLabel: 'Scan' }} />
      <Tab.Screen
        name="RewardsTab"
        component={RewardsNavigator}
        options={{ tabBarLabel: 'Rewards' }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileNavigator}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}
