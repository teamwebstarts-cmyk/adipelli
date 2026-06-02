import React, { useEffect, useRef, useCallback } from 'react';
import { StyleSheet, Animated, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FigmaToastContent } from './FigmaToastContent';
import {
  FIGMA_TOAST_REF_W,
  parseFigmaToastCopy,
  type FigmaToastVariant,
  uFigmaToast,
} from '../constants/figmaToastTheme';

export type FigmaToastType = FigmaToastVariant;

export type FigmaToastProps = {
  visible: boolean;
  title?: string;
  message: string;
  type?: FigmaToastType;
  duration?: number;
  onHide: () => void;
};

export default function FigmaToast({
  visible,
  title,
  message,
  type = 'info',
  duration = 3000,
  onHide,
}: FigmaToastProps) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_TOAST_REF_W;
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const maxMessageLen = 120;
  const safeMessage = message.length > maxMessageLen ? message.substring(0, maxMessageLen) + '...' : message;
  const { title: resolvedTitle, body } = parseFigmaToastCopy(safeMessage, title);
  const toastW = Math.min(uFigmaToast(385, sx), screenW - uFigmaToast(32, sx));

  const hideToast = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -120,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => onHide());
  }, [onHide, opacity, translateY]);

  useEffect(() => {
    if (!visible) {
      translateY.setValue(-120);
      opacity.setValue(0);
      return;
    }

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(hideToast, duration);
    return () => clearTimeout(timer);
  }, [visible, duration, hideToast, opacity, translateY]);

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.container,
        {
          top: insets.top + uFigmaToast(12, sx),
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <FigmaToastContent
        title={resolvedTitle}
        body={body}
        type={type}
        scale={sx}
        width={toastW}
        onDismiss={hideToast}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
});
