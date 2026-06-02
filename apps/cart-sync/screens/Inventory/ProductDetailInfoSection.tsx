import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { productDetailU as u } from './productDetailsShared';

type Props = {
  sx: number;
  brand: string;
  category: string;
  upc: string;
  ingredients?: string;
};

function Hairline() {
  const thickness = Math.max(StyleSheet.hairlineWidth * 2, 1);
  return (
    <View
      accessible={false}
      pointerEvents="none"
      style={{ alignSelf: 'stretch', height: thickness, backgroundColor: '#e9e9e9' }}
    />
  );
}

function InfoRow({ label, value, sx }: { label: string; value: string; sx: number }) {
  const androidNoFontPadding = Platform.OS === 'android' ? { includeFontPadding: false } : {};
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        paddingVertical: u(14, sx),
      }}
    >
      <Text
        style={[styles.infoLabel, { fontSize: u(16, sx), lineHeight: u(22, sx), flex: 1, marginRight: u(12, sx) }]}
        {...androidNoFontPadding}
      >
        {label}
      </Text>
      <Text
        style={[styles.infoValue, { fontSize: u(16, sx), lineHeight: u(22, sx), textAlign: 'right', flex: 2, flexShrink: 1 }]}
        {...androidNoFontPadding}
      >
        {value}
      </Text>
    </View>
  );
}

export function ProductDetailInfoSection({ sx, brand, category, upc, ingredients }: Props) {
  return (
    <View style={{ marginTop: u(28, sx) }}>
      <Text style={[styles.sectionTitle, { fontSize: u(18, sx), lineHeight: u(28, sx) }]}>
        Product Information
      </Text>
      <View style={{ marginTop: u(18, sx) }}>
        <InfoRow label="Brand" value={brand} sx={sx} />
        <Hairline />
        <InfoRow label="Category" value={category} sx={sx} />
        <Hairline />
        {ingredients && ingredients !== '—' && ingredients.trim().length > 0 ? (
          <>
            <InfoRow label="Ingredients" value={ingredients} sx={sx} />
            <Hairline />
          </>
        ) : null}
        <InfoRow label="UPC" value={upc} sx={sx} />
        <Hairline />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: '#070606',
  },
  infoLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#070606',
  },
  infoValue: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#070606',
  },
});
