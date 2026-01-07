import React, { useEffect, useRef, useState } from "react";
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
import EmailVerification from "./screens/Auth/EmailVerification";
import { SessionProvider, useSession } from "./contexts/SessionContext";
import { FeedbackProvider } from "./components/FeedbackSystem";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LoadingScreen } from "./components/LoadingScreen";

const Stack = createNativeStackNavigator();

function AppContent() {
  const { isLoggedIn, isCheckingSession } = useSession();
  const navigationRef = useRef<NavigationContainerRef<any>>(null);
  const prevIsLoggedInRef = useRef<boolean | null>(null);
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  const [initialRouteDetermined, setInitialRouteDetermined] = useState(false);
  const hasInitializedRef = useRef(false);

  // Determine initial route only once when we have auth state
  useEffect(() => {
    if (!isCheckingSession && isLoggedIn !== null && !initialRouteDetermined) {
      setInitialRouteDetermined(true);
      hasInitializedRef.current = true;
    }
  }, [isCheckingSession, isLoggedIn, initialRouteDetermined]);

  // Navigate based on auth state changes (only after navigation is ready)
  useEffect(() => {
    if (!isNavigationReady || !navigationRef.current?.isReady()) return;
    if (isLoggedIn === null) return; // Don't navigate if auth state is unknown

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
        routes: [{ name: "AppTabs", params: { screen: "home" } }],
      });
    }

    prevIsLoggedInRef.current = isLoggedIn;
  }, [isLoggedIn, isNavigationReady]);

  // Show loading screen only on initial load, not when app comes back from background
  if ((isCheckingSession && !hasInitializedRef.current) || (!initialRouteDetermined && !hasInitializedRef.current) || (isLoggedIn === null && !hasInitializedRef.current)) {
    return <LoadingScreen message="Initializing app..." />;
  }

  // Determine initial route name
  const initialRouteName = isLoggedIn ? "AppTabs" : "Onboarding";

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        setIsNavigationReady(true);
      }}
    >
      <FeedbackProvider>
        <Stack.Navigator
          screenOptions={{ 
            headerShown: false,
            animation: 'none', // Disable animation to prevent flash
            animationDuration: 0, // Ensure no animation delay
          }}
          initialRouteName={initialRouteName}
        >
          {/* Always define all screens */}
          <Stack.Screen name="Onboarding" component={Onboarding} />
          <Stack.Screen name="sign-in" component={SignIn} />
          <Stack.Screen name="sign-up" component={SignUp} />
          <Stack.Screen name="email-verification" component={EmailVerification} />
          <Stack.Screen name="forget-password" component={ForgetPassword} />
          <Stack.Screen name="AppTabs" component={AppTabs} />
        </Stack.Navigator>
      </FeedbackProvider>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SessionProvider>
        <AppContent />
      </SessionProvider>
    </ErrorBoundary>
  );
}
