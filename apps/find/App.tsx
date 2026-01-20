import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import Onboarding from "./screens/Onboarding";
import AppTabs from "./AppTabs";
import SignIn from "./screens/Auth/SignIn";
import SignUp from "./screens/Auth/SignUp";
import RewardsScreen from "./screens/Rewards";

const Stack = createNativeStackNavigator();

export default function App() {
  const isLoggedIn = false; // later dynamic (AsyncStorage/JWT/check API)

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName={isLoggedIn ? "AppTabs" : "Onboarding"}
      >
        <Stack.Screen name="Onboarding" component={Onboarding} />
        <Stack.Screen name="sign-in" component={SignIn} />
        <Stack.Screen name="sign-up" component={SignUp} />
        <Stack.Screen name="AppTabs" component={AppTabs} />
        <Stack.Screen name="Rewards" component={RewardsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
