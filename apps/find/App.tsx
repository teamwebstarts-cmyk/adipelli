import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer, NavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus, Platform, StatusBar as RNStatusBar, View } from "react-native";
import Constants from "expo-constants";
import { SafeAreaProvider } from "react-native-safe-area-context";

import SplashScreen, { SPLASH_FADE_OUT_MS } from "./components/SplashScreen";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { FigmaFontGate } from "./components/FigmaFontGate";
import { useFigmaFonts } from "./hooks/useFigmaFonts";
import Toast from "./components/Toast";
import { subscribeSplashScreen } from "./utils/splashScreenControl";
import Onboarding from "./screens/Onboarding";
import AppTabs from "./AppTabs";
import ForgotScreen from "./screens/Auth/ForgotPassword";
import VerifyOtp from "./screens/Auth/VerifyOtp";
import CreateNewPassword from "./screens/Auth/CreateNewPassword";
import PasswordResetSuccess from "./screens/Auth/PasswordResetSuccess";
import SignIn from "./screens/Auth/SignIn";
import SignUp from "./screens/Auth/SignUp";
import { session } from "./services/sessionManager";
import { homeService, locationService } from "./services";
import { fetchWithCache, queryKeys, queryTTL } from "./hooks/query";
import { pushNotificationService } from "./services/pushNotification";
import { setNetworkErrorHandler, setNetworkSuccessHandler } from "./services/apiConfig";
import { resolveSafeInitialRoute } from "./navigation/resolveInitialRoute";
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

// ponytail: flat allowlist — push/deep-link targets must match a registered Stack screen
const NAV_LINKING_SCREEN_NAMES = [
  "Onboarding", "sign-in", "sign-up", "forget-password", "verify-otp",
  "create-new-password", "password-changed-success", "AgeVerification", "InterestSelection",
  "AppTabs", "station-profile", "route-navigation", "ratings-reviews", "coffee-streak",
  "coffee-streak-dev", "coffee-streak-enrollments", "product-details", "favorites",
  "product-availability", "location-select", "map-location", "navigation-screen",
  "search-screen", "top-deals-list", "top-deals-detail", "upc-scanner", "scan-success",
  "scan-error", "scan-receipt", "smart-basket", "smart-basket-cart", "smart-basket-nearby",
  "rewards", "rewards-how-it-works", "rewards-locked-tier", "rewards-receipt-scan",
  "digital-receipts", "receipt-details", "profile", "alerts", "HelpCenter",
  "ContactSupport", "TermsAndConditions", "PrivacyPolicy", "referral", "ReferralHistory",
  "wallet", "Withdraw", "WithdrawHistory",
] as const;

const ALLOWED_NAV_SCREENS = new Set<string>(NAV_LINKING_SCREEN_NAMES);

const navigationLinking = {
  prefixes: ["find://"],
  config: {
    screens: {
      ...Object.fromEntries(NAV_LINKING_SCREEN_NAMES.map((name) => [name, name])),
      AppTabs: {
        screens: {
          home: "home",
          deals: "deals",
          scan: "scan",
          play: "play",
          profile: "profile",
        },
      },
    },
  },
};

// Duration of the splash when shown on cold start / logout / foreground.
// On cold start we let it ride while `isReady` / `fontsReady` finish so the
// brand splash covers any backend warm-up time without a visual jump.
const SPLASH_MIN_DURATION_MS = 1500;
// Show the splash again after the app has been backgrounded this long.
const FOREGROUND_SPLASH_THRESHOLD_MS = 2 * 60 * 1000;

/** ponytail: warm AsyncStorage location + home feed SWR cache during splash (best-effort). */
async function bootstrapDashboardCache(): Promise<void> {
  try {
    const cached = await locationService.getCachedCurrentLocation();
    if (!cached) return;
    await fetchWithCache(
      queryKeys.homeFeed({ lat: cached.lat, lng: cached.lng }),
      () =>
        homeService.getFeed({
          lat: cached.lat,
          lng: cached.lng,
          radius: 15000,
          storeLimit: 20,
          dealLimit: 6,
        }),
      { staleTime: queryTTL.short },
    );
  } catch {
    /* prefetch is best-effort */
  }
}

