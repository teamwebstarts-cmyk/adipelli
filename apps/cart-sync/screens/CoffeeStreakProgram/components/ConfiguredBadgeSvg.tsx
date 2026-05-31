import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Clock } from 'lucide-react-native';
import { CS_FIGMA, csU } from '../coffeeStreakFigmaTheme';

/** Figma 101:13467 — "Configured" badge on Receipt Names card header (top-right). */
export function ConfiguredBadgeSvg({ sx = 1 }: { sx?: number }) {
  const iconSize = csU(12, sx);
  return (
    <View
      style={[
        styles.badge,
        {
          gap: csU(4, sx),
          paddingHorizontal: csU(10, sx),
          paddingVertical: csU(5, sx),
          borderRadius: csU(8, sx),
        },
      ]}
    >
      <Clock size={iconSize} color={CS_FIGMA.configuredBadgeText} strokeWidth={2.2} />
      <Text style={[styles.label, { fontSize: csU(12, sx), lineHeight: csU(16, sx) }]}>
        Configured
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CS_FIGMA.configuredBadgeBg,
  },
  label: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: CS_FIGMA.configuredBadgeText,
  },
});
