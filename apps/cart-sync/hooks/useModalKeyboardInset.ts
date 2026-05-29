import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function useModalKeyboardInset(enabled: boolean) {
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setKeyboardHeight(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      const next = e.endCoordinates.height;
      // Android suggestion bar toggles can fire repeated show events with tiny deltas — ignore jitter.
      setKeyboardHeight((prev) => (Math.abs(prev - next) < 6 ? prev : next));
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
      setKeyboardHeight(0);
    };
  }, [enabled]);

  const isKeyboardOpen = keyboardHeight > 0;
  const keyboardBottomOffset = isKeyboardOpen
    ? Platform.OS === 'ios'
      ? Math.max(0, keyboardHeight - insets.bottom)
      : keyboardHeight
    : 0;

  return { keyboardHeight, keyboardBottomOffset, isKeyboardOpen };
}
