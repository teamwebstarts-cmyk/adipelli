import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  StatusBar,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import {styles} from "./styles"
const { width } = Dimensions.get('window');
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AppTabParamList } from "@adipeli/shared-types/src/navigation";

type NavProp = NativeStackNavigationProp<AppTabParamList>;

const ProfileScreen = () => {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
 const navigation = useNavigation<NavProp>();

  const menuItems = [
    { icon: 'bell', label: 'Notifications', hasToggle: true },
    { icon: 'shield', label: 'Privacy & Security', badge: null },
    { icon: 'gift', label: 'Rewards & Offers', badge: '2 New' },
    { icon: 'help-circle', label: 'Help Center', badge: null },
    { icon: 'star', label: 'Rate Us', badge: null },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Purple Header Background */}
      <LinearGradient
        colors={['#7C3AED', '#8B5CF6']}
        style={styles.headerBg}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={()=>{navigation.goBack()}}>
            <Feather name="arrow-left" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.headerIconBtn} onPress={()=>navigation.navigate("alerts")}>
              <Feather name="bell" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerIconBtn} onPress={()=>navigation.navigate("profile")}>
              <Feather name="user" size={20} color="#fff" />
            </TouchableOpacity>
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
          <View style={styles.profileCardInner}>
            {/* Decorative Elements */}
            <View style={styles.decorCircle1} />
            <View style={styles.decorCircle2} />
            
            <View style={styles.avatarSection}>
              <View style={styles.avatarWrapper}>
                <Image
                  source={{ uri: 'https://i.pravatar.cc/150?img=32' }}
                  style={styles.avatar}
                />
                <View style={styles.onlineIndicator} />
                <TouchableOpacity style={styles.cameraBtn}>
                  <Feather name="camera" size={12} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.userName}>Radhika Sharma</Text>
            <Text style={styles.userPhone}>+91 98765 43210</Text>
            
            <View style={styles.memberBadge}>
              <Ionicons name="diamond" size={14} color="#FCD34D" />
              <Text style={styles.memberText}>Gold Member</Text>
            </View>
          </View>
        </View>

        {/* Promo Banner */}
        <TouchableOpacity style={styles.promoBanner}>
          <LinearGradient
            colors={['#FEF3C7', '#FDE68A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.promoGradient}
          >
            <View style={styles.promoContent}>
              <View style={styles.promoIconBg}>
                <Ionicons name="gift" size={24} color="#F59E0B" />
              </View>
              <View style={styles.promoText}>
                <Text style={styles.promoTitle}>Invite Friends & Earn</Text>
                <Text style={styles.promoSubtitle}>Get ₹50 for each referral</Text>
              </View>
              <Feather name="chevron-right" size={20} color="#F59E0B" />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Menu Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.menuCard}>
            {menuItems.map((item, index) => (
              <TouchableOpacity 
                key={index} 
                style={[
                  styles.menuItem,
                  index === menuItems.length - 1 && styles.menuItemLast
                ]}
                activeOpacity={0.7}
              >
                <View style={styles.menuLeft}>
                  <View style={styles.menuIconBg}>
                    <Feather name={item.icon} size={18} color="#8B5CF6" />
                  </View>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                </View>
                <View style={styles.menuRight}>
                  {item.badge && (
                    <View style={styles.menuBadge}>
                      <Text style={styles.menuBadgeText}>{item.badge}</Text>
                    </View>
                  )}
                  {item.hasToggle ? (
                    <TouchableOpacity 
                      style={[styles.toggle, notificationsEnabled && styles.toggleActive]}
                      onPress={() => setNotificationsEnabled(!notificationsEnabled)}
                    >
                      <View style={[styles.toggleKnob, notificationsEnabled && styles.toggleKnobActive]} />
                    </TouchableOpacity>
                  ) : (
                    <Feather name="chevron-right" size={18} color="#D1D5DB" />
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.8}>
          <LinearGradient
            colors={['#FEE2E2', '#FECACA']}
            style={styles.logoutGradient}
          >
            <Feather name="log-out" size={18} color="#EF4444" />
            <Text style={styles.logoutText}>Log Out</Text>
          </LinearGradient>
        </TouchableOpacity>

        <Text style={styles.version}>v1.0.0 • Made with 💜</Text>
      </ScrollView>
    </View>
  );
};

export default ProfileScreen;

