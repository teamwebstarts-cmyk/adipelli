import { useCallback, useMemo, useRef } from 'react';
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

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
  const collapseHeight = u(DEALS_LAYOUT.titleSize + 4 + 24 + 16);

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
    outputRange: [u(16), 0],
    extrapolate: 'clamp',
  });

  const driveHeaderFromScroll = useCallback(
    (y: number) => {
      headerScrollYRef.current = y;
      headerScrollY.setValue(y);
    },
    [headerScrollY],
  );

  const handleStoreScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (activeTabRef.current !== 'store') return;
      driveHeaderFromScroll(event.nativeEvent.contentOffset.y);
    },
    [driveHeaderFromScroll],
  );

  const handleForYouScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (activeTabRef.current !== 'forYou') return;
      driveHeaderFromScroll(event.nativeEvent.contentOffset.y);
    },
    [driveHeaderFromScroll],
  );

  const setActiveTab = useCallback((next: DealsHubTab) => {
    activeTabRef.current = next;
  }, []);

  return useMemo(
    () => ({
      headerScrollYRef,
      collapseHeight,
      titleBlockTranslateY,
      titleBlockOpacity,
      titleClipHeight,
      titleBlockMarginBottom,
      handleStoreScroll,
      handleForYouScroll,
      setActiveTab,
    }),
    [
      collapseHeight,
      handleForYouScroll,
      handleStoreScroll,
      setActiveTab,
      titleBlockMarginBottom,
      titleBlockOpacity,
      titleBlockTranslateY,
      titleClipHeight,
    ],
  );
}
