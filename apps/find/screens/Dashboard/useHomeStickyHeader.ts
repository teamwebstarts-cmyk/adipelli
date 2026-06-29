import { useMemo, useRef } from 'react';
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

/** Collapsing Home header — absolute overlay; scroll uses a fixed spacer (no flex resize). */
export function useHomeStickyHeader(
  u: (n: number) => number,
  onScrollExtra?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void,
) {
  const headerScrollY = useRef(new Animated.Value(0)).current;
  const greetingLineH = u(20 + 8);
  const headlineLineH = u(35 * 2 + 16);
  const collapseHeight = greetingLineH + headlineLineH;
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
  const foxOpacity = headerScrollY.interpolate({
    inputRange: [0, collapseHeight * 0.35, collapseHeight],
    outputRange: [1, 0.4, 0],
    extrapolate: 'clamp',
  });

  const onScrollExtraRef = useRef(onScrollExtra);
  onScrollExtraRef.current = onScrollExtra;

  // Layout props (height, marginBottom, paddingTop) require JS-thread Animated.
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
      titleTrailingGap,
      titleBlockTranslateY,
      titleBlockOpacity,
      titleClipHeight,
      titleBlockMarginBottom,
      foxOpacity,
      handleScroll,
    }),
    [
      collapseHeight,
      foxOpacity,
      handleScroll,
      titleBlockMarginBottom,
      titleBlockOpacity,
      titleBlockTranslateY,
      titleClipHeight,
      titleTrailingGap,
    ],
  );
}
