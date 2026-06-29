import { useCallback, useEffect, useRef } from 'react';
import { Keyboard, Platform, type TextInput } from 'react-native';

/** Re-open Android IME when back hid keyboard but TextInput still holds focus. */
export function reopenKeyboardIfNeeded(
  input: TextInput | null,
  isFocused: boolean,
  keyboardVisible: boolean,
) {
  if (!input || Platform.OS !== 'android') return;
  if (isFocused && !keyboardVisible) {
    input.blur();
    setTimeout(() => input.focus(), 16);
  }
}

/** Shared focus helpers for editable search fields (FyngoSearchBar, Smart Basket, etc.). */
export function useEditableSearchFocus() {
  const inputRef = useRef<TextInput>(null);
  const isFocusedRef = useRef(false);
  const keyboardVisibleRef = useRef(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => {
      keyboardVisibleRef.current = true;
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      keyboardVisibleRef.current = false;
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const onFocus = useCallback((extra?: () => void) => {
    isFocusedRef.current = true;
    extra?.();
  }, []);

  const onBlur = useCallback((extra?: () => void) => {
    isFocusedRef.current = false;
    extra?.();
  }, []);

  const onPressIn = useCallback(() => {
    reopenKeyboardIfNeeded(inputRef.current, isFocusedRef.current, keyboardVisibleRef.current);
    if (!isFocusedRef.current) {
      inputRef.current?.focus();
    }
  }, []);

  const focusInput = useCallback(() => {
    reopenKeyboardIfNeeded(inputRef.current, isFocusedRef.current, keyboardVisibleRef.current);
    inputRef.current?.focus();
  }, []);

  return { inputRef, onFocus, onBlur, onPressIn, focusInput };
}
