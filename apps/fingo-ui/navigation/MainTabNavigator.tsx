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
          const hideTabBar =
            routeName === 'Search' ||
            routeName === 'SelectOnMap' ||
            routeName === 'SelectLocationMap' ||
            routeName === 'ShopDetail' ||
            routeName === 'CoffeeStreak' ||
            routeName === 'RouteNavigation' ||
            routeName === 'TopDealsDetail';
          return {
            tabBarLabel: 'Home',
            tabBarStyle: hideTabBar ? { display: 'none' } : undefined,
          };
        }}
      />
      <Tab.Screen name="DealsTab" component={DealsNavigator} options={{ tabBarLabel: 'Deals' }} />
      <Tab.Screen
        name="ScanTab"
        component={ScanNavigator}
        options={{
          tabBarLabel: 'Scan',
          tabBarStyle: { display: 'none' },
        }}
      />
      <Tab.Screen
        name="RewardsTab"
        component={RewardsNavigator}
        options={({ route }) => {
          const routeName = getFocusedRouteNameFromRoute(route) ?? 'Rewards';
          const hideTabBar =
            routeName === 'RewardsDetail' ||
            routeName === 'ScanReceipt' ||
            routeName === 'RewardsSilver' ||
            routeName === 'RewardsGold' ||
            routeName === 'SavedReceipts' ||
            routeName === 'ReceiptDetails' ||
            routeName === 'HowRewardsWork';
          return {
            tabBarLabel: 'Play',
            tabBarStyle: hideTabBar ? { display: 'none' } : undefined,
          };
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileNavigator}
        options={({ route }) => {
          const routeName = getFocusedRouteNameFromRoute(route) ?? 'Profile';
          const hideTabBar = routeName !== 'Profile';
          return {
            tabBarLabel: 'Profile',
            tabBarStyle: hideTabBar ? { display: 'none' } : undefined,
          };
        }}
      />
    </Tab.Navigator>
  );
}
