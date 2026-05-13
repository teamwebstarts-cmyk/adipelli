import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import {
  useFonts,
  Parkinsans_400Regular,
  Parkinsans_500Medium,
  Parkinsans_600SemiBold,
  Parkinsans_700Bold,
} from '@expo-google-fonts/parkinsans';
import { Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter';
import { Waterfall_400Regular } from '@expo-google-fonts/waterfall';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppSplashScreen from './components/AppSplashScreen';
import AuthFlow from './components/auth/AuthFlow';
import OnboardingFlow, {
  ONBOARDING_STORAGE_KEY,
  persistOnboardingComplete,
} from './components/onboarding/OnboardingFlow';
import StoreSetupScreen from './components/StoreSetupScreen';
import { MainNavProvider } from './context/MainNavContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Reveal RN splash (layers) — native splash would otherwise hide it until hideAsync(). */
const hideNativeSplash = () => SplashScreen.hideAsync().catch(() => {});

export default function App() {
  const [authed, setAuthed] = useState(false);
  const [fontsLoaded] = useFonts({
    Parkinsans_400Regular,
    Parkinsans_500Medium,
    Parkinsans_600SemiBold,
    Parkinsans_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Waterfall_400Regular,
  });

  const [onboardingGate, setOnboardingGate] = useState<'loading' | 'show' | 'skip'>('loading');

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(ONBOARDING_STORAGE_KEY).then((v) => {
      if (cancelled) return;
      setOnboardingGate(v === 'true' ? 'skip' : 'show');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      hideNativeSplash();
    });
    return () => cancelAnimationFrame(id);
  }, []);

  if (!fontsLoaded || onboardingGate === 'loading') {
    return <AppSplashScreen />;
  }

  return (
    <SafeAreaProvider>
      {!authed && onboardingGate === 'show' ? (
        <OnboardingFlow
          onComplete={async () => {
            await persistOnboardingComplete();
            setOnboardingGate('skip');
          }}
        />
      ) : authed ? (
        <MainNavProvider>
          <StoreSetupScreen />
        </MainNavProvider>
      ) : (
        <AuthFlow
          onAuthenticated={() => setAuthed(true)}
          onExit={() => setOnboardingGate('show')}
        />
      )}
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}
