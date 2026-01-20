import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import Onboarding from "./screens/Onboarding";
import AppTabs from "./AppTabs";
import ForgotScreen from "./screens/Auth/ForgotPassword";
import SignIn from "./screens/Auth/SignIn";
import SignUp from "./screens/Auth/SignUp";

// Detail Screens moved to Stack for proper history/back behavior
import ProductDetailsScreen from "./screens/Product";
import StattionProfile from "./screens/StattionProfile";
import FavoritesScreen from "./screens/Favorites";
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
        <Stack.Screen name="forgot-password" component={ForgotScreen} />

        {/* Main Tab Navigator */}
        <Stack.Screen name="AppTabs" component={AppTabs} />

        {/* Detail Screens (Pushed on top of Tabs) */}
        <Stack.Screen name="station-profile" component={StattionProfile} />
        <Stack.Screen name="product-details" component={ProductDetailsScreen} />
        <Stack.Screen name="favorites" component={FavoritesScreen} />

        <Stack.Screen name="Rewards" component={RewardsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
