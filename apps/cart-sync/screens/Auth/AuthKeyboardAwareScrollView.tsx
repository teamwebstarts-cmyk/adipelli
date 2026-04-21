import React from "react";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import type { ScrollViewProps } from "react-native";
import { Platform, StyleSheet } from "react-native";
import { styles } from "./styles";

/**
 * Auth screens: plain ScrollView + keyboard often does not scroll when the IME is open
 * (especially on Android with edge-to-edge / resize). This component enables the library’s
 * keyboard-aware behavior on both platforms.
 */
export function AuthKeyboardAwareScrollView({
  style,
  contentContainerStyle,
  children,
  ...rest
}: ScrollViewProps) {
  return (
    <KeyboardAwareScrollView
      style={[sheet.scroll, style]}
      contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
      enableOnAndroid
      enableAutomaticScroll
      extraHeight={120}
      extraScrollHeight={Platform.OS === "android" ? 64 : 32}
      keyboardOpeningTime={Platform.OS === "ios" ? 250 : 0}
      keyboardShouldPersistTaps="always"
      keyboardDismissMode="none"
      showsVerticalScrollIndicator={false}
      nestedScrollEnabled
      automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
      contentInsetAdjustmentBehavior={Platform.OS === "ios" ? "automatic" : undefined}
      {...rest}
    >
      {children}
    </KeyboardAwareScrollView>
  );
}

const sheet = StyleSheet.create({
  scroll: {
    flex: 1,
  },
});
