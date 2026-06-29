import { useMemo, useRef } from 'react';
import { Animated } from 'react-native';

import { RATINGS_REVIEWS_LAYOUT } from '../figma/ratingsReviewsScreenAssets';

/** Collapsing header — same overlay model as Deals/Home. */
export function useRatingsReviewsStickyHeader(u: (n: number) => number) {
  const headerScrollY = useRef(new Animated.Value(0)).current;
  const layout = RATINGS_REVIEWS_LAYOUT;
  const titleClipSlack = u(4);
  const collapseHeight = u(
    layout.titleLineHeight +
      layout.subtitleMarginTop +
      layout.subtitleLineHeight +
      layout.subtitleMarginBottom,
  ) + titleClipSlack;
  const titleTrailingGap = u(layout.subtitleToHeroGap);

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

  const handleScroll = useRef(
    Animated.event([{ nativeEvent: { contentOffset: { y: headerScrollY } } }], {
      useNativeDriver: false,
    }),
  ).current;

  return useMemo(
    () => ({
      collapseHeight,
      titleTrailingGap,
      titleBlockTranslateY,
      titleBlockOpacity,
      titleClipHeight,
      titleBlockMarginBottom,
      handleScroll,
    }),
    [
      collapseHeight,
      handleScroll,
      titleBlockMarginBottom,
      titleBlockOpacity,
      titleBlockTranslateY,
      titleClipHeight,
      titleTrailingGap,
    ],
  );
}
