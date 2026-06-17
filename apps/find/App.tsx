import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, NavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useEffect, useRef, useState } from "react";
import { Platform, StatusBar as RNStatusBar, View } from "react-native";
import Constants from "expo-constants";
import { SafeAreaProvider } from "react-native-safe-area-context";

import SplashScreen from "./components/SplashScreen";
import { FigmaFontGate } from "./components/FigmaFontGate";
import { useFigmaFonts } from "./hooks/useFigmaFonts";
import Toast from "./components/Toast";
import Onboarding from "./screens/Onboarding";
import AppTabs from "./AppTabs";
import ForgotScreen from "./screens/Auth/ForgotPassword";
import VerifyOtp from "./screens/Auth/VerifyOtp";
import CreateNewPassword from "./screens/Auth/CreateNewPassword";
import PasswordResetSuccess from "./screens/Auth/PasswordResetSuccess";
import SignIn from "./screens/Auth/SignIn";
import SignUp from "./screens/Auth/SignUp";
import { session } from "./services/sessionManager";
import { pushNotificationService } from "./services/pushNotification";
import { setNetworkErrorHandler, setNetworkSuccessHandler } from "./services/apiConfig";
import { bootstrapMockAuth } from "./services/mockAuthBootstrap";

// Detail Screens moved to Stack for proper history/back behavior
import StoreDetailScreen from "./screens/StoreDetail";
import RouteNavigationScreen from "./screens/StoreDetail/RouteNavigation";
import RatingsReviewsScreen from "./screens/StoreDetail/RatingsReviews";
import FavoritesScreen from "./screens/Favorites";
import SearchScreen from "./screens/SearchScreen";
import TopDealsListScreen from "./screens/TopDealsList";
import TopDealsDetailScreen from "./screens/TopDealsDetail";
import ScanMainScreen from "./screens/Scan/ScanMain";
import ScanSuccessScreen from "./screens/Scan/ScanSuccess";
import ScanErrorScreen from "./screens/Scan/ScanError";
import ProductAvailabilityScreen from "./screens/ProductAvailability";
import CoffeeStreakScreen from "./screens/CoffeeStreak";
import ScanReceiptScreen from "./screens/CoffeeStreak/ScanReceipt";
import CoffeeStreakEnrollmentsScreen from "./screens/CoffeeStreakEnrollments";
import SmartBasketScreen from "./screens/DealsHub/SmartBasket/SmartBasketScreen";
import SmartBasketCartScreen from "./screens/DealsHub/SmartBasket/SmartBasketCartScreen";
import CoffeeStreakDevPanel from "./screens/CoffeeStreak/CoffeeStreakDevPanel";
import LocationSelectScreen from "./screens/Location/LocationSelectScreen";
import MapLocationScreen from "./screens/Location/MapLocationScreen";
import NavigationScreen from "./screens/Location/NavigationScreen";
import RewardsScreen from "./screens/Rewards";
import RewardsHowItWorksScreen from "./screens/Rewards/RewardsHowItWorksScreen";
import RewardsLockedTierScreen from "./screens/Rewards/RewardsLockedTierScreen";
import RewardsReceiptScanScreen from "./screens/Rewards/RewardsReceiptScanScreen";
import DigitalReceiptsScreen from "./screens/DigitalReceipts";
import ReceiptDetailsScreen from "./screens/DigitalReceipts/ReceiptDetailsScreen";
import ProfileScreen from "./screens/Profile";
import NotificationScreen from "./screens/Notifications";
import HelpCenterScreen from "./screens/HelpCenter";
import ContactSupportScreen from "./screens/ContactSupport";
import TermsAndConditionsScreen from "./screens/TermsAndConditions";
import PrivacyPolicyScreen from "./screens/PrivacyPolicy";
import ReferralScreen from "./screens/Referral";
import ReferralHistoryScreen from "./screens/ReferralHistory";
import WalletScreen from "./screens/Wallet";
import WithdrawScreen from "./screens/Withdraw";
import WithdrawHistoryScreen from "./screens/WithdrawHistory";


const Stack = createNativeStackNavigator();

