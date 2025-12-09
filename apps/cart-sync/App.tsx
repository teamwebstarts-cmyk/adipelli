import React, { useEffect, useRef } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import {
  NavigationContainer,
  NavigationContainerRef,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Onboarding from "./screens/Onboarding";
import AppTabs from "./AppTabs";
import SignIn from "./screens/Auth/SignIn";
import SignUp from "./screens/Auth/SignUp";
import ForgetPassword from "./screens/Auth/ForgotPassword";
import { useSession } from "./hooks/useSession";
import { FeedbackProvider } from "./components/FeedbackSystem";
const Stack = createNativeStackNavigator();

export default function App() {
  const { isLoggedIn, isCheckingSession } = useSession();
  const navigationRef = useRef<NavigationContainerRef<any>>(null);
  const prevIsLoggedInRef = useRef<boolean | null>(null);

  // Navigate based on auth state changes
  useEffect(() => {
    if (!navigationRef.current?.isReady()) return;

    // User just logged out
    if (prevIsLoggedInRef.current === true && isLoggedIn === false) {
      navigationRef.current.reset({
        index: 0,
        routes: [{ name: "sign-in" }],
      });
    }

    // User just logged in
    if (prevIsLoggedInRef.current === false && isLoggedIn === true) {
      navigationRef.current.reset({
        index: 0,
        routes: [{ name: "AppTabs" }],
      });
    }

    prevIsLoggedInRef.current = isLoggedIn;
  }, [isLoggedIn]);

  // Show loading screen while checking session
  if (isCheckingSession) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  return (
    <>
      <NavigationContainer ref={navigationRef}>
        <FeedbackProvider>
          <Stack.Navigator
            screenOptions={{ headerShown: false }}
            initialRouteName={isLoggedIn ? "AppTabs" : "Onboarding"}
          >
            {/* Always define all screens */}
            <Stack.Screen name="Onboarding" component={Onboarding} />
            <Stack.Screen name="sign-in" component={SignIn} />
            <Stack.Screen name="sign-up" component={SignUp} />
            <Stack.Screen name="forget-password" component={ForgetPassword} />
            <Stack.Screen name="AppTabs" component={AppTabs} />
          </Stack.Navigator>
        </FeedbackProvider>
      </NavigationContainer>
    </>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
});
