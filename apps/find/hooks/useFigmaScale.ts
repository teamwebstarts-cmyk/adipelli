import { useWindowDimensions } from 'react-native';

import { FIGMA_FRAME_WIDTH, figmaScale, u } from '../utils/figmaScale';

export function useFigmaScale(frameWidth = FIGMA_FRAME_WIDTH) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const sx = figmaScale(screenWidth, frameWidth);

  return {
    sx,
    screenWidth,
    screenHeight,
    u: (n: number) => u(n, sx),
  };
}
