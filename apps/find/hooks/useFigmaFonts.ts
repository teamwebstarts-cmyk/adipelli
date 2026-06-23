import { useFonts } from 'expo-font';
import { useMemo } from 'react';

import { FIGMA_FONT_FILES } from '../theme/fonts';

export function useFigmaFonts() {
  const [loaded, error] = useFonts(FIGMA_FONT_FILES);

  return useMemo(
    () => ({
      fontsReady: loaded || !!error,
      fontError: error,
    }),
    [loaded, error],
  );
}
