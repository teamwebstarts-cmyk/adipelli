import { useFonts } from 'expo-font';

import { FIGMA_FONT_FILES } from '../theme/fonts';

export function useFigmaFonts() {
  const [loaded, error] = useFonts(FIGMA_FONT_FILES);

  return {
    // If a font file is corrupt, don't block the app forever on the splash.
    fontsReady: loaded || !!error,
    fontError: error,
  };
}
