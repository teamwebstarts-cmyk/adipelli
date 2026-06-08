export const FIGMA_FRAME_WIDTH = 428;

/** Scale a Figma pt value to device pixels. */
export function u(n: number, scale: number): number {
  return (n * scale * 1000) / 1000;
}

export function figmaScale(screenWidth: number, frameWidth = FIGMA_FRAME_WIDTH): number {
  return screenWidth / frameWidth;
}
