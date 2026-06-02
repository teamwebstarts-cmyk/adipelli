import React, { useEffect, useRef, useState } from "react";
import { Dimensions, LogBox, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import SplashScreen from "./components/SplashScreen";
import { useFonts } from "expo-font";
import { Inter_400Regular } from "@expo-google-fonts/inter";
import {
  Parkinsans_400Regular,
  Parkinsans_500Medium,
  Parkinsans_600SemiBold,
  Parkinsans_700Bold,
} from "@expo-google-fonts/parkinsans";
import { Waterfall_400Regular } from "@expo-google-fonts/waterfall";
import { ONBOARDING_COMPLETE_KEY } from "./constants/storageKeys";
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
import VerifyOtp from "./screens/Auth/VerifyOtp";
import CreateNewPassword from "./screens/Auth/CreateNewPassword";
import PasswordChangedSuccess from "./screens/Auth/PasswordChangedSuccess";
import CoffeeStreakProgramScreen from "./screens/CoffeeStreakProgram";
import CoffeeStreakHistoryScreen from "./screens/CoffeeStreakHistory";
import StreakRewardScannerScreen from "./screens/StreakRewardScanner";
import StoreAdCreatorScreen from "./screens/StoreAdCreator";
import HelpCenterScreen from "./screens/HelpCenter";
import ContactSupportScreen from "./screens/ContactSupport";
import TermsServiceScreen from "./screens/TermsService";
import PrivacyPolicyScreen from "./screens/PrivacyPolicy";
import SupportChatScreen from "./screens/SupportChat";
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient } from './lib/queryClient';
import { asyncStoragePersister } from './lib/persister';
import { SessionProvider, useSession } from "./contexts/SessionContext";
import { AuthProvider } from "./contexts/AuthContext";
import { StoreAccessNavigationGuard } from "./components/StoreAccessNavigationGuard";
import { FeedbackProvider } from "./components/FeedbackSystem";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { pushNotificationService } from "./services/pushNotification";
import { triggerAuthRefresh } from "./utils/authRefreshRegistry";
// EXPO GO: re-enable with dev client — import { configureGoogleSignIn } from "./utils/googleAuth";

const SPLASH_BG = "#012c23";

/** Full physical screen width on Android edge-to-edge (avoids right-side letterboxing). */
function SplashGate({ children }: { children: React.ReactNode }) {
  const { width, height } = Dimensions.get("screen");
  return (
    <View style={[splashGateStyles.gate, { width, height, minWidth: width }]}>
      {children}
    </View>
  );
}

const splashGateStyles = StyleSheet.create({
  gate: {
    flex: 1,
    backgroundColor: SPLASH_BG,
    overflow: "hidden",
  },
});

// Suppress navigation-related error messages in LogBox
// These errors are handled gracefully and don't need to be shown to users
// Use comprehensive patterns to catch all navigation-related errors
LogBox.ignoreLogs([
  'The action \'NAVIGATE\'',
  'The action "NAVIGATE"',
  'Navigation state',
  'No route found',
  'Cannot read property',
  'navigation',
  'payload',
  'NAVIGATE',
  /navigation/i,
  /NAVIGATE/i,
  /payload/i,
  /The action/,
  /No route found/,
]);

// In development and production, suppress navigation warnings
LogBox.ignoreLogs([
  'Non-serializable values were found in the navigation state',
]);

const Stack = createNativeStackNavigator();

// Suppress unhandled promise rejections related to navigation
// React Native has a global object available
declare const global: typeof globalThis & { onunhandledrejection?: ((event: any) => void) | null };

if (typeof globalThis !== 'undefined' || (typeof global !== 'undefined')) {
  const globalObj = typeof globalThis !== 'undefined' ? globalThis : global as any;
  const originalUnhandledRejection = globalObj.onunhandledrejection;

  globalObj.onunhandledrejection = (event: any) => {
    const reason = event?.reason || event;
    const errorMessage = reason?.message || reason?.toString() || String(reason || '');

    // Check if this is a navigation-related rejection - suppress it completely
    const isNavigationRejection =
      errorMessage.includes('NAVIGATE') ||
      errorMessage.includes('navigation') ||
      errorMessage.includes('payload') ||
      errorMessage.includes('No route found') ||
      errorMessage.includes('navigation state') ||
      errorMessage.includes('The action');

    if (isNavigationRejection) {
      // Prevent default error overlay from showing
      event?.preventDefault?.();
      event?.stopPropagation?.();
      if (__DEV__) {
        console.log('[App] Navigation promise rejection suppressed:', errorMessage);
      }
      return;
    }

    // For other rejections, call original handler if it exists
    if (originalUnhandledRejection) {
      originalUnhandledRejection(event);
    }
  };
}

const SPLASH_MIN_DURATION = 4000;

