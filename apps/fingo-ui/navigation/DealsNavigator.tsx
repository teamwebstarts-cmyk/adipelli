import { createNativeStackNavigator } from '@react-navigation/native-stack';

import DealsEmptyScreen from '@/screens/Deals/DealsEmpty';
import DealsLoadingScreen from '@/screens/Deals/DealsLoading';
import DealsMainScreen from '@/screens/Deals/DealsMain';
import DealsModalScreen from '@/screens/Deals/DealsModal';
import DealsPopulatedScreen from '@/screens/Deals/DealsPopulated';
import SmartBasketBestPriceScreen from '@/screens/Deals/SmartBasketBestPrice';
import SmartDealsScreen from '@/screens/Deals/SmartDeals';

import type { DealsStackParamList } from './types';

const Stack = createNativeStackNavigator<DealsStackParamList>();

export default function DealsNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="DealsMain" component={DealsMainScreen} />
      <Stack.Screen name="DealsEmpty" component={DealsEmptyScreen} />
      <Stack.Screen name="DealsLoading" component={DealsLoadingScreen} />
      <Stack.Screen name="DealsPopulated" component={DealsPopulatedScreen} />
      <Stack.Screen name="SmartDeals" component={SmartDealsScreen} />
      <Stack.Screen name="SmartBasketBestPrice" component={SmartBasketBestPriceScreen} />
      <Stack.Screen name="DealsModal" component={DealsModalScreen} options={{ presentation: 'modal' }} />
    </Stack.Navigator>
  );
}
