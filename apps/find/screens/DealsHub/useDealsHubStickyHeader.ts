import { useCallback, useMemo, useRef } from 'react';
import { Animated } from 'react-native';

import { DEALS_LAYOUT } from './dealsScreenFyngoAssets';

type DealsHubTab = 'store' | 'forYou';

/**
 * Shared collapsing Deals header for Store Deals + For You.
 * ponytail: one headerScrollY drives both tabs — tab switch must not reset collapse.
 */
export function useDealsHubStickyHeader(u: (n: number) => number) {
  const headerScrollY = useRef(new Animated.Value(0)).current;
  const headerScrollYRef = useRef(0);
  const activeTabRef = useRef<DealsHubTab>('store');
  const collapseHeight = u(DEALS_LAYOUT.titleSize + 4 + 24 + 16 + 16);
  const titleTrailingGap = u(16);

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
    outputRange: [titleTrailingGap, 0],
    extrapolate: 'clamp',
  });

  const setActiveTab = useCallback((next: DealsHubTab) => {
    activeTabRef.current = next;
  }, []);

  return useMemo(
    () => ({
      headerScrollY,
      headerScrollYRef,
      collapseHeight,
      titleTrailingGap,
      titleBlockTranslateY,
      titleBlockOpacity,
      titleClipHeight,
      titleBlockMarginBottom,
      setActiveTab,
    }),
    [
      collapseHeight,
      headerScrollY,
      setActiveTab,
      titleBlockMarginBottom,
      titleBlockOpacity,
      titleBlockTranslateY,
      titleClipHeight,
      titleTrailingGap,
    ],
  );
}
