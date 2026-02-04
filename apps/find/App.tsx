import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";

import Onboarding from "./screens/Onboarding";
import AppTabs from "./AppTabs";
import ForgotScreen from "./screens/Auth/ForgotPassword";
import SignIn from "./screens/Auth/SignIn";
import SignUp from "./screens/Auth/SignUp";
import { session } from "./services/sessionManager";

// Detail Screens moved to Stack for proper history/back behavior
import ProductDetailsScreen from "./screens/Product";
import StattionProfile from "./screens/StattionProfile";
import FavoritesScreen from "./screens/Favorites";
import SearchScreen from "./screens/SearchScreen";
import ProductAvailabilityScreen from "./screens/ProductAvailability";
import LocationSelectScreen from "./screens/Location/LocationSelectScreen";
import MapLocationScreen from "./screens/Location/MapLocationScreen";
import NavigationScreen from "./screens/Location/NavigationScreen";
import RewardsScreen from "./screens/Rewards";
import ProfileScreen from "./screens/Profile";

const Stack = createNativeStackNavigator();

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState("Onboarding");
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const checkAuthAndOnboarding = async () => {
      try {
        // Check if user has seen onboarding
        const hasSeen = await AsyncStorage.getItem("hasSeenOnboarding");
        if (hasSeen === "true") {
          setInitialRoute("sign-in");
        }

        // Check if user has active session
        const hasActiveSession = await session.hasActiveSession(false);
        setIsLoggedIn(hasActiveSession);

        // If logged in, check onboarding status
        if (hasActiveSession) {
          const user = await session.getUser();
          if (user?.onboardingCompleted) {
            setInitialRoute("AppTabs");
          } else {
            setInitialRoute("AgeVerification");
          }
        }
      } catch (e) {
        console.error("Failed to load auth/onboarding status", e);
        setIsLoggedIn(false);
      } finally {
        setIsReady(true);
      }
    };
    checkAuthAndOnboarding();
  }, []);

  // Wait for auth check to complete before rendering navigation
  // Return null (no skeleton loader) while checking auth
  if (!isReady || isLoggedIn === null) {
    return null;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName={isLoggedIn ? "AppTabs" : initialRoute}
      >
        <Stack.Screen name="Onboarding" component={Onboarding} />
        <Stack.Screen name="sign-in" component={SignIn} />
        <Stack.Screen name="sign-up" component={SignUp} />
        <Stack.Screen name="forgot-password" component={ForgotScreen} />

        {/* Onboarding Flow */}
        <Stack.Screen name="AgeVerification" component={require("./screens/Onboarding/AgeVerification").default} />
        <Stack.Screen name="InterestSelection" component={require("./screens/Onboarding/InterestSelection").default} />

        {/* Main Tab Navigator */}
        <Stack.Screen name="AppTabs" component={AppTabs} />

        {/* Detail Screens (Pushed on top of Tabs) */}
        <Stack.Screen name="station-profile" component={StattionProfile} />
        <Stack.Screen name="ProductDetails" component={ProductDetailsScreen as any} />
        <Stack.Screen name="product-details" component={ProductDetailsScreen as any} />
        <Stack.Screen name="favorites" component={FavoritesScreen} />
        <Stack.Screen name="product-availability" component={ProductAvailabilityScreen} />
        <Stack.Screen name="location-select" component={LocationSelectScreen} />
        <Stack.Screen name="map-location" component={MapLocationScreen} />
        <Stack.Screen name="navigation-screen" component={NavigationScreen} />
        <Stack.Screen name="search-screen" component={SearchScreen}
          options={{ animation: 'fade_from_bottom' }}
        />

        <Stack.Screen name="Rewards" component={RewardsScreen} />
        <Stack.Screen name="rewards" component={RewardsScreen} />
        <Stack.Screen name="profile" component={ProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

