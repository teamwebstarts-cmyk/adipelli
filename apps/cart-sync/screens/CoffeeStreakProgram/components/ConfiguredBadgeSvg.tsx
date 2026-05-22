import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Clock } from 'lucide-react-native';

/**
 * "Configured" badge — shown on the Receipt Names card when aliases are saved.
 * Matches the reference design: green border, clock icon, dark text.
 */
export function ConfiguredBadgeSvg(props: { size?: number }) {
  const iconSize = props.size ?? 13;
  return (
    <View style={styles.badge}>
      <Clock size={iconSize} color="#083B30" strokeWidth={2.2} />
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
    backgroundColor: 'rgba(4, 193, 41, 0.06)',
  },
  label: {
    fontFamily: 'Parkinsans_600SemiBold',
    fontSize: 12,
    color: '#083B30',
    letterSpacing: 0.1,
  },
});
