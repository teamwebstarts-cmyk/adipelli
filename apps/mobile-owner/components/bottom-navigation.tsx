import React, { useMemo, useRef } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
  Text,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

const NAV_CONFIG: Record<
  string,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconOutline: keyof typeof Ionicons.glyphMap;
  }
> = {
  home: { label: 'Home', icon: 'home', iconOutline: 'home-outline' },
  inventory: { label: 'Inventory', icon: 'cube', iconOutline: 'cube-outline' },
  cart: { label: 'Cart', icon: 'cart', iconOutline: 'cart-outline' },
  notifications: {
    label: 'Alerts',
    icon: 'notifications',
    iconOutline: 'notifications-outline',
  },
  settings: { label: 'Profile', icon: 'person', iconOutline: 'person-outline' },
};

const BottomNavigation: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const scaleAnims = useRef<Record<string, Animated.Value>>({}).current;

  const navItems = useMemo(() => {
    return state.routes
      .map((route, index) => {
        const config = NAV_CONFIG[route.name];
        if (!config) {
          return null;
        }

        if (!scaleAnims[route.key]) {
          scaleAnims[route.key] = new Animated.Value(1);
        }

        const descriptor = descriptors[route.key];
        return {
          route,
          index,
          config,
          options: descriptor.options,
        };
      })
      .filter(Boolean) as Array<{
      route: typeof state.routes[number];
      index: number;
      config: (typeof NAV_CONFIG)[string];
      options: (typeof descriptors)[string]['options'];
    }>;
  }, [descriptors, scaleAnims, state.routes]);

  const handleTabPress = (routeKey: string, routeName: string, isFocused: boolean) => {
    const event = navigation.emit({
      type: 'tabPress',
      target: routeKey,
      canPreventDefault: true,
    });

    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(routeName);
    }

    Object.keys(scaleAnims).forEach(key => {
      Animated.sequence([
        Animated.timing(scaleAnims[key], {
          toValue: key === routeKey ? 0.85 : 1,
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

  const renderNavItems = () => (
    <View style={styles.navContainer}>
      {navItems.map((item, index) => {
        const isFocused = state.index === item.index;
        const isMiddle = navItems.length === 5 && index === 2;
        const badgeValue = item.options.tabBarBadge;

        return (
          <TouchableOpacity
            key={item.route.key}
            style={[styles.navItem, isMiddle && styles.navItemMiddle]}
            activeOpacity={0.7}
            onPress={() => handleTabPress(item.route.key, item.route.name, isFocused)}
          >
            <Animated.View
              style={[
                styles.iconContainer,
                { transform: [{ scale: scaleAnims[item.route.key] }] },
              ]}
            >
              {isMiddle ? (
                <View style={styles.floatingButtonWrapper}>
                  <LinearGradient
                    colors={
                      isFocused ? ['#7C3AED', '#6D28D9'] : ['#8B5CF6', '#7C3AED']
                    }
                    style={styles.floatingButton}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Ionicons
                      name={isFocused ? item.config.icon : item.config.iconOutline}
                      size={28}
                      color="#FFFFFF"
                    />
                    {badgeValue !== undefined && (
                      <View style={styles.floatingBadge}>
                        <Text style={styles.badgeText}>{badgeValue}</Text>
                      </View>
                    )}
                  </LinearGradient>
                  <View style={styles.floatingShadow} />
                </View>
              ) : (
                <View style={styles.regularIconWrapper}>
                  {isFocused && (
                    <View style={styles.activeBackground}>
                      <LinearGradient
                        colors={[
                          'rgba(124, 58, 237, 0.15)',
                          'rgba(109, 40, 217, 0.15)',
                        ]}
                        style={styles.activeBackgroundGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      />
                    </View>
                  )}
                  <View style={styles.iconWrapper}>
                    <Ionicons
                      name={isFocused ? item.config.icon : item.config.iconOutline}
                      size={24}
                      color={isFocused ? '#7C3AED' : '#9CA3AF'}
                    />
                    {badgeValue !== undefined && (
                      <LinearGradient
                        colors={['#EF4444', '#DC2626']}
                        style={styles.badge}
                      >
                        <Text style={styles.badgeText}>{badgeValue}</Text>
                      </LinearGradient>
                    )}
                  </View>
                </View>
              )}

              {isFocused && !isMiddle && <View style={styles.activeDot} />}
            </Animated.View>

            <Text
              style={[
                styles.label,
                isFocused && styles.labelActive,
                isMiddle && styles.labelMiddle,
              ]}
            >
              {item.config.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View style={styles.bottomNavWrapper}>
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
  );
};

const styles = StyleSheet.create({
  bottomNavWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomNavContainer: {
    overflow: 'hidden',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingBottom: Platform.OS === 'ios' ? 20 : 16,
    paddingTop: 8,
  },
  androidNav: {
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 30,
  },
  navOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  navContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  navItemMiddle: {
    marginTop: -28,
    justifyContent: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  regularIconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBackground: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 20,
    overflow: 'hidden',
  },
  activeBackgroundGradient: {
    flex: 1,
  },
  iconWrapper: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  floatingButtonWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingButton: {
    width: 68,
    height: 68,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 6,
    borderColor: '#FFFFFF',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 15,
  },
  floatingShadow: {
    position: 'absolute',
    bottom: -12,
    width: 45,
    height: 10,
    backgroundColor: '#7C3AED',
    opacity: 0.2,
    borderRadius: 5,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  floatingBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 6,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  label: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 8,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  labelActive: {
    color: '#7C3AED',
    fontWeight: '700',
  },
  labelMiddle: {
    marginTop: 12,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#7C3AED',
    marginTop: 4,
  },
});

export default BottomNavigation;

