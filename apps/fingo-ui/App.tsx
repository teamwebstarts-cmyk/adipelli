import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FigmaFontGate } from './components/ui/FigmaScreen';
import { useFigmaFonts } from './hooks/useFigmaFonts';
import RootNavigator from './navigation/RootNavigator';

export default function App() {
  const { fontsReady } = useFigmaFonts();

  return (
    <SafeAreaProvider>
      <FigmaFontGate fontsReady={fontsReady}>
        <NavigationContainer>
          <StatusBar style="dark" />
          <RootNavigator />
        </NavigationContainer>
      </FigmaFontGate>
    </SafeAreaProvider>
  );
}
