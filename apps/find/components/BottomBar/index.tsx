import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  Platform,
  AppState,
  AppStateStatus,
  StyleSheet,
  DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import { styles } from "./styles";
import { session } from '../../services/sessionManager';
import { fetchWithCache, queryKeys, queryTTL } from '../../hooks/query';

const { width } = Dimensions.get('window');

const BottomBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const [activeTab, setActiveTab] = useState(state.routes[state.index].name);
  const [rewardsBadgeCount, setRewardsBadgeCount] = useState<number | null>(null);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const lastAppStateRef = useRef<AppStateStatus>(AppState.currentState);
  const isLoadingRewardsCountRef = useRef(false);
  const lastRewardsCountRef = useRef<number | null>(null);
  const loadRewardsCountTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scaleAnims = useRef<{ [key: string]: Animated.Value }>(
    ['home', 'deals', 'rewards', 'wallet', 'profile'].reduce((acc, id) => {
      acc[id] = new Animated.Value(1);
      return acc;
    }, {} as { [key: string]: Animated.Value })
  ).current;

  const userRef = useRef<any>(null);

  // Update ref when user changes
  useEffect(() => {
    const updateUser = async () => {
      try {
        const user = await session.getUser();
        userRef.current = user;
      } catch (error) {
        userRef.current = null;
      }
    };
    updateUser();
  }, []);

  // Rewards tab badge (was: couponService.getAvailable) — disabled during Rewards & Offers rework
  const loadRewardsCount = useCallback(async () => {
    if (isLoadingRewardsCountRef.current) {
      return;
    }
    if (lastRewardsCountRef.current !== 0) {
      lastRewardsCountRef.current = 0;
      setRewardsBadgeCount(0);
    }
  }, []);

  const loadUnreadNotificationCount = useCallback(async () => {
    try {
      const user = userRef.current;
      if (!user?._id) {
        setUnreadNotificationCount(0);
        return;
      }
      const { notificationService } = await import('../../services');
      const { count } = await fetchWithCache(
        queryKeys.unreadCount(user._id, 'inapp'),
        () => notificationService.getUnreadCount(user._id, 'inapp'),
        { staleTime: queryTTL.nearRealtime },
      );
      setUnreadNotificationCount(count ?? 0);
    } catch (_) {
      setUnreadNotificationCount(0);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(loadUnreadNotificationCount, 400);
    return () => clearTimeout(t);
  }, [loadUnreadNotificationCount]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'active' && lastAppStateRef.current !== 'active') {
        loadUnreadNotificationCount();
      }
      lastAppStateRef.current = next;
    });
    return () => sub.remove();
  }, [loadUnreadNotificationCount]);

  // Refresh counts when tab / nested navigation state changes (tab bar `navigation` has no typed `state` event)
  useEffect(() => {
    loadUnreadNotificationCount();
    if (loadRewardsCountTimeoutRef.current) {
      clearTimeout(loadRewardsCountTimeoutRef.current);
    }
    loadRewardsCountTimeoutRef.current = setTimeout(() => {
      loadRewardsCount();
    }, 300);
    return () => {
      if (loadRewardsCountTimeoutRef.current) {
        clearTimeout(loadRewardsCountTimeoutRef.current);
      }
    };
  }, [state, loadUnreadNotificationCount, loadRewardsCount]);

  // Listen for custom events from notification and rewards screens
  useEffect(() => {
    const notificationListener = DeviceEventEmitter.addListener('notification_updated', () => {
      loadUnreadNotificationCount();
    });
    
    // const rewardsListener = DeviceEventEmitter.addListener('rewards_updated', () => {
    //   if (loadRewardsCountTimeoutRef.current) {
    //     clearTimeout(loadRewardsCountTimeoutRef.current);
    //   }
    //   loadRewardsCountTimeoutRef.current = setTimeout(() => {
    //     loadRewardsCount();
    //   }, 200);
    // });

    return () => {
      notificationListener.remove();
      // rewardsListener.remove();
    };
  }, [loadUnreadNotificationCount, loadRewardsCount]);

  // Update activeTab when route changes
  useEffect(() => {
    setActiveTab(state.routes[state.index].name);
  }, [state.index]);

  // Load rewards count on mount and when user changes
  useEffect(() => {
    if (loadRewardsCountTimeoutRef.current) {
      clearTimeout(loadRewardsCountTimeoutRef.current);
    }

    const user = userRef.current;
    if (user && !isLoadingRewardsCountRef.current) {
      loadRewardsCountTimeoutRef.current = setTimeout(() => {
        loadRewardsCount();
      }, 300);
    } else if (!user) {
      // If no user, set count to 0
      setRewardsBadgeCount(0);
    }

    return () => {
      if (loadRewardsCountTimeoutRef.current) {
        clearTimeout(loadRewardsCountTimeoutRef.current);
      }
    };
  }, [loadRewardsCount]);

  // Also load when component mounts
  useEffect(() => {
    const timer = setTimeout(() => {
      loadRewardsCount();
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  // Listen for app state changes to refresh rewards count
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      const user = userRef.current;
      if (nextAppState === 'active' && lastAppStateRef.current !== 'active' && user && !isLoadingRewardsCountRef.current) {
        if (loadRewardsCountTimeoutRef.current) {
          clearTimeout(loadRewardsCountTimeoutRef.current);
        }
        loadRewardsCountTimeoutRef.current = setTimeout(() => {
          loadRewardsCount();
        }, 500);
      }
      lastAppStateRef.current = nextAppState;
    });

    return () => {
      subscription.remove();
      if (loadRewardsCountTimeoutRef.current) {
        clearTimeout(loadRewardsCountTimeoutRef.current);
      }
    };
  }, [loadRewardsCount]);

  // Navigation items — Rewards stays the elevated center control (index 2 of 4)
  const navItems = [
    { id: 'home', icon: 'home', iconOutline: 'home-outline', label: 'Home' },
    { id: 'deals', icon: 'bag-handle', iconOutline: 'bag-handle-outline', label: 'Deals' },
    { id: 'rewards', icon: 'gift', iconOutline: 'gift-outline', label: 'Rewards', badge: rewardsBadgeCount !== null && rewardsBadgeCount > 0 ? rewardsBadgeCount : undefined },
    { id: 'wallet', icon: 'wallet', iconOutline: 'wallet-outline', label: 'Wallet' },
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
          const isMiddle = index === 2; // Rewards is centered (index 2 of 4 items)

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
                  // Special Floating Button for Rewards (Middle Item)
                  <View style={styles.floatingButtonWrapper}>
                    <View style={[styles.floatingButton, { backgroundColor: '#166534' }]}>
                      <Ionicons
                        name={(isActive ? item.icon : item.iconOutline) as any}
                        size={28}
                        color="#FFFFFF"
                      />
                      {item.badge && item.badge > 0 && (
                        <View style={[
                          styles.floatingBadge,
                          item.badge > 9 && { minWidth: 24, paddingHorizontal: 5 }
                        ]}>
                          <LinearGradient
                            colors={['#EF4444', '#DC2626']}
                            style={StyleSheet.absoluteFill}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                          />
                          <Text style={styles.badgeText} numberOfLines={1}>
                            {item.badge > 99 ? '99+' : item.badge}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.floatingShadow} />
                  </View>
                ) : (
                  // Regular Navigation Items
                  <View style={styles.regularIconWrapper}>
                    {isActive && (
                      <View style={[styles.activeBackground, styles.activeBackgroundGradient, { backgroundColor: 'rgba(22, 101, 52, 0.15)' }]} />
                    )}
                    
                    <View style={styles.iconWrapper}>
                      <Ionicons
                        name={(isActive ? item.icon : item.iconOutline) as any}
                        size={24}
                        color={isActive ? '#166534' : '#9CA3AF'}
                      />
                      {item.badge && !isMiddle && (
                        <View style={[
                          styles.badge,
                          item.badge > 9 && { minWidth: 22, paddingHorizontal: 5 }
                        ]}>
                          <LinearGradient
                            colors={['#EF4444', '#DC2626']}
                            style={StyleSheet.absoluteFill}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                          />
                          <Text style={styles.badgeText} numberOfLines={1}>
                            {item.badge > 99 ? '99+' : item.badge}
                          </Text>
                        </View>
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
