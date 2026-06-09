import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from '@/screens/Home/HomeScreen';
import SearchScreen from '@/screens/Home/Search';
import SelectFilterScreen from '@/screens/Home/SelectFilter';
import SelectLocationScreen from '@/screens/Home/SelectLocation';
import SelectLocationMapScreen from '@/screens/Home/SelectLocationMap';
import ShopDetailScreen from '@/screens/Home/ShopDetail';
import CoffeeStreakScreen from '@/screens/Home/CoffeeStreak';
import SelectOnMapScreen from '@/screens/Home/SelectOnMap';
import TopDealsDetailScreen from '@/screens/Home/TopDealsDetail';
import TopDealsGridScreen from '@/screens/Home/TopDealsGrid';
import TopDealsListScreen from '@/screens/Home/TopDealsList';
import NotificationsScreen from '@/screens/Home/Notifications';
import RatingsReviewsScreen from '@/screens/Home/RatingsReviews';
import RouteNavigationScreen from '@/screens/Home/RouteNavigation';

import type { HomeStackParamList } from './types';

const Stack = createNativeStackNavigator<HomeStackParamList>();

export default function HomeNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="SelectLocation" component={SelectLocationScreen} />
      <Stack.Screen name="SelectOnMap" component={SelectOnMapScreen} />
      <Stack.Screen name="SelectLocationMap" component={SelectLocationMapScreen} />
      <Stack.Screen name="ShopDetail" component={ShopDetailScreen} />
      <Stack.Screen name="CoffeeStreak" component={CoffeeStreakScreen} />
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen name="TopDealsList" component={TopDealsListScreen} />
      <Stack.Screen name="TopDealsGrid" component={TopDealsGridScreen} />
      <Stack.Screen name="TopDealsDetail" component={TopDealsDetailScreen} />
      <Stack.Screen name="SelectFilter" component={SelectFilterScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="RatingsReviews" component={RatingsReviewsScreen} />
      <Stack.Screen name="RouteNavigation" component={RouteNavigationScreen} />
    </Stack.Navigator>
  );
}
