import { createNativeStackNavigator } from '@react-navigation/native-stack';

import ScanErrorScreen from '@/screens/Scan/ScanError';
import ScanMainScreen from '@/screens/Scan/ScanMain';
import ScanSuccessScreen from '@/screens/Scan/ScanSuccess';

import type { ScanStackParamList } from './types';

const Stack = createNativeStackNavigator<ScanStackParamList>();

export default function ScanNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="ScanMain" component={ScanMainScreen} />
      <Stack.Screen name="ScanSuccess" component={ScanSuccessScreen} />
      <Stack.Screen name="ScanError" component={ScanErrorScreen} />
    </Stack.Navigator>
  );
}
