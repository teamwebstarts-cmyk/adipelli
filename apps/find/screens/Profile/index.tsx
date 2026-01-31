import React, { useState } from 'react';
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
  Bell,
  User,
  Settings,
  Shield,
  Gift,
  HelpCircle,
  Star,
  ChevronRight,
  LogOut,
  Camera,
  Crown,
  Heart // For Favorites
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { styles } from "./styles";
import { session } from '../../services/sessionManager';
import CustomAlert from '../../components/CustomAlert';

const ProfileScreen = () => {

  const navigation = useNavigation<any>();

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

  const menuItems = [
    { icon: Heart, label: 'My Favorites', badge: null, route: 'favorites' },
    { icon: Shield, label: 'Privacy & Security', badge: null, route: null },
    { icon: Gift, label: 'Rewards & Offers', badge: '2 New', route: null },
    { icon: HelpCircle, label: 'Help Center', badge: null, route: null },
    { icon: Star, label: 'Rate Us', badge: null, route: null },
    { icon: Bell, label: 'Notifications', hasToggle: true, route: null },
    { icon: Shield, label: 'Privacy & Security', badge: null, route: null },
    { icon: Gift, label: 'Rewards & Offers', badge: '2 New', route: 'Rewards' },
    { icon: HelpCircle, label: 'Help Center', badge: null, route: null },
    { icon: Star, label: 'Rate Us', badge: null, route: null },
  ];

  const handleMenuItemPress = (item: typeof menuItems[0]) => {
    if (item.route) {
      navigation.navigate(item.route);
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
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={styles.headerRight}>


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
            <Image
              source={{ uri: 'https://i.pravatar.cc/150?img=32' }}
              style={styles.avatar}
            />
            <TouchableOpacity style={styles.editBtn}>
              <Camera size={14} color="#fff" />
            </TouchableOpacity>
          </View>

          <Text style={styles.userName}>Radhika Sharma</Text>
          <Text style={styles.userPhone}>+91 98765 43210</Text>

          <View style={styles.memberBadge}>
            <Crown size={14} color="#7C3AED" fill="#7C3AED" />
            <Text style={styles.memberText}>Gold Member</Text>
          </View>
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
                  onPress={() => item.route && navigation.navigate(item.route)}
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
                    <ChevronRight size={18} color="#CBD5E1" />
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

