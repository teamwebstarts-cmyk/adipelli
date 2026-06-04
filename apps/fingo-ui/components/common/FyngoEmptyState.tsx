import React, { useMemo } from 'react';
import {
  Image,
  ImageSourcePropType,
  Platform,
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
    return `We couldn't find anything\nmatching "${term}"\nTry different keywords`;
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
          width: u(267),
          height: u(72),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(16),
          lineHeight: u(24),
          color: layout.emptyDescColor,
          opacity: 0.7,
          textAlign: 'center',
        }}
        numberOfLines={3}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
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
