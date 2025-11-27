import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import Onboarding from "./screens/Onboarding";
import Auth from "./screens/Auth";

import AppTabs from "./AppTabs";

const Stack = createNativeStackNavigator();

export default function App() {
  const isLoggedIn = false; // later dynamic (AsyncStorage/JWT/check API)

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isLoggedIn ? (
          // User logged in → show dashboard
          <Stack.Screen name="AppTabs" component={AppTabs} />
        ) : (
          // Not logged in → show auth flow
          <>
            <Stack.Screen name="Onboarding" component={Onboarding} />
            <Stack.Screen name="Auth" component={Auth} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
