import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Platform,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { styles } from './styles';

type TabId = 'home' | 'inventory' | 'cart' | 'alerts' | 'profile';

interface NavItem {
  id: TabId;
  icon: keyof typeof Ionicons.glyphMap;
  iconOutline: keyof typeof Ionicons.glyphMap;
  label: string;
  badge?: number;
}

const navItems: NavItem[] = [
  { id: 'home', icon: 'home', iconOutline: 'home-outline', label: 'Home' },
  { id: 'inventory', icon: 'cube', iconOutline: 'cube-outline', label: 'Inventory' },
  { id: 'cart', icon: 'cart', iconOutline: 'cart-outline', label: 'Cart', badge: 3 },
  { id: 'alerts', icon: 'notifications', iconOutline: 'notifications-outline', label: 'Alerts', badge: 5 },
  { id: 'profile', icon: 'person', iconOutline: 'person-outline', label: 'Profile' },
];

const BottomNavigationScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('home');

  const scaleAnims = useRef<Record<TabId, Animated.Value>>(
    navItems.reduce((acc, item) => {
      acc[item.id] = new Animated.Value(1);
      return acc;
    }, {} as Record<TabId, Animated.Value>),
  ).current;

  const currentLabel = useMemo(() => navItems.find(item => item.id === activeTab)?.label ?? '', [activeTab]);

  const handleTabPress = (tabId: TabId) => {
    setActiveTab(tabId);

    Object.keys(scaleAnims).forEach(key => {
      Animated.sequence([
        Animated.timing(scaleAnims[key as TabId], {
          toValue: key === tabId ? 0.85 : 1,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnims[key as TabId], {
          toValue: 1,
          friction: 3,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      <LinearGradient colors={['#7C3AED', '#6D28D9']} style={styles.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>ADIPELI</Text>
            <Text style={styles.headerSubtitle}>Store Management</Text>
          </View>
          <TouchableOpacity style={styles.headerIcon}>
            <Ionicons name="flash" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <Text style={styles.contentText}>{currentLabel} Screen</Text>
      </View>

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
    </SafeAreaView>
  );

  function renderNavItems() {
    return (
      <View style={styles.navContainer}>
        {navItems.map((item, index) => {
          const isActive = activeTab === item.id;
          const isMiddle = index === 2;

          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.navItem, isMiddle && styles.navItemMiddle]}
              onPress={() => handleTabPress(item.id)}
              activeOpacity={0.7}
            >
              <Animated.View style={[styles.iconContainer, { transform: [{ scale: scaleAnims[item.id] }] }]}>
                {isMiddle ? (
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
                        <LinearGradient colors={['#EF4444', '#DC2626']} style={styles.badge}>
                          <Text style={styles.badgeText}>{item.badge}</Text>
                        </LinearGradient>
                      )}
                    </View>
                  </View>
                )}

                {isActive && !isMiddle && <View style={styles.activeDot} />}
              </Animated.View>

              <Text
                style={[
                  styles.label,
                  isActive && styles.labelActive,
                  isMiddle && styles.labelMiddle,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }
};

export default BottomNavigationScreen;

