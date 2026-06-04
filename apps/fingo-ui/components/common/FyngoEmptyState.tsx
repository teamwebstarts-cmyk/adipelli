import React, { useMemo } from 'react';
import {
  Image,
  ImageSourcePropType,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import {
  EMPTY_STATE_ASSETS,
  SEARCH_EMPTY_COPY,
  SEARCH_EMPTY_LAYOUT,
} from './emptyStateAssets';

export type FyngoEmptyStateProps = {
  /** Scaled unit helper from useFigmaScale(). */
  u: (n: number) => number;
  title?: string;
  /** Shown in quotes inside the description when `description` is omitted. */
  query?: string;
  description?: string;
  mascotSource?: ImageSourcePropType;
  style?: StyleProp<ViewStyle>;
};

export function FyngoEmptyState({
  u,
  title = SEARCH_EMPTY_COPY.defaultTitle,
  query = '',
  description,
  mascotSource = EMPTY_STATE_ASSETS.mascot,
  style,
}: FyngoEmptyStateProps) {
  const layout = SEARCH_EMPTY_LAYOUT;

  const bodyText = useMemo(() => {
    if (description) return description;
    const term = query.trim() || 'your search';
    return `${SEARCH_EMPTY_COPY.descriptionPrefix}"${term}"${SEARCH_EMPTY_COPY.descriptionSuffix}`;
  }, [description, query]);

  return (
    <View style={[styles.wrap, style]}>
      <Image
        source={mascotSource}
        style={{
          width: u(layout.mascotWidth),
          height: u(layout.mascotHeight),
        }}
        resizeMode="contain"
        accessibilityLabel="Fyngo mascot"
      />

      <Text
        style={{
          marginTop: u(26),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.emptyTitleSize),
          lineHeight: u(layout.emptyTitleLineHeight),
          color: layout.emptyTitleColor,
          textAlign: 'center',
          textTransform: 'capitalize',
        }}
      >
        {title}
      </Text>

      <Text
        style={{
          marginTop: u(12),
          maxWidth: u(layout.emptyDescMaxWidth),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.emptyDescSize),
          lineHeight: u(layout.emptyDescLineHeight),
          color: layout.emptyDescColor,
          opacity: layout.emptyDescOpacity,
          textAlign: 'center',
        }}
      >
        {bodyText}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
  },
});
