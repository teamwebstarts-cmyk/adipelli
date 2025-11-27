import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StatusBar, Switch } from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  User,
  Bell,
  HelpCircle,
  MessageCircle,
  Star,
  FileText,
  Shield,
  LogOut,
  Check,
} from 'lucide-react-native';
import { styles } from './styles';

interface SettingsSectionProps {
  title: string;
  children: React.ReactNode;
}

interface SettingsItemProps {
  IconComponent: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  title: string;
  subtitle?: string;
  onPress: () => void;
  rightElement?: React.ReactNode;
}

interface ToggleItemProps {
  IconComponent: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionContent}>{children}</View>
  </View>
);

const SettingsItem: React.FC<SettingsItemProps> = ({ IconComponent, title, subtitle, onPress, rightElement }) => (
  <TouchableOpacity style={styles.settingsItem} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.itemLeft}>
      <View style={styles.iconContainer}>
        <IconComponent size={22} color="#7C3AED" strokeWidth={2} />
      </View>
      <View style={styles.itemTextContainer}>
        <Text style={styles.itemTitle}>{title}</Text>
        {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
      </View>
    </View>
    {rightElement || <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />}
  </TouchableOpacity>
);

const ToggleItem: React.FC<ToggleItemProps> = ({ IconComponent, title, subtitle, value, onValueChange }) => (
  <View style={styles.settingsItem}>
    <View style={styles.itemLeft}>
      <View style={styles.iconContainer}>
        <IconComponent size={22} color="#7C3AED" strokeWidth={2} />
      </View>
      <View style={styles.itemTextContainer}>
        <Text style={styles.itemTitle}>{title}</Text>
        {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
      </View>
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: '#E0E0E0', true: '#9D6CFF' }}
      thumbColor={value ? '#FFFFFF' : '#F4F4F4'}
      ios_backgroundColor="#E0E0E0"
    />
  </View>
);

const SettingsScreen: React.FC = () => {
  const [pushNotifications, setPushNotifications] = useState(true);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton}>
          <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <SettingsSection title="Profile">
          <TouchableOpacity style={styles.profileCard} activeOpacity={0.8}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <User size={32} color="#FFFFFF" strokeWidth={2} />
              </View>
              <View style={styles.onlineBadge}>
                <Check size={10} color="#FFFFFF" strokeWidth={3} />
              </View>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>John Doe</Text>
              <Text style={styles.profileEmail}>john.doe@email.com</Text>
            </View>
            <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
          </TouchableOpacity>
        </SettingsSection>

        <SettingsSection title="App Preferences">
          <ToggleItem
            IconComponent={Bell}
            title="Push Notifications"
            subtitle="Get notified about updates"
            value={pushNotifications}
            onValueChange={setPushNotifications}
          />
        </SettingsSection>

        <SettingsSection title="Support">
          <SettingsItem
            IconComponent={HelpCircle}
            title="Help Center"
            subtitle="FAQs and guides"
            onPress={() => {}}
          />
          <SettingsItem
            IconComponent={MessageCircle}
            title="Contact Support"
            subtitle="Get help from our team"
            onPress={() => {}}
          />
          <SettingsItem
            IconComponent={Star}
            title="Rate App"
            subtitle="Share your feedback"
            onPress={() => {}}
          />
          <SettingsItem IconComponent={Shield} title="Privacy Policy" onPress={() => {}} />
          <SettingsItem IconComponent={FileText} title="Terms of Service" onPress={() => {}} />
        </SettingsSection>

        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} activeOpacity={0.8}>
            <LogOut size={20} color="#FF3B30" strokeWidth={2} />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.versionText}>Version 1.2.0 (Build 45)</Text>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

export default SettingsScreen;
