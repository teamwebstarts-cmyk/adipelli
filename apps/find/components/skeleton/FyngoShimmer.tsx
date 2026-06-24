import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const SHIMMER_COLORS = ['#f0f0f0', '#fafafa', '#f5f5f5', '#fafafa', '#f0f0f0'] as const;

type FyngoShimmerBoneProps = {
  width: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  /** Warm peach tones for category chips; default is neutral grey. */
  tone?: 'default' | 'warm';
};

const SHIMMER_WARM = ['#f5e6d8', '#fdf5ee', '#f9ebe0', '#fdf5ee', '#f5e6d8'] as const;

/** Single shimmer placeholder block with animated gradient sweep. */
export function FyngoShimmerBone({
  width,
  height,
  borderRadius = 8,
  style,
  tone = 'default',
}: FyngoShimmerBoneProps) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-120, 120],
  });

  return (
    <View
      style={[
        styles.bone,
        {
          width,
          height,
          borderRadius,
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [{ translateX }],
          },
        ]}
      >
        <LinearGradient
          colors={tone === 'warm' ? [...SHIMMER_WARM] : [...SHIMMER_COLORS]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bone: {
    backgroundColor: '#ececec',
    overflow: 'hidden',
  },
});
