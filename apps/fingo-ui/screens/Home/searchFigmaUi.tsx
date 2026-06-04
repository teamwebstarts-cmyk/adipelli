import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { EMPTY_STATE_ICONS, SEARCH_EMPTY_LAYOUT } from '@/components/common/emptyStateAssets';

type ScaleProps = { u: (n: number) => number };

export function SearchScreenBar({
  u,
  value,
  onChangeText,
  onScannerPress,
  autoFocus,
}: ScaleProps & {
  value: string;
  onChangeText: (text: string) => void;
  onScannerPress?: () => void;
  autoFocus?: boolean;
}) {
  const L = SEARCH_EMPTY_LAYOUT;
  const SearchIcon = EMPTY_STATE_ICONS.search;
  const ScannerIcon = EMPTY_STATE_ICONS.scanner;

  return (
    <View
      style={[
        styles.bar,
        {
          width: u(L.contentWidth),
          height: u(L.searchBarHeight),
          borderRadius: u(L.searchBarRadius),
          borderColor: L.searchBarBorder,
          paddingLeft: u(L.searchIconPadLeft),
          paddingRight: u(L.searchScannerPadRight),
        },
      ]}
    >
      <SearchIcon width={u(20)} height={u(20)} />

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="search for store, products..."
        placeholderTextColor="#c7c7c7"
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        style={[
          styles.input,
          {
            flex: 1,
            marginLeft: u(12),
            marginRight: u(12),
            fontSize: u(16),
            lineHeight: u(20),
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      />

      {onScannerPress && (
        <Pressable
          onPress={onScannerPress}
          accessibilityRole="button"
          accessibilityLabel="Scan barcode"
          style={styles.scannerHit}
          hitSlop={8}
        >
          <ScannerIcon width={u(31)} height={u(23)} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    fontFamily: FIGMA_FONT.medium,
    color: '#191818',
    paddingVertical: 0,
  },
  scannerHit: {
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
