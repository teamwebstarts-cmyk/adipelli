import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';

interface Props {
  iconSize?: number;
  titleSize?: number;
  tagSize?: number;
  showTagline?: boolean;
}

export default function CartSyncLogo({
  iconSize = 62,
  titleSize = 44,
  tagSize = 13,
  showTagline = true,
}: Props) {
  const circleSize = iconSize + 28;
  const imageSize = circleSize * 1.5;

  return (
    <View style={styles.container}>
      {/* Shadow wrapper — overflow:hidden clips shadows on Android, so shadow goes here */}
      <View
        style={[
          styles.shadowRing,
          {
            width: circleSize + 4,
            height: circleSize + 4,
            borderRadius: (circleSize + 4) / 2,
          },
        ]}
      >
        {/* Clipped circle */}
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
          <Image
            source={require('../assets/link-stores-store-icon.png')}
            style={{ width: imageSize, height: imageSize }}
            resizeMode="contain"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  shadowRing: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FAF9',
    shadowColor: '#1F4D4A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 10,
    marginBottom: 14,
  },
  iconBg: {
    backgroundColor: '#F0FAF9',
    borderWidth: 1.5,
    borderColor: '#C8E8E5',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
