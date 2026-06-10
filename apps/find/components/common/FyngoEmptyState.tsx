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

import MascotBottomLineSvg from '@/assets/icons/common/mascot-bottom-line.svg';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  EMPTY_STATE_ASSETS,
  SEARCH_EMPTY_COPY,
  SEARCH_EMPTY_LAYOUT,
} from './emptyStateAssets';

export type FyngoEmptyStateProps = {
  u: (n: number) => number;
  title?: string;
  query?: string;
  description?: string;
  mascotSource?: ImageSourcePropType;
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
    const term = query.trim();
    if (term) {
      return `${SEARCH_EMPTY_COPY.descriptionPrefix}"${term}"${SEARCH_EMPTY_COPY.descriptionSuffix}`;
    }
    return 'Try different keywords or check your spelling.';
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
          style={{ marginTop: -u(2) }}
        />
      </View>

      <Text
        style={{
          marginTop: u(12),
          width: u(318.18),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.emptyTitleSize),
          lineHeight: u(layout.emptyTitleLineHeight),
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
          maxWidth: u(layout.emptyDescMaxWidth),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.emptyDescSize),
          lineHeight: u(layout.emptyDescLineHeight),
          color: '#000000',
          opacity: 0.7,
          textAlign: 'center',
          paddingBottom: u(8),
        }}
        numberOfLines={3}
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
