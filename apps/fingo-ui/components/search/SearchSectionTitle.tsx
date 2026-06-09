import React from 'react';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';

type Props = {
  u: (n: number) => number;
  light: string;
  bold: string;
  style?: StyleProp<ViewStyle>;
};

/** Figma 507:2110 — "Popular Nearby" / "Trending Products" section headings. */
export function SearchSectionTitle({ u, light, bold, style }: Props) {
  return (
    <Text
      style={[
        styles.base,
        {
          fontSize: u(20),
          lineHeight: u(35),
          marginBottom: u(16),
        },
        style,
      ]}
    >
      <Text style={styles.light}>{light}</Text>
      <Text> </Text>
      <Text style={styles.bold}>{bold}</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: FIGMA_FONT.regular,
    color: '#191818',
    textTransform: 'capitalize',
  },
  light: {
    fontFamily: FIGMA_FONT.regular,
    color: '#191818',
  },
  bold: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#191818',
  },
});
