import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StatusBar,
  // Alert, // Removed native alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  Shield,
  Gift,
  HelpCircle,
  Star,
  ChevronRight,
  LogOut,
  Heart, // For Favorites
  Bell // For Notifications
} from 'lucide-react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { styles } from "./styles";
import { session } from '../../services/sessionManager';
import CustomAlert from '../../components/CustomAlert';
import { IUser } from '@adipeli/shared-types/src/user';

// Helper function to generate initials from name or email
const getInitials = (name?: string, email?: string): string => {
  if (name) {
    const nameParts = name.trim().split(' ');
    if (nameParts.length >= 2) {
      // First letter of first name + first letter of last name
      return (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase();
    } else if (nameParts.length === 1) {
      // First two letters of single name
      return nameParts[0].substring(0, 2).toUpperCase();
    }
  }
  
  if (email) {
    // Use first two letters of email (before @)
    const emailPart = email.split('@')[0];
    return emailPart.substring(0, 2).toUpperCase();
  }
  
  return 'U'; // Default fallback
};

// Helper function to get avatar color based on initials
const getAvatarColor = (initials: string): string => {
  const colors = [
    '#8B5CF6', '#7C3AED', '#6D28D9', '#5B21B6',
    '#EC4899', '#F43F5E', '#EF4444', '#F59E0B',
    '#10B981', '#06B6D4', '#3B82F6', '#6366F1'
  ];
  const index = initials.charCodeAt(0) % colors.length;
  return colors[index];
};

const ProfileScreen = () => {

  const navigation = useNavigation<any>();
  const [user, setUser] = useState<IUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [availableCouponsCount, setAvailableCouponsCount] = useState<number | null>(null);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info' | 'confirm';
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  const fetchAvailableCoupons = async () => {
    try {
      // Only fetch if user is a customer
      const userData = await session.getUser();
      if (userData?.role === 'customer') {
        const { couponService } = await import('../../services/coupon');
        const available = await couponService.getAvailable();
        setAvailableCouponsCount(Array.isArray(available) ? available.length : 0);
      } else {
        setAvailableCouponsCount(0);
      }
    } catch (error: any) {
      // Silently handle errors (403 for non-customers, network errors, etc.)
      if (error?.response?.status !== 403) {
        console.warn("Failed to fetch available coupons count", error?.message);
      }
      setAvailableCouponsCount(0);
    }
  };

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userData = await session.getUser();
        setUser(userData);
      } catch (error) {
        console.warn("Failed to fetch user data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
    fetchAvailableCoupons();
  }, []);

  // Refresh coupon count when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      fetchAvailableCoupons();
    }, [])
  );

  const performLogout = async () => {
    try {
      await session.end();
      // Reset navigation to Login to prevent going back
      navigation.reset({
        index: 0,
        routes: [{ name: 'sign-in' }],
      });
    } catch (e) {
      console.warn("Logout failed", e);
    }
  };

  const handleLogout = () => {
    setAlertConfig({
      visible: true,
      title: "Log Out",
      message: "Are you sure you want to log out?",
      type: 'confirm',
      onConfirm: performLogout
    });
  };

  const getRewardsBadge = () => {
    if (availableCouponsCount === null) return null; // Still loading
    if (availableCouponsCount === 0) return null; // No available coupons
    return `${availableCouponsCount} New`;
  };

  const menuItems = [
    { icon: Heart, label: 'My Favorites', badge: null, route: 'favorites' },
    { icon: Gift, label: 'Rewards & Offers', badge: getRewardsBadge(), route: 'rewards' },
    { icon: Bell, label: 'Notifications', hasToggle: true, route: null },
    { icon: Shield, label: 'Privacy & Security', badge: null, route: null },
    { icon: HelpCircle, label: 'Help Center', badge: null, route: null },
    { icon: Star, label: 'Rate Us', badge: null, route: null },
  ];

  const handleMenuItemPress = (item: typeof menuItems[0]) => {
    if (item.route) {
      // Navigate to tab if it's a tab route, otherwise use stack navigation
      if (item.route === 'rewards' || item.route === 'home' || item.route === 'alerts') {
        // Navigate to AppTabs and then to the specific tab screen
        navigation.navigate('AppTabs', { screen: item.route });
      } else {
        // For stack screens like 'favorites', navigate directly
        navigation.navigate(item.route);
      }
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />

      {/* Dashboard Gradient Header */}
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
        style={styles.headerBg}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <ArrowLeft size={22} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Profile</Text>
          </View>
          <View style={styles.headerRight}>
            {/* Spacer to balance layout */}
            <View style={{ width: 44 }} />
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollView}
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          {/* Decorative Elements */}
          <View style={styles.decorCircle1} />
          <View style={styles.decorCircle2} />

          <View style={styles.avatarContainer}>
            {(() => {
              if (!user) {
                // Show default avatar while loading or if no user
                return (
                  <View style={[styles.avatar, styles.avatarInitials, { backgroundColor: '#8B5CF6' }]}>
                    <Text style={styles.avatarInitialsText}>U</Text>
                  </View>
                );
              }
              
              const initials = getInitials(user.name, user.email);
              const avatarColor = getAvatarColor(initials);
              const hasImage = false; // You can add profile image URL to user object later
              
              return hasImage ? (
                <Image
                  source={{ uri: 'https://i.pravatar.cc/150?img=32' }}
                  style={styles.avatar}
                />
              ) : (
                <View style={[styles.avatar, styles.avatarInitials, { backgroundColor: avatarColor }]}>
                  <Text style={styles.avatarInitialsText}>{initials}</Text>
                </View>
              );
            })()}
          </View>

          <Text style={styles.userName}>
            {user?.name || user?.email?.split('@')[0] || 'User'}
          </Text>
          <Text style={styles.userPhone}>
            {user?.phone || user?.email || 'No contact info'}
          </Text>
        </View>

        {/* Promo Banner */}
        <TouchableOpacity style={styles.promoBanner} activeOpacity={0.9}>
          <LinearGradient
            colors={['#FEF3C7', '#FDE68A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.promoGradient}
          >
            <View style={styles.promoContent}>
              <View style={styles.promoIconBg}>
                <Gift size={24} color="#D97706" />
              </View>
              <View style={styles.promoText}>
                <Text style={styles.promoTitle}>Invite Friends & Earn</Text>
                <Text style={styles.promoSubtitle}>Get ₹50 for each referral</Text>
              </View>
              <ChevronRight size={20} color="#D97706" />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Menu Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.menuCard}>
            {menuItems.map((item, index) => {
              const Icon = item.icon;
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.menuItem,
                    index === menuItems.length - 1 && styles.menuItemLast
                  ]}
                  activeOpacity={0.7}
                  onPress={() => handleMenuItemPress(item)}
                >
                  <View style={styles.menuLeft}>
                    <View style={styles.menuIconBg}>
                      <Icon size={20} color="#7C3AED" />
                    </View>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                  </View>
                  <View style={styles.menuRight}>
                    {item.badge && (
                      <View style={styles.menuBadge}>
                        <Text style={styles.menuBadgeText}>{item.badge}</Text>
                      </View>
                    )}
                    <ChevronRight size={20} color="#94A3B8" />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.8} onPress={handleLogout}>
          <LogOut size={18} color="#EF4444" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>v1.0.0 • Made with 💜 (Adipelli)</Text>
      </ScrollView>
      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
        onConfirm={alertConfig.onConfirm}
        confirmText="Log Out"
        cancelText="Cancel"
      />
    </View>
  );
};

export default ProfileScreen;

