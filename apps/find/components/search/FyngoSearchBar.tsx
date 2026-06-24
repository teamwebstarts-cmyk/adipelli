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
import Svg, { Path } from 'react-native-svg';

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
  hideScanner?: boolean;
  style?: StyleProp<ViewStyle>;
  hideShadow?: boolean;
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
  hideScanner = false,
  style,
  hideShadow = false,
}: FyngoSearchBarProps) {
  const L = SEARCH_BAR_LAYOUT;
  const SearchIcon = SEARCH_BAR_ICONS.search;
  const ScannerIcon = SEARCH_BAR_ICONS.scanner;
  const isPressable = Boolean(onPress) && !onChangeText;
  const hasScanner = Boolean(onScannerPress);

  const showClearButton = value.length > 0;
  const showScannerIcon = !showClearButton && hasScanner && !hideScanner;
  const hasRightIcon = showClearButton || showScannerIcon;

  const shellHeight = u(L.height);
  const shellRadius = u(L.radius);
  const shellWidth = width != null ? u(width) : ('100%' as const);

  const containerStyle: StyleProp<ViewStyle> = [
    {
      width: shellWidth,
      height: shellHeight,
      marginBottom: u(marginBottom),
      position: 'relative',
      overflow: 'visible',
    },
    style,
  ];

  const shadowStyle = [
    styles.shadowLayer,
    SEARCH_BAR_SHADOW,
    {
      borderRadius: shellRadius,
      top: u(10),
      left: u(10),
      right: u(10),
      bottom: u(10),
    },
  ];

  const shellStyle = [
    styles.shell,
    {
      height: shellHeight,
      borderRadius: shellRadius,
    },
  ];

  const icon = (
    <View style={[styles.iconSlot, { left: u(L.iconPadLeft) }]}>
      <SearchIcon width={u(L.iconSize)} height={u(L.iconSize)} />
    </View>
  );

  const renderContent = () => {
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
              right: u(hasRightIcon ? L.scannerPadRight + L.scannerWidth + 8 : L.textPadRight),
              fontSize: u(L.placeholderSize),
              lineHeight: u(20),
            },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
        {showClearButton ? (
          <Pressable
            onPress={() => onChangeText?.('')}
            accessibilityRole="button"
            accessibilityLabel="Clear search text"
            hitSlop={8}
            style={[
              styles.scannerHit,
              {
                right: u(L.scannerPadRight),
                width: u(L.scannerWidth),
              },
            ]}
          >
            <Svg width={u(20)} height={u(20)} viewBox="0 0 24 24" fill="none">
              <Path
                d="M18 6L6 18M6 6L18 18"
                stroke="#888888"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        ) : showScannerIcon ? (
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
  };

  return (
    <View style={containerStyle}>
      {!hideShadow && <View style={shadowStyle} />}
      {renderContent()}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: SEARCH_BAR_LAYOUT.borderWidth,
    borderColor: SEARCH_BAR_LAYOUT.borderColor,
    backgroundColor: SEARCH_BAR_LAYOUT.background,
    zIndex: 1,
  },
  shadowLayer: {
    position: 'absolute',
    backgroundColor: SEARCH_BAR_LAYOUT.background,
    zIndex: 0,
  },
  pressed: {
    opacity: 0.92,
  },
  iconSlot: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    zIndex: 2,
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
    zIndex: 2,
  },
});
