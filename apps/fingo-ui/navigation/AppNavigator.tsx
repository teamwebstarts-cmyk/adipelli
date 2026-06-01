import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AuthNavigator from './AuthNavigator';
import MainTabNavigator from './MainTabNavigator';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** Set to `Main` to preview tab screens without auth flow. */
const DEV_INITIAL_ROUTE: keyof RootStackParamList = 'Auth';

export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName={DEV_INITIAL_ROUTE}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      <Stack.Screen name="Auth" component={AuthNavigator} />
      <Stack.Screen name="Main" component={MainTabNavigator} />
    </Stack.Navigator>
  );
}
