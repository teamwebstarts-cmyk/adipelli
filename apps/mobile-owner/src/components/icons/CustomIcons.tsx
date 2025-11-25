import React from 'react';
import { View, StyleSheet } from 'react-native';

interface IconProps {
  size?: number;
  color?: string;
}

export const PackageIcon: React.FC<IconProps> = ({ size = 70, color = '#8B7FFF' }) => (
  <View style={[styles.iconContainer, { width: size, height: size }]}>
    <View style={[styles.packageBox, { width: size * 0.8, height: size * 0.8, borderColor: color }]}>
      <View style={[styles.packageTop, { height: 3, backgroundColor: color }]} />
      <View style={[styles.packageMiddle, { height: 3, backgroundColor: color }]} />
    </View>
  </View>
);

export const RefreshIcon: React.FC<IconProps> = ({ size = 70, color = '#FF8B9E' }) => (
  <View style={[styles.iconContainer, { width: size, height: size }]}>
    <View style={[styles.refreshCircle, { width: size * 0.7, height: size * 0.7, borderColor: color }]} />
    <View style={[styles.refreshArrow, { 
      top: size * 0.15, 
      right: size * 0.28, 
      borderTopColor: color, 
      borderRightColor: color 
    }]} />
  </View>
);

export const TrendingIcon: React.FC<IconProps> = ({ size = 70, color = '#5EC4FF' }) => (
  <View style={[styles.iconContainer, { width: size, height: size }]}>
    <View style={{ width: size * 0.8, height: size * 0.6 }}>
      <View style={[styles.trendingBar, { height: '40%', backgroundColor: color }]} />
      <View style={[styles.trendingBar, { left: '30%', height: '70%', backgroundColor: color }]} />
      <View style={[styles.trendingBar, { left: '60%', height: '90%', backgroundColor: color }]} />
      <View style={[styles.trendingArrow, { 
        borderTopColor: color, 
        borderRightColor: color 
      }]} />
    </View>
  </View>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ size = 32, color = '#FFFFFF' }) => (
  <View style={[styles.iconContainer, { width: size, height: size }]}>
    <View style={[styles.chevron, { 
      width: size * 0.4, 
      height: size * 0.4, 
      borderRightColor: color,
      borderTopColor: color
    }]} />
  </View>
);

const styles = StyleSheet.create({
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  packageBox: {
    borderWidth: 3,
    borderRadius: 8,
  },
  packageTop: {
    position: 'absolute',
    top: -3,
    left: '25%',
    right: '25%',
  },
  packageMiddle: {
    position: 'absolute',
    top: '40%',
    left: 0,
    right: 0,
  },
  refreshCircle: {
    borderWidth: 3,
    borderRadius: 1000,
    borderTopColor: 'transparent',
    transform: [{ rotate: '45deg' }],
  },
  refreshArrow: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderTopWidth: 3,
    borderRightWidth: 3,
    transform: [{ rotate: '45deg' }],
  },
  trendingBar: {
    position: 'absolute',
    bottom: 0,
    width: 3,
  },
  trendingArrow: {
    position: 'absolute',
    top: 5,
    right: 0,
    width: 12,
    height: 12,
    borderTopWidth: 3,
    borderRightWidth: 3,
    transform: [{ rotate: '45deg' }],
  },
  chevron: {
    borderRightWidth: 3,
    borderTopWidth: 3,
    transform: [{ rotate: '45deg' }],
  },
});

