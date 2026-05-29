import { useFonts } from 'expo-font';

import { FIGMA_FONT_FILES } from '../theme/fonts';

export function useFigmaFonts() {
  const [loaded, error] = useFonts(FIGMA_FONT_FILES);

  return {
    fontsReady: loaded,
    fontError: error,
  };
}
