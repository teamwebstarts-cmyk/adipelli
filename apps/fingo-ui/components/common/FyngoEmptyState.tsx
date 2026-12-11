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
import MascotBottomLineSvg from '@/assets/icons/common/mascot_bottom_line.svg';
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
  /** Figma 839:1498 sparkle near mascot head. */
  showSparkle?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function FyngoEmptyState({
  u,
  title = SEARCH_EMPTY_COPY.defaultTitle,
  query = '',
  description,
  mascotSource = EMPTY_STATE_ASSETS.mascot,
  showSparkle = true,
  style,
}: FyngoEmptyStateProps) {
  const layout = SEARCH_EMPTY_LAYOUT;

  const bodyText = useMemo(() => {
    if (description) return description;
    const term = query.trim() || 'your search';
    return `No results matching "${term}"\nTry different keywords`;
  }, [description, query]);

  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.mascotWrap}>
        <Image
          source={mascotSource}
          style={{
            width: u(layout.mascotWidth),
            height: u(layout.mascotHeight),
          }}
          resizeMode="contain"
          accessibilityLabel="Fyngo mascot"
        />

        {showSparkle ? (
          <Image
            source={EMPTY_STATE_ASSETS.sparkle}
            style={{
              position: 'absolute',
              top: u(layout.sparkleOffsetTop),
              right: u(layout.sparkleOffsetRight),
              width: u(layout.sparkleWidth),
              height: u(layout.sparkleHeight),
            }}
            resizeMode="contain"
            accessibilityLabel=""
          />
        ) : null}

        <MascotBottomLineSvg
          width={u(layout.bottomLineWidth)}
          height={u(layout.bottomLineHeight)}
          style={{
            marginTop: -u(2),
          }}
        />
      </View>

      <Text
        style={{
          marginTop: u(12),
          width: u(318.18),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(22),
          lineHeight: u(28),
          color: '#000000',
          textAlign: 'center',
          paddingBottom: u(4),
        }}
        textBreakStrategy="simple"
      >
        {title}
      </Text>

      <Text
        style={{
          marginTop: u(12),
          width: u(265.74),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(16),
          lineHeight: u(24),
          color: '#000000',
          opacity: 0.7,
          textAlign: 'center',
          paddingBottom: u(8),
        }}
        numberOfLines={2}
        textBreakStrategy="simple"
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
  mascotWrap: {
    alignItems: 'center',
    position: 'relative',
  },
});
