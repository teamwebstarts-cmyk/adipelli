import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import {
  useFonts,
  Parkinsans_400Regular,
  Parkinsans_500Medium,
  Parkinsans_600SemiBold,
  Parkinsans_700Bold,
} from '@expo-google-fonts/parkinsans';
import { Inter_400Regular } from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import StoreSetupScreen from './components/StoreSetupScreen';
import { MainNavProvider } from './context/MainNavContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fontsLoaded] = useFonts({
    Parkinsans_400Regular,
    Parkinsans_500Medium,
    Parkinsans_600SemiBold,
    Parkinsans_700Bold,
    Inter_400Regular,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <MainNavProvider>
        <StoreSetupScreen />
      </MainNavProvider>
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}
