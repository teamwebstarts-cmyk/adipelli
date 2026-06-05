import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  SEARCH_BAR_DEFAULT_PLACEHOLDER,
  SEARCH_BAR_ICONS,
  SEARCH_BAR_LAYOUT,
  SEARCH_BAR_SHADOW,
} from './searchBarAssets';

export type FyngoSearchBarProps = {
  u: (n: number) => number;
  /** Figma width in px; omit to stretch to parent. */
  width?: number;
  marginBottom?: number;
  placeholder?: string;
  /** Read-only tap target (e.g. Home → opens Search screen). */
  onPress?: () => void;
  /** Editable field */
  value?: string;
  onChangeText?: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  autoFocus?: boolean;
  /** Search screen scanner affordance */
  onScannerPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function FyngoSearchBar({
  u,
  width,
  marginBottom = 0,
  placeholder = SEARCH_BAR_DEFAULT_PLACEHOLDER,
  onPress,
  value = '',
  onChangeText,
  onFocus,
  onBlur,
  autoFocus,
  onScannerPress,
  style,
}: FyngoSearchBarProps) {
  const L = SEARCH_BAR_LAYOUT;
  const SearchIcon = SEARCH_BAR_ICONS.search;
  const ScannerIcon = SEARCH_BAR_ICONS.scanner;
  const isPressable = Boolean(onPress) && !onChangeText;
  const hasScanner = Boolean(onScannerPress);

  const shellStyle = [
    styles.shell,
    SEARCH_BAR_SHADOW,
    {
      height: u(L.height),
      borderRadius: u(L.radius),
      marginBottom: u(marginBottom),
      ...(width != null ? { width: u(width) } : { alignSelf: 'stretch' as const }),
    },
    style,
  ];

  const icon = (
    <View style={[styles.iconSlot, { left: u(L.iconPadLeft) }]}>
      <SearchIcon width={u(L.iconSize)} height={u(L.iconSize)} />
    </View>
  );

  if (isPressable) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Search stores and products"
        style={({ pressed }) => [shellStyle, pressed && styles.pressed]}
      >
        {icon}
        <Text
          style={[
            styles.placeholder,
            {
              left: u(L.textPadLeft),
              right: u(L.textPadRight),
              fontSize: u(L.placeholderSize),
              lineHeight: u(20),
            },
          ]}
          numberOfLines={1}
        >
          {placeholder}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={shellStyle}>
      {icon}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={placeholder}
        placeholderTextColor={L.placeholderColor}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        clearButtonMode={Platform.OS === 'ios' ? 'while-editing' : undefined}
        style={[
          styles.input,
          {
            left: u(L.textPadLeft),
            right: u(hasScanner ? L.scannerPadRight + L.scannerWidth + 8 : L.textPadRight),
            fontSize: u(L.placeholderSize),
            lineHeight: u(20),
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      />
      {hasScanner ? (
        <Pressable
          onPress={onScannerPress}
          accessibilityRole="button"
          accessibilityLabel="Scan barcode"
          hitSlop={8}
          style={[
            styles.scannerHit,
            {
              right: u(L.scannerPadRight),
              width: u(L.scannerWidth),
            },
          ]}
        >
          <ScannerIcon width={u(L.scannerWidth)} height={u(L.scannerHeight)} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderWidth: SEARCH_BAR_LAYOUT.borderWidth,
    borderColor: SEARCH_BAR_LAYOUT.borderColor,
    backgroundColor: SEARCH_BAR_LAYOUT.background,
  },
  pressed: {
    opacity: 0.92,
  },
  iconSlot: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  placeholder: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    fontFamily: FIGMA_FONT.regular,
    color: SEARCH_BAR_LAYOUT.placeholderColor,
    textTransform: 'lowercase',
    textAlignVertical: 'center',
  },
  input: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    fontFamily: FIGMA_FONT.regular,
    color: SEARCH_BAR_LAYOUT.textColor,
    paddingVertical: 0,
  },
  scannerHit: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
