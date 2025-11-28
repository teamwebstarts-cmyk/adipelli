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
import { styles } from "./styles";

const BottomNavigation = ({ state, descriptors, navigation }) => {
  const [scaleAnims] = useState({
    home: new Animated.Value(1),
    alerts: new Animated.Value(1),
    profile: new Animated.Value(1),
  });

  const tabs = [
    { id: 'home', icon: 'home-outline', activeIcon: 'home', label: 'Home' },
    { id: 'alerts', icon: 'heart-outline', activeIcon: 'heart', label: 'Scan' },
    { id: 'profile', icon: 'person-outline', activeIcon: 'person', label: 'Profile' },
  ];

  const handleTabPress = (tabId, routeName) => {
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

    // Navigate to the screen
    const event = navigation.emit({
      type: 'tabPress',
      target: routeName,
      canPreventDefault: true,
    });

    if (!event.defaultPrevented) {
      navigation.navigate(routeName);
    }
  };

  // Get current active route name
  const activeRouteName = state.routes[state.index].name;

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
            const isActive = activeRouteName === tab.id;
            const isCenterButton = tab.id === 'alerts';

            if (isCenterButton) {
              return (
                <View key={tab.id} style={styles.centerButtonWrapper}>
                  <TouchableOpacity
                    style={styles.scanButton}
                    onPress={() => handleTabPress(tab.id, tab.id)}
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
                onPress={() => handleTabPress(tab.id, tab.id)}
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

export default BottomNavigation;