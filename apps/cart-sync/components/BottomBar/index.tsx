import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  SafeAreaView,
  StatusBar,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width } = Dimensions.get('window');

const BottomBar = ({ state, descriptors, navigation }) => {
  const [activeTab, setActiveTab] = useState(state.routes[state.index].name);
  const scaleAnims = useRef(
    ['home', 'inventory', 'cart', 'alerts', 'profile'].reduce((acc, id) => {
      acc[id] = new Animated.Value(1);
      return acc;
    }, {})
  ).current;

  // Update activeTab when route changes
  useEffect(() => {
    setActiveTab(state.routes[state.index].name);
  }, [state.index]);

  const navItems = [
    { id: 'home', icon: 'home', iconOutline: 'home-outline', label: 'Home' },
    { id: 'inventory', icon: 'cube', iconOutline: 'cube-outline', label: 'Inventory' },
    { id: 'cart', icon: 'cart', iconOutline: 'cart-outline', label: 'Cart', badge: 3 },
    { id: 'alerts', icon: 'notifications', iconOutline: 'notifications-outline', label: 'Alerts', badge: 5 },
    { id: 'profile', icon: 'person', iconOutline: 'person-outline', label: 'Profile' },
  ];

  const handleTabPress = (tabId) => {
    // Navigate to the screen
    const event = navigation.emit({
      type: 'tabPress',
      target: state.routes.find(r => r.name === tabId)?.key,
      canPreventDefault: true,
    });

    if (!event.defaultPrevented) {
      navigation.navigate(tabId);
    }

    setActiveTab(tabId);
    
    // Animate all tabs
    Object.keys(scaleAnims).forEach((key) => {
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
                        name={isActive ? item.icon : item.iconOutline}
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
                        name={isActive ? item.icon : item.iconOutline}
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


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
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

export default BottomBar;