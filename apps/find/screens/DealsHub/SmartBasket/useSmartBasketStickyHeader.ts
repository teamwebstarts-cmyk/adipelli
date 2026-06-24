import { useCallback, useRef } from 'react';
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { SMART_BASKET_LAYOUT } from './smartBasketAssets';

/** Collapsing title/subtitle + pinned search row (DealsHub-style). */
export function useSmartBasketStickyHeader(u: (n: number) => number) {
  const headerScrollY = useRef(new Animated.Value(0)).current;
  const collapseHeight = u(
    SMART_BASKET_LAYOUT.titleSize + 4 + SMART_BASKET_LAYOUT.subtitleLineHeight + 16,
  );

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

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      headerScrollY.setValue(event.nativeEvent.contentOffset.y);
    },
    [headerScrollY],
  );

  return { handleScroll, collapseHeight, titleBlockTranslateY, titleBlockOpacity };
}
