import { useEffect } from 'react';
import { Platform, StatusBar as RNStatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FigmaFontGate } from './components/ui/FigmaScreen';
import { useFigmaFonts } from './hooks/useFigmaFonts';
import RootNavigator from './navigation/RootNavigator';

export default function App() {
  const { fontsReady } = useFigmaFonts();

  useEffect(() => {
    if (Platform.OS === 'android') {
      RNStatusBar.setTranslucent(true);
      RNStatusBar.setBackgroundColor('transparent');
    }
  }, []);

  return (
    <SafeAreaProvider>
      <FigmaFontGate fontsReady={fontsReady}>
        <NavigationContainer>
          <StatusBar style="dark" translucent backgroundColor="transparent" />
          <RootNavigator />
        </NavigationContainer>
      </FigmaFontGate>
    </SafeAreaProvider>
  );
}