export default function App() {
  const { fontsReady } = useFigmaFonts();
  const [isReady, setIsReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [initialRoute, setInitialRoute] = useState("Onboarding");
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSplashDone(true), 2500);
    return () => clearTimeout(t);
  }, []);
  const navigationRef = useRef<NavigationContainerRef<any>>(null);
  const pushRetriedRef = useRef(false);
  const [key, setKey] = useState(0); // Key to force remount on errors
  const [networkErrorToast, setNetworkErrorToast] = useState<{ visible: boolean; message: string }>({
    visible: false,
    message: "",
  });

  useEffect(() => {
    if (Platform.OS === 'android') {
      RNStatusBar.setTranslucent(true);
      RNStatusBar.setBackgroundColor('transparent');
    }
  }, []);

  // Mock auth bootstrap — when MOCK_CONFIG.enabled is true, write a
  // fake authInfo to AsyncStorage on first launch so the app appears
  // logged in. No-op when mock mode is off.
  useEffect(() => {
    void bootstrapMockAuth();
  }, []);

  // Global error handlers to prevent app crashes
  useEffect(() => {
    const errorHandler = (error: Error, isFatal: boolean) => {
      console.error('Global error handler:', error, isFatal);
      // Prevent app from closing on errors
    };

    const rejectionHandler = (reason: any) => {
      console.error('Unhandled promise rejection:', reason);
      // Prevent app from closing on unhandled rejections
    };

    // Set up error handlers
    if (typeof ErrorUtils !== 'undefined') {
      const originalHandler = ErrorUtils.getGlobalHandler();
      ErrorUtils.setGlobalHandler((error: Error, isFatal?: boolean) => {
        errorHandler(error, isFatal || false);
        if (originalHandler) {
          originalHandler(error, isFatal);
        }
      });
    }

    // Handle unhandled promise rejections
    if (typeof Promise !== 'undefined' && Promise.reject) {
      const originalReject = Promise.reject;
      // Note: We can't easily override Promise.reject, but we can catch errors in our code
    }

    return () => {
      // Cleanup if needed
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const timeoutId = setTimeout(() => {
      if (isMounted && !isReady) {
        console.warn("Auth check timeout, defaulting to onboarding");
        setIsLoggedIn(false);
        setInitialRoute("Onboarding");
        setIsReady(true);
      }
    }, 12000); // Allow backend cold-start / DB retry before falling back

    const checkAuthAndOnboarding = async () => {
      try {
        const hasSeen = await AsyncStorage.getItem("hasSeenOnboarding");

        try {
          const localUser = await session.getUser();
          const localToken = await session.getToken();
          const hasLocalCredentials = !!(localToken && localUser?._id);

          const hasActiveSession = hasLocalCredentials
            ? await session.hasActiveSession(false)
            : false;
          if (!isMounted) return;

          setIsLoggedIn(hasActiveSession);

          if (hasActiveSession) {
            try {
              const user = await session.getUser();
              if (!isMounted) return;
              if (user?._id) {
                pushNotificationService.registerPushToken(user._id).catch((err) =>
                  console.warn("[App] Push token registration failed:", err)
                );
              }
              if (user?.onboardingCompleted) {
                setInitialRoute("AppTabs");
              } else {
                setInitialRoute("AgeVerification");
              }
            } catch (userError) {
              console.warn("Failed to get user, defaulting to onboarding", userError);
              if (isMounted) {
                setIsLoggedIn(false);
                setInitialRoute("Onboarding");
              }
            }
          } else {
            // Not logged in: show onboarding for first-time users, sign-in if they've already seen onboarding.
            // In Expo Go, always show Onboarding when not logged in so first-time flow can be tested without clearing storage.
            const isExpoGo = Constants.appOwnership === "expo";
            if (isMounted) {
              setInitialRoute(isExpoGo ? "Onboarding" : (hasSeen === "true" ? "sign-in" : "Onboarding"));
            }
          }
        } catch (sessionError) {
          console.warn("Failed to check session, defaulting to onboarding", sessionError);
          if (isMounted) {
            setIsLoggedIn(false);
            setInitialRoute("Onboarding");
          }
        }
      } catch (e) {
        console.error("Failed to load auth/onboarding status", e);
        if (isMounted) {
          setIsLoggedIn(false);
          setInitialRoute("Onboarding");
        }
      } finally {
        if (isMounted) {
          clearTimeout(timeoutId);
          setIsReady(true);
        }
      }
    };

    checkAuthAndOnboarding();

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, []);

  // Push notification listeners (navigate when user taps; coupon → rewards deep link disabled during Rewards rework)
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    try {
      cleanup = pushNotificationService.setupNotificationListeners(
        undefined,
        (response) => {
          try {
            const data = response.notification.request.content.data as Record<string, string> | undefined;
            if (!data || !navigationRef.current?.isReady()) return;
            // const screen = data.screen ?? (data.type === 'coupon_revealed' || data.type === 'coupon_redeemed' ? 'rewards' : null);
            const screen = data.screen ?? null;
            if (typeof screen === 'string') {
              navigationRef.current.navigate(screen as string, data.params ?? undefined);
            }
          } catch (error) {
            console.warn("Error handling push notification:", error);
          }
        }
      );
    } catch (error) {
      console.warn("Error setting up push notifications:", error);
    }
    return () => {
      try {
        if (cleanup) cleanup();
      } catch (error) {
        console.warn("Error cleaning up push notifications:", error);
      }
    };
  }, []);

  // Initialize Google Mobile Ads SDK once on app startup (skip in Expo Go; native module not available)
  useEffect(() => {
    if (Constants.appOwnership === "expo") return;
    import("react-native-google-mobile-ads")
      .then((mod) => mod.default().initialize())
      .catch((err) => {
        console.warn("Failed to initialize Google Mobile Ads SDK", err);
      });
  }, []);

  // Global network error toast
  useEffect(() => {
    setNetworkErrorHandler((message: string) => {
      setNetworkErrorToast({ visible: true, message });
    });
    // Dismiss the toast as soon as any request succeeds — otherwise a stale
    // "Please check your internet" banner can linger on screen long after the
    // backend is back up.
    setNetworkSuccessHandler(() => {
      setNetworkErrorToast((p) => (p.visible ? { ...p, visible: false } : p));
    });
    return () => {
      setNetworkErrorHandler(null);
      setNetworkSuccessHandler(null);
    };
  }, []);

  // Redirect to sign-in when session is inactive or expired
  useEffect(() => {
    const unsub = session.onInvalidation(() => {
      if (navigationRef.current?.isReady()) {
        try {
          navigationRef.current.reset({
            index: 0,
            routes: [{ name: "sign-in" }],
          });
        } catch (e) {
          console.warn("[App] Failed to redirect to sign-in on session invalidation", e);
        }
      }
    });
    return unsub;
  }, []);

  // Wait for auth check to complete before rendering navigation
  // Show a minimal loading state instead of null to prevent crashes
  if (!isReady || !splashDone || isLoggedIn === null || !fontsReady) {
    return <SplashScreen />;
  }

  // Ensure we have a valid initial route
  const safeInitialRoute = isLoggedIn ? "AppTabs" : (initialRoute || "Onboarding");

  return (
    <SafeAreaProvider>
      <FigmaFontGate fontsReady={fontsReady}>
        <NavigationContainer
          ref={navigationRef}
          onReady={() => {
            // Navigation is ready
          }}
          onStateChange={() => {
            // Navigation state changed
          }}
          fallback={
            <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
          }
          key={key}
        >
          <Stack.Navigator
            screenOptions={{ headerShown: false }}
            initialRouteName={safeInitialRoute}
          >
            <Stack.Screen name="Onboarding" component={Onboarding} />
            <Stack.Screen name="sign-in" component={SignIn} />
            <Stack.Screen name="sign-up" component={SignUp} />
            <Stack.Screen name="forget-password" component={ForgotScreen} />
            <Stack.Screen name="verify-otp" component={VerifyOtp} />
            <Stack.Screen name="create-new-password" component={CreateNewPassword} />
            <Stack.Screen name="password-changed-success" component={PasswordResetSuccess} />

            {/* Onboarding Flow */}
            <Stack.Screen name="AgeVerification" component={require("./screens/Onboarding/AgeVerification").default} />
            <Stack.Screen name="InterestSelection" component={require("./screens/Onboarding/InterestSelection").default} />
            <Stack.Screen
              name="permissions-intro"
              component={require("./screens/Onboarding/PermissionsIntroScreen").default}
              options={{ gestureEnabled: false }}
            />

            {/* Main Tab Navigator */}
            <Stack.Screen name="AppTabs" component={AppTabs} />

            {/* Detail Screens (Pushed on top of Tabs) */}
            <Stack.Screen name="station-profile" component={StoreDetailScreen} />
            <Stack.Screen name="route-navigation" component={RouteNavigationScreen} />
            <Stack.Screen name="ratings-reviews" component={RatingsReviewsScreen} />
            <Stack.Screen name="coffee-streak" component={CoffeeStreakScreen} />
            <Stack.Screen name="coffee-streak-dev" component={CoffeeStreakDevPanel} />
            <Stack.Screen
              name="CoffeeStreak"
              component={CoffeeStreakEnrollmentsScreen}
            />
            <Stack.Screen name="ProductDetails" component={TopDealsDetailScreen} />
            <Stack.Screen name="product-details" component={TopDealsDetailScreen} />
            <Stack.Screen name="favorites" component={FavoritesScreen} />
            <Stack.Screen name="product-availability" component={ProductAvailabilityScreen} />
            <Stack.Screen name="location-select" component={LocationSelectScreen} />
            <Stack.Screen name="map-location" component={MapLocationScreen} />
            <Stack.Screen name="navigation-screen" component={NavigationScreen} />
            <Stack.Screen name="search-screen" component={SearchScreen}
              options={{ animation: 'fade_from_bottom' }}
            />
            <Stack.Screen name="top-deals-list" component={TopDealsListScreen} />
            <Stack.Screen name="top-deals-detail" component={TopDealsDetailScreen} />
            <Stack.Screen name="upc-scanner" component={ScanMainScreen} />
            <Stack.Screen name="scan-success" component={ScanSuccessScreen} />
            <Stack.Screen name="scan-error" component={ScanErrorScreen} />
            <Stack.Screen name="scan-receipt" component={ScanReceiptScreen} />
            <Stack.Screen name="smart-basket" component={SmartBasketScreen} />
            <Stack.Screen name="smart-basket-cart" component={SmartBasketCartScreen} />

            <Stack.Screen
              name="smart-basket-nearby"
              component={require("./screens/DealsHub/SmartBasket/NearbySmartBasketModal").NearbySmartBasketModal}
              options={{ presentation: "transparentModal", animation: "slide_from_bottom" }}
            />

            <Stack.Screen name="rewards" component={RewardsScreen} />
            <Stack.Screen name="rewards-how-it-works" component={RewardsHowItWorksScreen} />
            <Stack.Screen name="rewards-locked-tier" component={RewardsLockedTierScreen} />
            <Stack.Screen name="rewards-receipt-scan" component={RewardsReceiptScanScreen} />
            <Stack.Screen name="digital-receipts" component={DigitalReceiptsScreen} />
            <Stack.Screen name="receipt-details" component={ReceiptDetailsScreen} />
            <Stack.Screen name="profile" component={ProfileScreen} />
            <Stack.Screen name="alerts" component={NotificationScreen} />
            <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
            <Stack.Screen name="ContactSupport" component={ContactSupportScreen} />
            <Stack.Screen name="TermsAndConditions" component={TermsAndConditionsScreen} />
            <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
            <Stack.Screen name="referral" component={ReferralScreen} />
            <Stack.Screen name="ReferralHistory" component={ReferralHistoryScreen} />
            <Stack.Screen name="wallet" component={WalletScreen} />
            <Stack.Screen name="Withdraw" component={WithdrawScreen} />
            <Stack.Screen name="WithdrawHistory" component={WithdrawHistoryScreen} />
          </Stack.Navigator>
          <Toast
            visible={networkErrorToast.visible}
            message={networkErrorToast.message}
            type="warning"
            duration={5000}
            onHide={() => setNetworkErrorToast((p) => ({ ...p, visible: false }))}
          />
        </NavigationContainer>
      </FigmaFontGate>
    </SafeAreaProvider>
  );
}

