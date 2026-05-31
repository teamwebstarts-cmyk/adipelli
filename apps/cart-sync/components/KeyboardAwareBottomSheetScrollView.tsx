import React from 'react';
import { Platform } from 'react-native';
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewProps,
} from 'react-native-keyboard-aware-scroll-view';

type Props = KeyboardAwareScrollViewProps;

/**
 * Scroll container for bottom sheets with text fields — auto-scrolls focused inputs
 * above the keyboard. Compatible with Expo Go and production builds.
 */
export function KeyboardAwareBottomSheetScrollView({
  keyboardShouldPersistTaps = 'handled',
  keyboardDismissMode = Platform.OS === 'ios' ? 'interactive' : 'on-drag',
  showsVerticalScrollIndicator = false,
  bounces = false,
  enableOnAndroid = true,
  enableAutomaticScroll = true,
  extraScrollHeight = Platform.OS === 'android' ? 48 : 24,
  extraHeight = Platform.OS === 'android' ? 64 : 32,
  nestedScrollEnabled = Platform.OS === 'android',
  ...rest
}: Props) {
  return (
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      keyboardDismissMode={keyboardDismissMode}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
      bounces={bounces}
      enableOnAndroid={enableOnAndroid}
      enableAutomaticScroll={enableAutomaticScroll}
      extraScrollHeight={extraScrollHeight}
      extraHeight={extraHeight}
      nestedScrollEnabled={nestedScrollEnabled}
      {...rest}
    />
  );
}
