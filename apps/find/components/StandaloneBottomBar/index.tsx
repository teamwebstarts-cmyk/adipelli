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
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import { styles } from '../BottomBar/styles';
import { session } from '../../services/sessionManager';

type AppTabId = 'home' | 'deals' | 'rewards' | 'wallet' | 'profile';

const APP_TABS: AppTabId[] = ['home', 'deals', 'rewards', 'wallet', 'profile'];

function isAppTabId(value: unknown): value is AppTabId {
  return typeof value === 'string' && APP_TABS.includes(value as AppTabId);
}

function extractActiveTabFromState(state: any): AppTabId | null {
  if (!state?.routes || !Array.isArray(state.routes)) {
    return null;
  }

  for (const route of state.routes) {
    if (route?.name === 'AppTabs' && route?.state) {
      const nested = extractActiveTabFromState(route.state);
      if (nested) {
        return nested;
      }
    }
  }

  if (typeof state.index === 'number') {
    const activeRoute = state.routes[state.index];
    if (isAppTabId(activeRoute?.name)) {
      return activeRoute.name;
    }
    if (activeRoute?.state) {
      return extractActiveTabFromState(activeRoute.state);
    }
  }

  return null;
}

const StandaloneBottomBar = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [activeTab, setActiveTab] = useState<AppTabId>('home');
  const [rewardsBadgeCount, setRewardsBadgeCount] = useState<number | null>(null);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const lastAppStateRef = useRef<AppStateStatus>(AppState.currentState);
  const isLoadingRewardsCountRef = useRef(false);
  const lastRewardsCountRef = useRef<number | null>(null);
  const loadRewardsCountTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userRef = useRef<any>(null);

  const scaleAnims = useRef<{ [key: string]: Animated.Value }>(
    APP_TABS.reduce((acc, id) => {
      acc[id] = new Animated.Value(1);
      return acc;
    }, {} as { [key: string]: Animated.Value })
  ).current;

  const syncActiveTab = useCallback(() => {
    const routeTab = route.params?.originTab;
    if (isAppTabId(routeTab)) {
      setActiveTab(routeTab);
      return;
    }

    const stateTab = extractActiveTabFromState(navigation.getState?.());
    if (stateTab) {
      setActiveTab(stateTab);
    }
  }, [navigation, route.params?.originTab]);

  // Rewards tab badge (was: count from couponService.getAvailable) — disabled during Rewards & Offers rework
  const loadRewardsCount = useCallback(async () => {
    if (isLoadingRewardsCountRef.current) {
      return;
    }
    // if (!user || user.role !== 'customer') { ... }
    // const { couponService } = await import('../../services/coupon');
    // const available = await couponService.getAvailable();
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
      syncActiveTab();
      const timer = setTimeout(() => {
        loadUnreadNotificationCount();
        loadRewardsCount();
      }, 300);
      return () => clearTimeout(timer);
    }, [loadUnreadNotificationCount, loadRewardsCount, syncActiveTab])
  );

  // Navigation items
  const navItems: Array<{
    id: AppTabId;
    icon: string;
    iconOutline: string;
    label: string;
    badge?: number;
  }> = [
    { id: 'home', icon: 'home', iconOutline: 'home-outline', label: 'Home' },
    { id: 'deals', icon: 'bag-handle', iconOutline: 'bag-handle-outline', label: 'Deals' },
    { id: 'rewards', icon: 'gift', iconOutline: 'gift-outline', label: 'Rewards', badge: rewardsBadgeCount !== null && rewardsBadgeCount > 0 ? rewardsBadgeCount : undefined },
    { id: 'wallet', icon: 'wallet', iconOutline: 'wallet-outline', label: 'Wallet' },
    { id: 'profile', icon: 'person', iconOutline: 'person-outline', label: 'Profile' },
  ];

  const handleTabPress = (tabId: AppTabId) => {
    setActiveTab(tabId);
    
    // Navigate to the tab screen
    if (tabId === 'home') {
      navigation.navigate('AppTabs', { screen: 'home' });
    } else if (tabId === 'deals') {
      navigation.navigate('AppTabs', { screen: 'deals' });
    } else if (tabId === 'rewards') {
      navigation.navigate('AppTabs', { screen: 'rewards' });
    } else if (tabId === 'wallet') {
      navigation.navigate('AppTabs', { screen: 'wallet' });
    } else if (tabId === 'profile') {
      navigation.navigate('AppTabs', { screen: 'profile' });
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
          const isMiddle = index === 2; // Rewards stays the raised center control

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
                          colors={['rgba(22, 101, 52, 0.15)', 'rgba(21, 128, 61, 0.15)']}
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

