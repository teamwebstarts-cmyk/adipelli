import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Zap } from 'lucide-react-native';

import { LinearGradient } from 'expo-linear-gradient';

import InventoryEmptyIcon from '../../assets/images/inventory empty/inventory empty scree icon.svg';
import { FigmaEmptyBoxIcon } from '../../components/FigmaEmptyBoxIcon';

const INV_GREEN = '#083b30';
const INV_MUTED = '#9f9e9e';
const INV_TITLE = '#070606';

function u(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false as const } : {};

export type InventoryListEmptyVariant = 'empty' | 'filtered';

type Props = {
  sx: number;
  variant: InventoryListEmptyVariant;
  minHeight?: number;
  onAddProduct?: () => void;
  onQuickAdd?: () => void;
};

/**
 * Figma 438:3532 — empty inventory (no products).
 * Figma 438:3864 — no results (search / category / status filters).
 */
export function InventoryListEmptyState({
  sx,
  variant,
  minHeight,
  onAddProduct,
  onQuickAdd,
}: Props) {
  const iconSize = u(80, sx);
  const plusIconSize = u(20, sx);
  const maxW = u(320, sx);
  const isFiltered = variant === 'filtered';

  const addProductButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add product"
      onPress={onAddProduct}
      style={({ pressed }) => [
        styles.primaryBtn,
        {
          width: 220,
          height: 50,
          borderRadius: u(10, sx),
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <LinearGradient
        colors={['#ffc508', '#083b30']}
        start={{ x: -0.688, y: -1.703 }}
        end={{ x: 0.640, y: -0.685 }}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.btnInner}>
        <FigmaEmptyBoxIcon width={plusIconSize} height={plusIconSize} />
        <Text
          style={[
            styles.primaryBtnLabel,
            { fontSize: isFiltered ? u(16, sx) : u(14, sx), letterSpacing: isFiltered ? u(1, sx) : 0 },
          ]}
          {...androidNoFontPadding}
        >
          ADD PRODUCT
        </Text>
      </View>
    </Pressable>
  );

  const title = 'No Products Found';
  const subtitle = 'Get started by adding your first product to inventory';

  return (
    <View
      style={[
        styles.root,
        {
          minHeight,
          paddingVertical: u(80, sx),
          paddingHorizontal: u(24, sx),
        },
      ]}
    >
      <InventoryEmptyIcon width={iconSize} height={iconSize} />

      <Text
        style={[
          styles.title,
          {
            fontSize: u(22, sx),
            lineHeight: u(33, sx),
            marginTop: u(24, sx),
            maxWidth: u(248, sx),
          },
        ]}
        {...androidNoFontPadding}
      >
        {title}
      </Text>

      {subtitle ? (
        <Text
          style={[
            styles.subtitle,
            {
              fontSize: u(15, sx),
              lineHeight: u(20, sx),
              marginTop: u(8, sx),
              marginBottom: u(32, sx),
              maxWidth: u(286, sx),
            },
          ]}
          {...androidNoFontPadding}
        >
          {subtitle}
        </Text>
      ) : (
        <View style={{ height: u(32, sx) }} />
      )}

      <View style={{ alignItems: 'center', width: '100%' }}>
        {addProductButton}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  title: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: INV_TITLE,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    color: '#5a5a5a',
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    width: '100%',
    alignSelf: 'center',
  },
  primaryBtn: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    zIndex: 1,
  },
  primaryBtnLabel: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  outlineBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(8,59,48,0.17)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  outlineBtnLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: INV_GREEN,
    textTransform: 'uppercase',
  },
});
