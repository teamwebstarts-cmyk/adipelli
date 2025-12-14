import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { styles } from "./styles"

const { width } = Dimensions.get('window');

const BottomBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const [activeTab, setActiveTab] = useState(state.routes[state.index].name);
  const [cartBadgeCount, setCartBadgeCount] = useState(0);
  const [purchaseBadgeCount, setPurchaseBadgeCount] = useState(0);
  const scaleAnims = useRef<{ [key: string]: Animated.Value }>(
    ['home', 'inventory', 'cart', 'purchase-history', 'profile'].reduce((acc, id) => {
      acc[id] = new Animated.Value(1);
      return acc;
    }, {} as { [key: string]: Animated.Value })
  ).current;

  // Update activeTab when route changes
  useEffect(() => {
    setActiveTab(state.routes[state.index].name);
  }, [state.index]);

  // Check route params to update badge counts dynamically
  useEffect(() => {
    const cartRoute = state.routes.find((r: any) => r.name === 'cart');
    const purchaseRoute = state.routes.find((r: any) => r.name === 'purchase-history');
    
    if (cartRoute?.params && (cartRoute.params as any).badgeCount !== undefined) {
      setCartBadgeCount((cartRoute.params as any).badgeCount);
    }
    if (purchaseRoute?.params && (purchaseRoute.params as any).badgeCount !== undefined) {
      setPurchaseBadgeCount((purchaseRoute.params as any).badgeCount);
    }
  }, [state.routes]);

  const navItems = [
    { id: 'home', icon: 'home', iconOutline: 'home-outline', label: 'Home' },
    { id: 'inventory', icon: 'cube', iconOutline: 'cube-outline', label: 'Inventory' },
    { id: 'cart', icon: 'cart', iconOutline: 'cart-outline', label: 'Cart', badge: cartBadgeCount > 0 ? cartBadgeCount : undefined },
    { id: 'purchase-history', icon: 'trending-up', iconOutline: 'trending-up-outline', label: 'Purchases', badge: purchaseBadgeCount > 0 ? purchaseBadgeCount : undefined },
    { id: 'profile', icon: 'person', iconOutline: 'person-outline', label: 'Profile' },
  ];

  const handleTabPress = (tabId: string) => {
    // Navigate to the screen
    const event = navigation.emit({
      type: 'tabPress',
      target: state.routes.find((r: any) => r.name === tabId)?.key,
      canPreventDefault: true,
    });

    if (!event.defaultPrevented) {
      (navigation as any).navigate(tabId);
    }

    setActiveTab(tabId);
    
    // Animate all tabs
    Object.keys(scaleAnims).forEach((key: string) => {
      Animated.sequence([
        Animated.timing(scaleAnims[key], {
          toValue: key === tabId ? 0.85 : 1,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnims[key], {
          toValue: 1,
          friction: 3,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  return (
    <>
      <View style={styles.bottomNavWrapper}>
        {/* Glassmorphism Background */}
        {Platform.OS === 'ios' ? (
          <BlurView intensity={80} tint="light" style={styles.bottomNavContainer}>
            <View style={styles.navOverlay} />
            {renderNavItems()}
          </BlurView>
        ) : (
          <View style={[styles.bottomNavContainer, styles.androidNav]}>
            <View style={styles.navOverlay} />
            {renderNavItems()}
          </View>
        )}
      </View>
    </>
  );

  function renderNavItems() {
    return (
      <View style={styles.navContainer}>
        {navItems.map((item, index) => {
          const isActive = activeTab === item.id;
          const isMiddle = index === 2; // Cart is in the middle

          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.navItem, isMiddle && styles.navItemMiddle]}
              onPress={() => handleTabPress(item.id)}
              activeOpacity={0.7}
            >
              <Animated.View
                style={[
                  styles.iconContainer,
                  { transform: [{ scale: scaleAnims[item.id] }] },
                ]}
              >
                {isMiddle ? (
                  // Special Floating Button for Middle Item
                  <View style={styles.floatingButtonWrapper}>
                    <LinearGradient
                      colors={isActive ? ['#7C3AED', '#6D28D9'] : ['#8B5CF6', '#7C3AED']}
                      style={styles.floatingButton}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Ionicons
                        name={(isActive ? item.icon : item.iconOutline) as any}
                        size={28}
                        color="#FFFFFF"
                      />
                      {item.badge && (
                        <View style={styles.floatingBadge}>
                          <Text style={styles.badgeText}>{item.badge}</Text>
                        </View>
                      )}
                    </LinearGradient>
                    <View style={styles.floatingShadow} />
                  </View>
                ) : (
                  // Regular Navigation Items
                  <View style={styles.regularIconWrapper}>
                    {isActive && (
                      <View style={styles.activeBackground}>
                        <LinearGradient
                          colors={['rgba(124, 58, 237, 0.15)', 'rgba(109, 40, 217, 0.15)']}
                          style={styles.activeBackgroundGradient}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                        />
                      </View>
                    )}
                    
                    <View style={styles.iconWrapper}>
                      <Ionicons
                        name={(isActive ? item.icon : item.iconOutline) as any}
                        size={24}
                        color={isActive ? '#7C3AED' : '#9CA3AF'}
                      />
                      {item.badge && !isMiddle && (
                        <LinearGradient
                          colors={['#EF4444', '#DC2626']}
                          style={styles.badge}
                        >
                          <Text style={styles.badgeText}>{item.badge}</Text>
                        </LinearGradient>
                      )}
                    </View>
                  </View>
                )}

                {/* Active Indicator Dot */}
                {isActive && !isMiddle && (
                  <View style={styles.activeDot} />
                )}
              </Animated.View>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }
};

export default BottomBar;