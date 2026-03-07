import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Platform,
  AppState,
  AppStateStatus,
  StyleSheet,
  DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { styles } from '../BottomBar/styles';
import { session } from '../../services/sessionManager';

const StandaloneBottomBar = () => {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<string>('home');
  const [rewardsBadgeCount, setRewardsBadgeCount] = useState<number | null>(null);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const lastAppStateRef = useRef<AppStateStatus>(AppState.currentState);
  const isLoadingRewardsCountRef = useRef(false);
  const lastRewardsCountRef = useRef<number | null>(null);
  const loadRewardsCountTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userRef = useRef<any>(null);

  const scaleAnims = useRef<{ [key: string]: Animated.Value }>(
    ['home', 'rewards', 'alerts'].reduce((acc, id) => {
      acc[id] = new Animated.Value(1);
      return acc;
    }, {} as { [key: string]: Animated.Value })
  ).current;

  // Load rewards count
  const loadRewardsCount = useCallback(async () => {
    if (isLoadingRewardsCountRef.current) {
      return;
    }

    const user = userRef.current;
    if (!user || user.role !== 'customer') {
      if (lastRewardsCountRef.current !== 0) {
        lastRewardsCountRef.current = 0;
        setRewardsBadgeCount(0);
      }
      return;
    }

    try {
      isLoadingRewardsCountRef.current = true;
      const { couponService } = await import('../../services/coupon');
      const available = await couponService.getAvailable();
      const count = Array.isArray(available) ? available.length : 0;

      if (lastRewardsCountRef.current !== count) {
        lastRewardsCountRef.current = count;
        setRewardsBadgeCount(count);
      }
    } catch (error: any) {
      if (error?.response?.status !== 403) {
        console.warn("Failed to fetch rewards count", error?.message);
      }
      if (lastRewardsCountRef.current !== 0) {
        lastRewardsCountRef.current = 0;
        setRewardsBadgeCount(0);
      }
    } finally {
      isLoadingRewardsCountRef.current = false;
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
      const { count } = await notificationService.getUnreadCount(user._id, 'inapp');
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

  // Listen for custom events from notification and rewards screens
  useEffect(() => {
    const notificationListener = DeviceEventEmitter.addListener('notification_updated', () => {
      loadUnreadNotificationCount();
    });
    
    const rewardsListener = DeviceEventEmitter.addListener('rewards_updated', () => {
      if (loadRewardsCountTimeoutRef.current) {
        clearTimeout(loadRewardsCountTimeoutRef.current);
      }
      loadRewardsCountTimeoutRef.current = setTimeout(() => {
        loadRewardsCount();
      }, 200);
    });

    return () => {
      notificationListener.remove();
      rewardsListener.remove();
    };
  }, [loadUnreadNotificationCount, loadRewardsCount]);

  // Update ref when user changes and load rewards count
  useEffect(() => {
    const updateUser = async () => {
      try {
        const user = await session.getUser();
        userRef.current = user;
        // Load rewards count after user is loaded
        if (user && !isLoadingRewardsCountRef.current) {
          if (loadRewardsCountTimeoutRef.current) {
            clearTimeout(loadRewardsCountTimeoutRef.current);
          }
          loadRewardsCountTimeoutRef.current = setTimeout(() => {
            loadRewardsCount();
          }, 300);
        } else if (!user) {
          setRewardsBadgeCount(0);
        }
      } catch (error) {
        userRef.current = null;
        setRewardsBadgeCount(0);
      }
    };
    updateUser();
  }, [loadRewardsCount]);

  // Load rewards count on mount (with delay to ensure user is loaded)
  useEffect(() => {
    const timer = setTimeout(() => {
      const user = userRef.current;
      if (user && !isLoadingRewardsCountRef.current) {
        loadRewardsCount();
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [loadRewardsCount]);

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

  // Refresh counts when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        loadUnreadNotificationCount();
        loadRewardsCount();
      }, 300);
      return () => clearTimeout(timer);
    }, [loadUnreadNotificationCount, loadRewardsCount])
  );

  // Navigation items
  const navItems = [
    { id: 'home', icon: 'home', iconOutline: 'home-outline', label: 'Home' },
    { id: 'rewards', icon: 'gift', iconOutline: 'gift-outline', label: 'Rewards', badge: rewardsBadgeCount !== null && rewardsBadgeCount > 0 ? rewardsBadgeCount : undefined },
    { id: 'alerts', icon: 'notifications', iconOutline: 'notifications-outline', label: 'Alerts', badge: unreadNotificationCount > 0 ? (unreadNotificationCount > 99 ? 99 : unreadNotificationCount) : undefined },
  ];

  const handleTabPress = (tabId: string) => {
    setActiveTab(tabId);
    
    // Navigate to the tab screen
    if (tabId === 'home') {
      navigation.navigate('AppTabs', { screen: 'home' });
    } else if (tabId === 'rewards') {
      navigation.navigate('AppTabs', { screen: 'rewards' });
    } else if (tabId === 'alerts') {
      navigation.navigate('AppTabs', { screen: 'alerts' });
    }
    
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

  function renderNavItems() {
    return (
      <View style={styles.navContainer}>
        {navItems.map((item, index) => {
          const isActive = activeTab === item.id;
          const isMiddle = index === 1; // Rewards is in the middle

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
                  <View style={styles.floatingButtonWrapper}>
                    <LinearGradient
                      colors={isActive ? ['#166534', '#14532d'] : ['#15803d', '#166534']}
                      style={styles.floatingButton}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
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
                    </LinearGradient>
                    <View style={styles.floatingShadow} />
                  </View>
                ) : (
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

export default StandaloneBottomBar;

