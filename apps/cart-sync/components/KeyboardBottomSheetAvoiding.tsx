import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useModalKeyboardInset } from '../hooks/useModalKeyboardInset';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** When false, keyboard inset tracking is disabled (e.g. modal hidden). */
  enabled?: boolean;
};

/**
 * Lifts bottom-sheet modals above the keyboard. Works in Expo Go and production builds.
 */
export function KeyboardBottomSheetAvoiding({ children, style, enabled = true }: Props) {
  const { keyboardBottomOffset } = useModalKeyboardInset(enabled);

  return (
    <KeyboardAvoidingView
      style={[styles.root, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
      pointerEvents="box-none"
    >
      <View style={{ marginBottom: keyboardBottomOffset }} pointerEvents="box-none">
        {children}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
    justifyContent: 'flex-end',
  },
});
