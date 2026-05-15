import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  AppState,
  AppStateStatus,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../hooks/useAuth';
import { cartService } from '../../services';
import { UserRole } from '@adipeli/shared-types/src/user';
import { styles } from "./styles"

const { width } = Dimensions.get('window');

const BottomBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const [activeTab, setActiveTab] = useState(state.routes[state.index].name);
  const [cartBadgeCount, setCartBadgeCount] = useState(0);
  const lastAppStateRef = useRef<AppStateStatus>(AppState.currentState);
  const isLoadingCartCountRef = useRef(false);
  const lastCartCountRef = useRef<number | null>(null);
  const loadCartCountTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const scaleAnims = useRef<{ [key: string]: Animated.Value }>(
    ['home', 'inventory', 'cart', 'purchase-history', 'profile'].reduce((acc, id) => {
      acc[id] = new Animated.Value(1);
      return acc;
    }, {} as { [key: string]: Animated.Value })
  ).current;

  const { user, store } = useAuth();
  const userStoreRef = useRef<{ userId?: string; storeId?: string }>({});

  const { options } = descriptors[state.routes[state.index].key];

  // Update ref when user/store changes
  useEffect(() => {
    userStoreRef.current = {
      userId: user?._id,
      storeId: store?._id,
    };
  }, [user?._id, store?._id]);

  // Load cart count from storage and backend
  const loadCartCount = useCallback(async () => {
    // Prevent multiple simultaneous calls
    if (isLoadingCartCountRef.current) {
      return;
    }

    const { userId, storeId } = userStoreRef.current;
    if (!userId || !storeId) {
      if (lastCartCountRef.current !== 0) {
        lastCartCountRef.current = 0;
        setCartBadgeCount(0);
      }
      return;
    }

    try {
      isLoadingCartCountRef.current = true;
      let totalCount = 0;

      // First, try to load from backend if user and store are available
      try {
        const cart = await cartService.getByStoreAndOwner(storeId, userId);
        if (cart && cart.items) {
          totalCount = cart.items.reduce((sum: number, item: any) => sum + (Number(item?.qty ?? item?.quantity) || 0), 0);
        }
      } catch (backendError) {
        // Fall back to storage if backend fails
      }

      // If backend didn't work or returned 0, try storage
      if (totalCount === 0) {
        const storageKey = `cart_${userId}_${storeId}`;
        const cartData = await AsyncStorage.getItem(storageKey);
        if (cartData) {
          const parsed = JSON.parse(cartData);
          const items = parsed.cartItems || parsed.items || [];
          totalCount = items.reduce((sum: number, item: any) => sum + (Number(item?.quantity ?? item?.qty) || 0), 0);
        }
      }

      // Only update if count changed to prevent unnecessary re-renders (guard against NaN)
      const safeCount = Number.isFinite(totalCount) ? totalCount : 0;
      if (lastCartCountRef.current !== safeCount) {
        lastCartCountRef.current = safeCount;
        setCartBadgeCount(safeCount);

        // Also update navigation params (access from closure, not dependencies)
        try {
          const cartRoute = state.routes.find((r: any) => r.name === 'cart');
          if (cartRoute) {
            (navigation as any).setParams({ badgeCount: safeCount });
          }
        } catch (err) {
          // Ignore navigation errors
        }
      }
    } catch (error) {
      console.log('[BottomBar] Error loading cart count:', error);
    } finally {
      isLoadingCartCountRef.current = false;
    }
  }, []); // No dependencies - uses refs instead

  // Update activeTab when route changes
  useEffect(() => {
    setActiveTab(state.routes[state.index].name);
  }, [state.index]);

  // Check route params to update badge counts dynamically (only for cart, not purchase history)
  // Use cartBadgeFromParams as dep instead of state.routes to avoid loops when other routes update
  const cartRoute = state.routes.find((r: any) => r.name === 'cart');
  const cartBadgeFromParams = cartRoute?.params && (cartRoute.params as any).badgeCount !== undefined
    ? (cartRoute.params as any).badgeCount
    : undefined;
  useEffect(() => {
    const safeParam = Number.isFinite(cartBadgeFromParams) ? cartBadgeFromParams : 0;
    if (cartBadgeFromParams !== undefined && lastCartCountRef.current !== safeParam) {
      lastCartCountRef.current = safeParam;
      setCartBadgeCount(safeParam);
    }
  }, [cartBadgeFromParams]);

  // Load cart count on mount and when user/store changes (only once per user/store combo)
  useEffect(() => {
    // Clear any pending timeout
    if (loadCartCountTimeoutRef.current) {
      clearTimeout(loadCartCountTimeoutRef.current);
    }

    const { userId, storeId } = userStoreRef.current;
    if (userId && storeId && !isLoadingCartCountRef.current) {
      // Debounce to prevent rapid calls
      loadCartCountTimeoutRef.current = setTimeout(() => {
        loadCartCount();
      }, 300);
    }

    return () => {
      if (loadCartCountTimeoutRef.current) {
        clearTimeout(loadCartCountTimeoutRef.current);
      }
    };
  }, [user?._id, store?._id, loadCartCount]);

  // Listen for app state changes to refresh cart count when app comes to foreground
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      // When app comes to foreground, refresh cart count (only if not already loading)
      const { userId, storeId } = userStoreRef.current;
      if (nextAppState === 'active' && lastAppStateRef.current !== 'active' && userId && storeId && !isLoadingCartCountRef.current) {
        // Clear any pending timeout
        if (loadCartCountTimeoutRef.current) {
          clearTimeout(loadCartCountTimeoutRef.current);
        }
        // Debounce to prevent rapid calls
        loadCartCountTimeoutRef.current = setTimeout(() => {
          loadCartCount();
        }, 500);
      }
      lastAppStateRef.current = nextAppState;
    });

    return () => {
      subscription.remove();
      if (loadCartCountTimeoutRef.current) {
        clearTimeout(loadCartCountTimeoutRef.current);
      }
    };
  }, [loadCartCount]);

  // Filter nav items based on user role
  const allNavItems = [
    { id: 'home', icon: 'home', iconOutline: 'home-outline', label: 'Home' },
    { id: 'inventory', icon: 'cube', iconOutline: 'cube-outline', label: 'Inventory' },
    { id: 'cart', icon: 'cart', iconOutline: 'cart-outline', label: 'Cart', badge: Number.isFinite(cartBadgeCount) && cartBadgeCount > 0 ? cartBadgeCount : undefined },
    { id: 'purchase-history', icon: 'trending-up', iconOutline: 'trending-up-outline', label: 'Purchases' },
    { id: 'profile', icon: 'person', iconOutline: 'person-outline', label: 'Profile' },
  ];

  // Store managers see same tabs as owner (Home, Inventory, Cart, Purchases, Profile); only Manage Store is restricted in Settings
  const navItems = allNavItems;

  const handleTabPress = (tabId: string) => {
    const isActive = state.routes[state.index]?.name === tabId;
    setActiveTab(tabId);

    const event = navigation.emit({
      type: 'tabPress',
      target: state.routes.find((r: any) => r.name === tabId)?.key,
      canPreventDefault: true,
    });

    if (!event.defaultPrevented) {
      requestAnimationFrame(() => {
        if (isActive) {
          // Double-tap or tap on active tab resets to root/list view
          (navigation as any).navigate(tabId, {
            reset: Date.now(),
            forceList: true,
            navToken: Date.now()
          });
        } else {
          (navigation as any).navigate(tabId);
        }
      });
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

  if (options.tabBarStyle?.display === "none") {
    return null;
  }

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
                          colors={['rgba(22, 101, 52, 0.15)', 'rgba(20, 83, 45, 0.15)']}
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