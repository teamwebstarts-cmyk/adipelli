import React from 'react';
import {
  Platform,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { EMPTY_STATE_ICONS, TOP_DEALS_SEARCH_BAR } from '@/components/common/emptyStateAssets';
import { FIGMA_FONT } from '@/theme/fonts';
import { HOME_CARD_SHADOW } from './homeFigmaUi';

type ScaleProps = { u: (n: number) => number; sx: number };

export function TopDealsSearchBar({
  u,
  sx,
  value,
  onChangeText,
  onFocus,
  width,
  marginBottom = 14.79,
  placeholder,
}: ScaleProps & {
  value: string;
  onChangeText: (text: string) => void;
  onFocus?: () => void;
  width: number;
  marginBottom?: number;
  placeholder: string;
}) {
  const bar = TOP_DEALS_SEARCH_BAR;
  const SearchIcon = EMPTY_STATE_ICONS.search;

  return (
    <View
      style={[
        styles.bar,
        HOME_CARD_SHADOW,
        {
          width: u(width),
          height: u(bar.height),
          borderRadius: u(bar.radius),
          borderColor: bar.borderColor,
          backgroundColor: bar.backgroundColor,
          marginBottom: u(marginBottom),
        },
      ]}
    >
      <View style={[styles.iconSlot, { left: u(bar.iconPadLeft) }]}>
        <SearchIcon width={u(20)} height={u(20)} />
      </View>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        placeholder={placeholder}
        placeholderTextColor={bar.placeholderColor}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        style={[
          styles.input,
          {
            left: u(bar.textPadLeft),
            right: u(16),
            fontSize: u(16),
            lineHeight: u(20),
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconSlot: {
    position: 'absolute',
    justifyContent: 'center',
    height: '100%',
  },
  input: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    fontFamily: FIGMA_FONT.regular,
    color: TOP_DEALS_SEARCH_BAR.textColor,
    paddingVertical: 0,
  },
});