export default function App() {
  const { fontsReady } = useFigmaFonts();
  const [isReady, setIsReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState("Onboarding");
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  // `splashVisible` is true while the splash should be on screen. We start
  // true (cold start) and flip to false only once the app is fully ready
  // AND the minimum splash duration has elapsed. Any re-trigger (logout,
  // foreground) flips it back to true.
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashActive, setSplashActive] = useState(true);
  const splashMinTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const splashDismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finishSplash = useCallback(() => {
    setSplashActive(false);
    if (splashDismissTimer.current) {
      clearTimeout(splashDismissTimer.current);
      splashDismissTimer.current = null;
    }
  }, []);

  /** Fade out, then always unmount splash even if the animation callback is dropped. */
  const dismissSplash = useCallback(() => {
    setSplashVisible(false);
    if (splashDismissTimer.current) clearTimeout(splashDismissTimer.current);
    splashDismissTimer.current = setTimeout(finishSplash, SPLASH_FADE_OUT_MS + 120);
  }, [finishSplash]);

  const handleSplashAnimComplete = useCallback(() => {
    finishSplash();
  }, [finishSplash]);

  // Manual splash trigger — used by external callers (logout, foreground).
  const triggerSplash = useCallback((durationMs: number = SPLASH_MIN_DURATION_MS) => {
    setSplashActive(true);
    setSplashVisible(true);
    if (splashMinTimer.current) {
      clearTimeout(splashMinTimer.current);
      splashMinTimer.current = null;
    }
    splashMinTimer.current = setTimeout(() => {
      dismissSplash();
      splashMinTimer.current = null;
    }, durationMs);
  }, [dismissSplash]);

  // Subscribe external triggers so logout / etc. can flash the splash.
  useEffect(() => subscribeSplashScreen(() => triggerSplash()), [triggerSplash]);

  // Refs mirror the readiness flags so the cold-start timer can read their
  // current values without re-creating the timer on every render.
  const isReadyRef = useRef(isReady);
  const fontsReadyRef = useRef(fontsReady);
  const isLoggedInRef = useRef(isLoggedIn);
  useEffect(() => { isReadyRef.current = isReady; }, [isReady]);
  useEffect(() => { fontsReadyRef.current = fontsReady; }, [fontsReady]);
  useEffect(() => { isLoggedInRef.current = isLoggedIn; }, [isLoggedIn]);

  // Cold-start: ensure the splash is visible for at least the minimum
  // duration. We don't auto-hide before that — we let the readiness
  // check below decide when to hide so the splash covers any backend
  // warm-up. The timer reads the latest readiness state via refs so it
  // never sees stale values.
  useEffect(() => {
    splashMinTimer.current = setTimeout(() => {
      const ready = isReadyRef.current && fontsReadyRef.current && isLoggedInRef.current !== null;
      if (ready) dismissSplash();
      splashMinTimer.current = null;
    }, SPLASH_MIN_DURATION_MS);

    return () => {
      if (splashMinTimer.current) {
        clearTimeout(splashMinTimer.current);
        splashMinTimer.current = null;
      }
    };
    // We intentionally exclude readiness flags here — this timer only
    // enforces the minimum visible duration on cold start. The dedicated
    // effect below handles hiding once the app is ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── AppState: flash splash when the app comes back from a long
  // background so users always get the brand intro on return.
  const lastBackgroundedAt = useRef<number | null>(null);
  useEffect(() => {
    const onChange = (next: AppStateStatus) => {
      if (next === "background") {
        lastBackgroundedAt.current = Date.now();
        if (splashMinTimer.current) {
          clearTimeout(splashMinTimer.current);
          splashMinTimer.current = null;
        }
      } else if (next === "active") {
        const went = lastBackgroundedAt.current;
        lastBackgroundedAt.current = null;
        if (went && Date.now() - went >= FOREGROUND_SPLASH_THRESHOLD_MS) {
          triggerSplash(SPLASH_MIN_DURATION_MS);
        }
      }
    };
    const sub = AppState.addEventListener("change", onChange);
    return () => sub.remove();
  }, [triggerSplash]);

  // Once the auth check + fonts have settled, hide the splash — but only
  // after the minimum visible duration has elapsed so the brand intro is
  // never cut short.
  useEffect(() => {
    if (!isReady || !fontsReady || isLoggedIn === null) return;
    // If the minimum-duration timer is still pending, do nothing — the
    // timer callback will flip `splashVisible` to false when it fires.
    if (splashMinTimer.current) return;
    dismissSplash();
  }, [isReady, fontsReady, isLoggedIn, dismissSplash]);

  // ponytail: last-resort — never block the app behind splash (e.g. dropped fade callback).
  useEffect(() => {
    const watchdog = setTimeout(() => dismissSplash(), 10_000);
    return () => clearTimeout(watchdog);
  }, [dismissSplash]);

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

    return () => {
      // Cleanup if needed
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const timeoutId = setTimeout(async () => {
      if (isMounted && !isReady) {
        console.warn("Auth check timeout — finishing with conservative logged-out route");
        try {
          const hasSeen = await AsyncStorage.getItem("hasSeenOnboarding");
          if (!isMounted) return;
          setIsLoggedIn(false);
          setInitialRoute(hasSeen === "true" ? "sign-in" : "Onboarding");
          setIsReady(true);
        } catch {
          if (isMounted) {
            setIsLoggedIn(false);
            setInitialRoute("Onboarding");
            setIsReady(true);
          }
        }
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
            void bootstrapDashboardCache();
            try {
              const user = await session.getUser();
              if (!isMounted) return;
              if (user?._id) {
                pushNotificationService.registerPushTokenWithRetry(user._id).catch((err) =>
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
            const isExpoGo = __DEV__ && Constants.appOwnership === "expo";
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
            if (typeof screen === 'string' && ALLOWED_NAV_SCREENS.has(screen)) {
              navigationRef.current.navigate(screen as string, data.params ?? undefined);
            } else if (typeof screen === 'string') {
              console.warn("[App] Push notification screen not allowlisted:", screen);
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

  // Redirect to sign-in when session is inactive, expired, or user logs out.
  // Also sync React auth state so a splash remount (logout flow) does not
  // resurrect AppTabs via stale `isLoggedIn`.
  useEffect(() => {
    const unsub = session.onInvalidation(() => {
      setIsLoggedIn(false);
      setInitialRoute("sign-in");
      setKey((k) => k + 1);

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

  // Ensure we have a valid initial route
  const safeInitialRoute = resolveSafeInitialRoute(initialRoute, !!isLoggedIn);

  return (
    <SafeAreaProvider>
      <FigmaFontGate fontsReady={fontsReady}>
        <View style={{ flex: 1 }}>
          {/*
            Gate the entire NavigationContainer behind `splashActive`.
            While the splash is on screen, we render ONLY the splash
            (plus a solid background so the underlying view tree stays
            opaque). The onboarding, sign-in, tabs, etc. are not mounted
            yet — so there is no chance of the onboarding text flashing
            through before the splash covers it on cold start.
          */}
          {!splashActive ? (
            <ErrorBoundary>
              <NavigationContainer
                ref={navigationRef}
                linking={navigationLinking}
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

                  {/* Main Tab Navigator */}
                  <Stack.Screen name="AppTabs" component={AppTabs} />

                  {/* Detail Screens (Pushed on top of Tabs) */}
                  <Stack.Screen name="station-profile" component={StoreDetailScreen} />
                  <Stack.Screen name="route-navigation" component={RouteNavigationScreen} />
                  <Stack.Screen name="ratings-reviews" component={RatingsReviewsScreen} />
                  <Stack.Screen name="coffee-streak" component={CoffeeStreakScreen} />
                  <Stack.Screen name="coffee-streak-dev" component={CoffeeStreakDevPanel} />
                  <Stack.Screen
                    name="coffee-streak-enrollments"
                    component={CoffeeStreakEnrollmentsScreen}
                  />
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
            </ErrorBoundary>
          ) : (
            // While the splash is active, keep the underlying view opaque
            // in the brand orange so even a brief moment between the
            // native splash and the JS splash paint is a continuous
            // brand color — never a flash of white.
            <View style={{ flex: 1, backgroundColor: '#FF5C00' }} />
          )}

          {splashActive && (
            <SplashScreen
              visible={splashVisible}
              onAnimComplete={handleSplashAnimComplete}
            />
          )}
        </View>
      </FigmaFontGate>
    </SafeAreaProvider>
  );
}

