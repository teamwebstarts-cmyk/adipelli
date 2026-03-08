import React, { useEffect, useRef, useState } from "react";
import { LogBox } from "react-native";
import SplashScreen from "./components/SplashScreen";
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
import ResetPassword from "./screens/Auth/ResetPassword";
import CouponScannerScreen from "./screens/CouponScanner";
import CouponRedemptionsScreen from "./screens/CouponRedemptions";
import HelpCenterScreen from "./screens/HelpCenter";
import ContactSupportScreen from "./screens/ContactSupport";
import TermsServiceScreen from "./screens/TermsService";
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { SessionProvider, useSession } from "./contexts/SessionContext";
import { AuthProvider } from "./contexts/AuthContext";
import { FeedbackProvider } from "./components/FeedbackSystem";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { pushNotificationService } from "./services/pushNotification";
import { triggerAuthRefresh } from "./utils/authRefreshRegistry";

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

const SPLASH_MIN_DURATION = 2500;

function AppContent() {
  const { isLoggedIn, isCheckingSession } = useSession();
  const navigationRef = useRef<NavigationContainerRef<any>>(null);
  const prevIsLoggedInRef = useRef<boolean | null>(null);
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  const [initialRouteDetermined, setInitialRouteDetermined] = useState(false);
  const [splashMinDone, setSplashMinDone] = useState(false);
  const hasInitializedRef = useRef(false);
  const notificationListenersCleanupRef = useRef<(() => void) | null>(null);

  // Enforce minimum splash screen duration
  useEffect(() => {
    const timer = setTimeout(() => setSplashMinDone(true), SPLASH_MIN_DURATION);
    return () => clearTimeout(timer);
  }, []);

  // Determine initial route only once when we have auth state
  useEffect(() => {
    if (!isCheckingSession && isLoggedIn !== null && !initialRouteDetermined) {
      setInitialRouteDetermined(true);
      hasInitializedRef.current = true;
    }
  }, [isCheckingSession, isLoggedIn, initialRouteDetermined]);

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
      // Transition to logged out → go to sign-in (including initial null→false)
      if (isLoggedIn === false && prev !== false) {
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
  }, [isLoggedIn, isNavigationReady]);

  // Wait until we know the auth state before rendering navigator to prevent screen flash
  if (!initialRouteDetermined || !splashMinDone) {
    return <SplashScreen />;
  }

  const initialRouteName = isLoggedIn === true ? "AppTabs" : "sign-in";

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        setIsNavigationReady(true);
      }}
    >
      <AuthProvider>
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
          <Stack.Screen name="reset-password" component={ResetPassword} />
          {/* App screens - disable gesture on AppTabs to prevent swipe back to auth screens */}
          <Stack.Screen 
            name="AppTabs" 
            component={AppTabs} 
            options={{ gestureEnabled: false }}
          />
          <Stack.Screen name="CouponScanner" component={CouponScannerScreen} />
          <Stack.Screen name="CouponRedemptions" component={CouponRedemptionsScreen} />
          <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
          <Stack.Screen name="ContactSupport" component={ContactSupportScreen} />
          <Stack.Screen name="TermsService" component={TermsServiceScreen} />
        </Stack.Navigator>
      </FeedbackProvider>
      </AuthProvider>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <AppContent />
        </SessionProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
