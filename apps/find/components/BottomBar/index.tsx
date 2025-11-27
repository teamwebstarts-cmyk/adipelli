import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Image,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const BottomNavigation = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [scaleAnims] = useState({
    home: new Animated.Value(1),
    favorites: new Animated.Value(1),
    profile: new Animated.Value(1),
  });

  const tabs = [
    { id: 'home', icon: 'home-outline', activeIcon: 'home', label: 'Home' },
    { id: 'favorites', icon: 'heart-outline', activeIcon: 'heart', label: 'Scan' },
    { id: 'profile', icon: 'person-outline', activeIcon: 'person', label: 'Profile' },
  ];

  const handleTabPress = (tabId) => {
    setActiveTab(tabId);
    
    // Animate button press
    Animated.sequence([
      Animated.timing(scaleAnims[tabId], {
        toValue: 0.85,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnims[tabId], {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        {/* Glassmorphic Background */}
        <View style={styles.backgroundShape}>
          <View style={styles.gradientOverlay} />
        </View>
        
        {/* Navigation Items */}
        <View style={styles.navContent}>
          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.id;
            const isCenterButton = tab.id === 'favorites';

            if (isCenterButton) {
              return (
                <View key={tab.id} style={styles.centerButtonWrapper}>
                  <TouchableOpacity
                    style={styles.scanButton}
                    onPress={() => handleTabPress(tab.id)}
                    activeOpacity={0.9}
                  >
                    {/* Animated glow rings */}
                    <View style={[styles.glowRing, styles.glowRingOuter]} />
                    <View style={[styles.glowRing, styles.glowRingMiddle]} />
                    
                    {/* Main button with gradient */}
                    <Animated.View style={[
                      styles.scanButtonOuter,
                      { transform: [{ scale: scaleAnims[tab.id] }] }
                    ]}>
                      <View style={styles.scanButtonGradient}>
                        <View style={styles.scanButtonInner}>
                          <Image
                            source={{ uri: 'https://res.cloudinary.com/djmoafb0i/image/upload/v1763801943/adipelli-logo-removebg-preview_fipxm8.png' }}
                            style={styles.logoImage}
                            resizeMode="contain"
                          />
                          {/* Sparkle effect overlay */}
                          {isActive && (
                            <View style={styles.sparkleOverlay}>
                              <View style={[styles.sparkle, styles.sparkle1]} />
                              <View style={[styles.sparkle, styles.sparkle2]} />
                            </View>
                          )}
                        </View>
                      </View>
                    </Animated.View>
                    
                    {/* Active indicator */}
                    {isActive && (
                      <View style={styles.centerActiveIndicator}>
                        <View style={styles.centerActiveDot} />
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              );
            }

            return (
              <TouchableOpacity
                key={tab.id}
                style={styles.tabButton}
                onPress={() => handleTabPress(tab.id)}
                activeOpacity={0.7}
              >
                <Animated.View style={[
                  styles.tabContent,
                  { transform: [{ scale: scaleAnims[tab.id] }] }
                ]}>
                  {/* Icon with modern container */}
                  <View style={styles.iconContainer}>
                    {/* Background effect - only visible when active */}
                    {isActive && <View style={styles.iconGlow} />}
                    
                    <Ionicons
                      name={isActive ? tab.activeIcon : tab.icon}
                      size={26}
                      color={isActive ? '#7C3AED' : '#6B7280'}
                    />
                    
                    {/* Animated indicator dot - only visible when active */}
                    {isActive && (
                      <View style={styles.activeIndicatorDot} />
                    )}
                  </View>
                </Animated.View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 999,
  },
  container: {
    height: Platform.OS === 'ios' ? 88 : 90,
    backgroundColor: 'transparent',
  },
  backgroundShape: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 20,
    overflow: 'hidden',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  navContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 20 : 25,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    position: 'relative',
  },
  iconGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 28,
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
  },
  activeIndicatorDot: {
    position: 'absolute',
    bottom: 10,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#7C3AED',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  centerButtonWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanButton: {
    position: 'absolute',
    top: -42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowRing: {
    position: 'absolute',
    borderRadius: 50,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
  },
  glowRingOuter: {
    width: 100,
    height: 100,
    top: -13,
    opacity: 0.4,
  },
  glowRingMiddle: {
    width: 90,
    height: 90,
    top: -8,
    opacity: 0.6,
  },
  scanButtonOuter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: {
      width: 0,
      height: 16,
    },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 22,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  scanButtonGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    padding: 3,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
  },
  scanButtonInner: {
    width: '100%',
    height: '100%',
    borderRadius: 37,
    backgroundColor: '#FEFBFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(124, 58, 237, 0.2)',
    overflow: 'hidden',
    position: 'relative',
  },
  logoImage: {
    width: 120,
    height: 120,
  },
  sparkleOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  sparkle: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#7C3AED',
    opacity: 0.6,
  },
  sparkle1: {
    top: 12,
    right: 16,
  },
  sparkle2: {
    bottom: 16,
    left: 14,
  },
  centerActiveIndicator: {
    position: 'absolute',
    bottom: -12,
    alignItems: 'center',
  },
  centerActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7C3AED',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
});

export default BottomNavigation;
