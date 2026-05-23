import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

type Props = {
  width: number;
  sx: number;
};

/** Green → yellow → green, flush under shared 428pt raster headers (Figma e.g. 101:7095). */
export default function HeaderBottomAccentStrip({ width, sx }: Props) {
  return (
    <LinearGradient
      colors={['#083b30', '#ffc508', '#083b30']}
      locations={[0, 0.49, 1]}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={{ width, height: u(1.5, sx) }}
    />
  );
}
