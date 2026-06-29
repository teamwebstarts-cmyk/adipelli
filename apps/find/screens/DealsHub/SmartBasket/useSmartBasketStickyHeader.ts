import { useMemo, useRef } from 'react';
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { SMART_BASKET_LAYOUT } from './smartBasketAssets';

/** Collapsing title/subtitle + pinned search row — absolute overlay layout. */
export function useSmartBasketStickyHeader(
  u: (n: number) => number,
  titleTrailingGap = 16,
  onScrollExtra?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void,
) {
  const headerScrollY = useRef(new Animated.Value(0)).current;
  const collapseHeight = u(
    SMART_BASKET_LAYOUT.titleSize + 4 + SMART_BASKET_LAYOUT.subtitleLineHeight + 16,
  );
  const trailingGapPx = u(titleTrailingGap);

  const titleBlockTranslateY = headerScrollY.interpolate({
    inputRange: [0, collapseHeight],
    outputRange: [0, -collapseHeight],
    extrapolate: 'clamp',
  });
  const titleBlockOpacity = headerScrollY.interpolate({
    inputRange: [0, collapseHeight * 0.55, collapseHeight],
    outputRange: [1, 0.35, 0],
    extrapolate: 'clamp',
  });
  const titleClipHeight = headerScrollY.interpolate({
    inputRange: [0, collapseHeight],
    outputRange: [collapseHeight, 0],
    extrapolate: 'clamp',
  });
  const titleBlockMarginBottom = headerScrollY.interpolate({
    inputRange: [0, collapseHeight],
    outputRange: [trailingGapPx, 0],
    extrapolate: 'clamp',
  });

  const onScrollExtraRef = useRef(onScrollExtra);
  onScrollExtraRef.current = onScrollExtra;

  const handleScroll = useRef(
    Animated.event([{ nativeEvent: { contentOffset: { y: headerScrollY } } }], {
      useNativeDriver: false,
      listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        onScrollExtraRef.current?.(event);
      },
    }),
  ).current;

  return useMemo(
    () => ({
      collapseHeight,
      titleTrailingGap: trailingGapPx,
      handleScroll,
      titleBlockTranslateY,
      titleBlockOpacity,
      titleClipHeight,
      titleBlockMarginBottom,
    }),
    [
      collapseHeight,
      handleScroll,
      titleBlockMarginBottom,
      titleBlockOpacity,
      titleBlockTranslateY,
      titleClipHeight,
      trailingGapPx,
    ],
  );
}
