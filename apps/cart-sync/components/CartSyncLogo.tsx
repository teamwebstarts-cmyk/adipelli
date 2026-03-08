import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

interface Props {
  iconSize?: number;
  titleSize?: number;
  tagSize?: number;
  showTagline?: boolean;
}

function StoreIcon({ size = 62 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Awning */}
      <Path
        d="M10 35 Q10 20 50 20 Q90 20 90 35 L85 45 Q75 50 65 45 Q55 50 50 45 Q45 50 35 45 Q25 50 15 45 Z"
        fill="#1F4D4A"
      />
      {/* Awning stripes */}
      <Path
        d="M20 25 Q20 22 50 22 Q80 22 80 25 L78 35 Q70 38 62 35 Q54 38 50 35 Q46 38 38 35 Q30 38 22 35 Z"
        fill="#C75050"
      />
      <Path d="M30 27 L32 33" stroke="#F5F5F5" strokeWidth="3" strokeLinecap="round" />
      <Path d="M50 27 L50 33" stroke="#F5F5F5" strokeWidth="3" strokeLinecap="round" />
      <Path d="M70 27 L68 33" stroke="#F5F5F5" strokeWidth="3" strokeLinecap="round" />
      {/* Store body */}
      <Rect x="20" y="45" width="60" height="40" rx="3" fill="#1F4D4A" />
      {/* Window frame */}
      <Rect x="28" y="52" width="44" height="28" rx="2" fill="#E8F4F3" />
      {/* Products */}
      <Rect x="34" y="58" width="8" height="18" rx="4" fill="#1F4D4A" />
      <Rect x="46" y="62" width="8" height="14" rx="4" fill="#E5A33B" />
      <Rect x="58" y="56" width="8" height="20" rx="4" fill="#C75050" />
    </Svg>
  );
}

export default function CartSyncLogo({
  iconSize = 62,
  titleSize = 44,
  tagSize = 13,
  showTagline = true,
}: Props) {
  const circleSize = iconSize + 28;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconBg,
          {
            width: circleSize,
            height: circleSize,
            borderRadius: circleSize / 2,
          },
        ]}
      >
        <StoreIcon size={iconSize} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  iconBg: {
    backgroundColor: '#F0FAF9',
    borderWidth: 1.5,
    borderColor: '#C8E8E5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1F4D4A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 14,
  },
  title: {
    fontWeight: '800',
    color: '#4ade80',
    letterSpacing: -1,
  },
  tagline: {
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
    marginTop: 3,
    letterSpacing: 0.5,
  },
});
