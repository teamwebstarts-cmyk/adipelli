import React, { useEffect, useRef } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { NavigationContainer, NavigationContainerRef, CommonActions } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import Onboarding from "./screens/Onboarding";
import AppTabs from "./AppTabs";
import SignIn from "./screens/Auth/SignIn";
import SignUp from "./screens/Auth/SignUp";
import ForgetPassword from "./screens/Auth/ForgotPassword";
import { useSession } from "./hooks/useSession";

const Stack = createNativeStackNavigator();

export default function App() {
  const { isLoggedIn, isCheckingSession } = useSession();
  const navigationRef = useRef<NavigationContainerRef<any>>(null);
  const prevIsLoggedInRef = useRef<boolean | null>(null);

  // Navigate to sign-in when session is removed (logout)
  useEffect(() => {
    // Only navigate if user was logged in and now logged out
    if (prevIsLoggedInRef.current === true && isLoggedIn === false) {
      if (navigationRef.current?.isReady()) {
        navigationRef.current.navigate('sign-in');
      }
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
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator 
        screenOptions={{ headerShown: false }}
        initialRouteName={isLoggedIn ? "AppTabs" : "Onboarding"}
      >
        {isLoggedIn ? (
          // User logged in → show dashboard directly
          <Stack.Screen name="AppTabs" component={AppTabs} />
        ) : (
          // Not logged in → show auth flow
          <>
            <Stack.Screen name="Onboarding" component={Onboarding} />
            <Stack.Screen name="sign-in" component={SignIn} />
            <Stack.Screen name="sign-up" component={SignUp} />
            <Stack.Screen name="forget-password" component={ForgetPassword} />
            <Stack.Screen name="AppTabs" component={AppTabs} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});
