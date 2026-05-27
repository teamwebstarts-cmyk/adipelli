import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Clock } from 'lucide-react-native';
import { CS_FIGMA } from '../coffeeStreakFigmaTheme';

/** Figma 101:13467 — "Configured" pill on Receipt Names card. */
export function ConfiguredBadgeSvg(props: { size?: number; sx?: number }) {
  const iconSize = props.size ?? 13;
  return (
    <View style={styles.badge}>
      <Clock size={iconSize} color={CS_FIGMA.liveText} strokeWidth={2.2} />
      <Text style={styles.label}>Configured</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: CS_FIGMA.configuredBadgeBg,
    borderWidth: 1,
    borderColor: CS_FIGMA.configuredBadgeBorder,
  },
  label: {
    fontFamily: 'Parkinsans_600SemiBold',
    fontSize: 12,
    color: CS_FIGMA.liveText,
    letterSpacing: 0.1,
    textTransform: 'capitalize',
  },
});
