import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { FIGMA_FRAME_WIDTH, figmaScale, u } from '../utils/figmaScale';

export function useFigmaScale(frameWidth = FIGMA_FRAME_WIDTH) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  // ponytail: min dimension covers portrait + landscape without a separate orientation listener
  const layoutWidth = Math.min(screenWidth, screenHeight);
  const sx = figmaScale(layoutWidth, frameWidth);

  return useMemo(
    () => ({
      sx,
      screenWidth,
      screenHeight,
      u: (n: number) => u(n, sx),
    }),
    [sx, screenWidth, screenHeight],
  );
}
