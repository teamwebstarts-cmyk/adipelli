import { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export type KeyboardComposerInset = {
  isKeyboardVisible: boolean;
  keyboardHeight: number;
  /** Lift the composer above the IME (Android pan / non-resize). */
  composerBottom: number;
};

/**
 * Keeps the chat composer docked above the keyboard.
 * iOS: rely on parent KeyboardAvoidingView (composerBottom stays 0).
 * Android: when the window does not shrink (pan), lift by keyboard height.
 */
export function useKeyboardComposerInset(): KeyboardComposerInset {
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [composerBottom, setComposerBottom] = useState(0);
  const windowHeightRef = useRef(Dimensions.get('window').height);
  const keyboardOpenRef = useRef(false);

  useEffect(() => {
    const animate = () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    };

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const kbH = e.endCoordinates.height;
      const baselineH = windowHeightRef.current;
      keyboardOpenRef.current = true;
      animate();
      setKeyboardHeight(kbH);

      if (Platform.OS !== 'android') {
        setComposerBottom(0);
        return;
      }

      requestAnimationFrame(() => {
        const nextH = Dimensions.get('window').height;
        const windowShrunk = baselineH - nextH > 48;
        setComposerBottom(
          windowShrunk ? 0 : Math.max(0, kbH - insets.bottom),
        );
      });
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      keyboardOpenRef.current = false;
      animate();
      setKeyboardHeight(0);
      setComposerBottom(0);
      windowHeightRef.current = Dimensions.get('window').height;
    });

    const dimSub = Dimensions.addEventListener('change', ({ window }) => {
      if (!keyboardOpenRef.current) {
        windowHeightRef.current = window.height;
      }
    });

    return () => {
      showSub.remove();
      hideSub.remove();
      dimSub?.remove();
    };
  }, [insets.bottom]);

  return {
    isKeyboardVisible: keyboardHeight > 0,
    keyboardHeight,
    composerBottom,
  };
}

/** Tracks keyboard open state — used for footer safe-area padding only. */
export function useKeyboardVisible() {
  return useKeyboardComposerInset().isKeyboardVisible;
}