function AppContent() {
  const { isLoggedIn, isCheckingSession } = useSession();
  const navigationRef = useRef<NavigationContainerRef<any>>(null);
  const prevIsLoggedInRef = useRef<boolean | null>(null);
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  const [initialRouteDetermined, setInitialRouteDetermined] = useState(false);
  const [splashMinDone, setSplashMinDone] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);
  const hasInitializedRef = useRef(false);
  const notificationListenersCleanupRef = useRef<(() => void) | null>(null);
  const enforceStoreAccessRef = useRef<(() => void) | null>(null);

  // Enforce minimum splash screen duration
  useEffect(() => {
    const timer = setTimeout(() => setSplashMinDone(true), SPLASH_MIN_DURATION);
    return () => clearTimeout(timer);
  }, []);

  // When not logged in, check if user has seen onboarding
  useEffect(() => {
    if (isLoggedIn === false) {
      AsyncStorage.getItem(ONBOARDING_COMPLETE_KEY)
        .then((val) => setHasSeenOnboarding(val === "true"))
        .catch(() => setHasSeenOnboarding(false));
    } else if (isLoggedIn === true) {
      // Logged-in users should not see onboarding again
      setHasSeenOnboarding(true);
    } else {
      // While auth state is unknown, don't assume anything about onboarding
      setHasSeenOnboarding(null);
    }
  }, [isLoggedIn]);

  // Determine initial route only once when we have auth state and (if logged out) onboarding state
  useEffect(() => {
    if (!isCheckingSession && isLoggedIn !== null && !initialRouteDetermined) {
      // If logged in, we're ready. If logged out, wait for onboarding check.
      const onboardingReady = isLoggedIn === true || hasSeenOnboarding !== null;
      if (onboardingReady) {
        setInitialRouteDetermined(true);
        hasInitializedRef.current = true;
      }
    }
  }, [isCheckingSession, isLoggedIn, hasSeenOnboarding, initialRouteDetermined]);

  // Set up push notification listeners when app mounts
  useEffect(() => {
    console.log('[App] Setting up push notification listeners');

    // Set up notification listeners
    const cleanup = pushNotificationService.setupNotificationListeners(
      // When notification is received (app in foreground)
      (notification) => {
        console.log('[App] Notification received:', notification.request.content.title);
        const data = notification.request.content.data as Record<string, string> | undefined;
        // Refresh auth/store when store is approved - updates UI in real-time
        if (data?.type === 'store_approved') {
          triggerAuthRefresh();
        }
      },
      // When user taps on notification (app in background or closed)
      (response) => {
        console.log('[App] Notification tapped:', response.notification.request.content.title);
        const data = response.notification.request.content.data as Record<string, string> | undefined;
        // Refresh auth/store when store approval notification tapped
        if (data?.type === 'store_approved') {
          triggerAuthRefresh();
        }
        // Navigate based on notification data if needed
        if (data && typeof data.screen === 'string' && navigationRef.current?.isReady()) {
          try {
            const screenName = data.screen as string;
            const params = data.params;
            const tabScreens = ['home', 'inventory', 'cart', 'purchase-history', 'profile', 'store-setup', 'alerts'];
            if (tabScreens.includes(screenName)) {
              navigationRef.current.navigate('AppTabs', { screen: screenName, params });
            } else {
              navigationRef.current.navigate(screenName, params);
            }
          } catch (error) {
            console.error('[App] Error navigating from notification:', error);
          }
        }
      }
    );

    notificationListenersCleanupRef.current = cleanup;

    // Cleanup on unmount
    return () => {
      if (notificationListenersCleanupRef.current) {
        notificationListenersCleanupRef.current();
        notificationListenersCleanupRef.current = null;
      }
    };
  }, []);

  // Navigate based on auth state changes (only after navigation is ready)
  // Handles: cold start with saved session (null→true), login (false→true), logout (true→false)
  useEffect(() => {
    if (!isNavigationReady || !navigationRef.current?.isReady()) return;
    if (isLoggedIn === null) return; // Don't navigate if auth state is unknown

    const prev = prevIsLoggedInRef.current;

    try {
      // Transition to logged out → go to sign-in (only if user has seen onboarding; don't override Onboarding screen)
      if (isLoggedIn === false && prev !== false && hasSeenOnboarding === true) {
        const currentRoute = navigationRef.current?.getCurrentRoute?.();
        if (!currentRoute || currentRoute.name !== "sign-in") {
          navigationRef.current?.reset({
            index: 0,
            routes: [{ name: "sign-in" }],
          });
        }
      }

      // Transition to logged in → go to AppTabs (including cold start null→true when session restored)
      if (isLoggedIn === true && prev !== true) {
        const currentRoute = navigationRef.current?.getCurrentRoute?.();
        if (!currentRoute || currentRoute.name !== "AppTabs") {
          navigationRef.current?.reset({
            index: 0,
            routes: [{ name: "AppTabs" }],
          });
        }
      }
    } catch (error) {
      // Silently handle navigation errors - don't show on UI
      // This can happen if user is already logged in and tries to log in again
      console.log('[App] Navigation error handled silently:', error);
    }

    prevIsLoggedInRef.current = isLoggedIn;
  }, [isLoggedIn, hasSeenOnboarding, isNavigationReady]);

  // Wait until we know the auth state before rendering navigator to prevent screen flash
  if (!initialRouteDetermined || !splashMinDone) {
    return (
      <SplashGate>
        <SplashScreen />
      </SplashGate>
    );
  }

  const initialRouteName =
    isLoggedIn === true
      ? "AppTabs"
      : hasSeenOnboarding
        ? "sign-in"
        : "Onboarding";

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        setIsNavigationReady(true);
      }}
      onStateChange={() => {
        enforceStoreAccessRef.current?.();
      }}
    >
      <AuthProvider>
        <StoreAccessNavigationGuard
          navigationRef={navigationRef}
          onRegisterEnforce={(fn) => {
            enforceStoreAccessRef.current = fn;
          }}
        />
        <FeedbackProvider>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animation: 'none', // Disable animation to prevent flash
              animationDuration: 0, // Ensure no animation delay
            }}
            initialRouteName={initialRouteName}
          >
            {/* Auth screens - disable gestures to prevent back navigation after logout */}
            <Stack.Screen
              name="Onboarding"
              component={Onboarding}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen
              name="sign-in"
              component={SignIn}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen
              name="sign-up"
              component={SignUp}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen name="email-verification" component={EmailVerification} />
            <Stack.Screen name="forget-password" component={ForgetPassword} />
            <Stack.Screen name="verify-otp" component={VerifyOtp} />
            <Stack.Screen name="create-new-password" component={CreateNewPassword} />
            <Stack.Screen
              name="password-changed-success"
              component={PasswordChangedSuccess}
              options={{ gestureEnabled: false }}
            />
            {/* App screens - disable gesture on AppTabs to prevent swipe back to auth screens */}
            <Stack.Screen
              name="AppTabs"
              component={AppTabs}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen
              name="CoffeeStreakProgram"
              component={CoffeeStreakProgramScreen}
              options={{ animation: 'slide_from_right', gestureEnabled: true }}
            />
            <Stack.Screen
              name="CoffeeStreakHistory"
              component={CoffeeStreakHistoryScreen}
              options={{ animation: 'slide_from_right', gestureEnabled: true }}
            />
            <Stack.Screen
              name="StreakRewardScanner"
              component={StreakRewardScannerScreen}
              options={{ animation: 'slide_from_right', gestureEnabled: true }}
            />
            <Stack.Screen
              name="StoreAdCreator"
              component={StoreAdCreatorScreen}
              options={{ animation: 'slide_from_right', gestureEnabled: true }}
            />
            <Stack.Screen
              name="HelpCenter"
              component={HelpCenterScreen}
              options={{ animation: 'slide_from_right', gestureEnabled: true }}
            />
            <Stack.Screen
              name="ContactSupport"
              component={ContactSupportScreen}
              options={{ animation: 'slide_from_right', gestureEnabled: true }}
            />
            <Stack.Screen
              name="TermsService"
              component={TermsServiceScreen}
              options={{ animation: 'slide_from_right', gestureEnabled: true }}
            />
            <Stack.Screen
              name="PrivacyPolicy"
              component={PrivacyPolicyScreen}
              options={{ animation: 'slide_from_right', gestureEnabled: true }}
            />
            <Stack.Screen
              name="SupportChat"
              component={SupportChatScreen}
              options={{ animation: 'slide_from_right', gestureEnabled: true }}
            />
          </Stack.Navigator>
        </FeedbackProvider>
      </AuthProvider>
    </NavigationContainer>
  );
}

export default function App() {
  // EXPO GO: re-enable with dev client
  // useEffect(() => {
  //   configureGoogleSignIn();
  // }, []);

  const [fontsLoaded] = useFonts({
    Parkinsans_400Regular,
    Parkinsans_500Medium,
    Parkinsans_600SemiBold,
    Parkinsans_700Bold,
    Inter_400Regular,
    Waterfall_400Regular,
  });

  if (!fontsLoaded) {
    return (
      <SplashGate>
        <SplashScreen />
      </SplashGate>
    );
  }

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{
            persister: asyncStoragePersister,
            maxAge: 1000 * 60 * 30, // 30 min — matches gcTime so stale cache is never rehydrated
            dehydrateOptions: {
              // Only persist queries that don't hold session/auth state
              shouldDehydrateQuery: (query) => {
                const key = query.queryKey[0];
                return key !== 'session' && key !== 'auth';
              },
            },
          }}
        >
          <SessionProvider>
            <AppContent />
          </SessionProvider>
        </PersistQueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
