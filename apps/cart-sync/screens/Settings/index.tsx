// import React, { useState } from 'react';
// import {
//   View,
//   Text,
//   ScrollView,
//   TouchableOpacity,
//   StatusBar,
//   Switch,
// } from 'react-native';
// import {
//   ChevronLeft,
//   ChevronRight,
//   User,
//   Bell,
//   HelpCircle,
//   MessageCircle,
//   Star,
//   FileText,
//   Shield,
//   LogOut,
//   Check,
//   Store,
//   MapPin,
//   Clock,
//   CreditCard,
// } from 'lucide-react-native';
// import { useNavigation } from '@react-navigation/native';
// import {styles} from "./styles"

// const SettingsScreen = () => {
//   const navigation = useNavigation();
//   const [pushNotifications, setPushNotifications] = useState(true);

//   const SettingsSection = ({ title, children }) => (
//     <View style={styles.section}>
//       <Text style={styles.sectionTitle}>{title}</Text>
//       <View style={styles.sectionContent}>{children}</View>
//     </View>
//   );

//   const SettingsItem = ({ IconComponent, title, subtitle, onPress, rightElement }) => (
//     <TouchableOpacity
//       style={styles.settingsItem}
//       onPress={onPress}
//       activeOpacity={0.7}>
//       <View style={styles.itemLeft}>
//         <View style={styles.iconContainer}>
//           <IconComponent size={22} color="#7C3AED" strokeWidth={2} />
//         </View>
//         <View style={styles.itemTextContainer}>
//           <Text style={styles.itemTitle}>{title}</Text>
//           {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
//         </View>
//       </View>
//       {rightElement || (
//         <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
//       )}
//     </TouchableOpacity>
//   );

//   const ToggleItem = ({ IconComponent, title, subtitle, value, onValueChange }) => (
//     <View style={styles.settingsItem}>
//       <View style={styles.itemLeft}>
//         <View style={styles.iconContainer}>
//           <IconComponent size={22} color="#7C3AED" strokeWidth={2} />
//         </View>
//         <View style={styles.itemTextContainer}>
//           <Text style={styles.itemTitle}>{title}</Text>
//           {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
//         </View>
//       </View>
//       <Switch
//         value={value}
//         onValueChange={onValueChange}
//         trackColor={{ false: '#E0E0E0', true: '#9D6CFF' }}
//         thumbColor={value ? '#FFFFFF' : '#F4F4F4'}
//         ios_backgroundColor="#E0E0E0"
//       />
//     </View>
//   );

//   return (
//     <View style={styles.container}>
//       <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
//       {/* Header */}
//       <View style={styles.header}>
//         <TouchableOpacity 
//           style={styles.backButton}
//           onPress={() => navigation.goBack()}>
//           <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
//         </TouchableOpacity>
//         <Text style={styles.headerTitle}>Settings</Text>
//         <View style={styles.placeholder} />
//       </View>

//       <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
//         {/* Profile Section */}
//         <SettingsSection title="Profile">
//           <TouchableOpacity style={styles.profileCard} activeOpacity={0.8}>
//             <View style={styles.avatarContainer}>
//               <View style={styles.avatar}>
//                 <User size={32} color="#FFFFFF" strokeWidth={2} />
//               </View>
//               <View style={styles.onlineBadge}>
//                 <Check size={10} color="#FFFFFF" strokeWidth={3} />
//               </View>
//             </View>
//             <View style={styles.profileInfo}>
//               <Text style={styles.profileName}>John Doe</Text>
//               <Text style={styles.profileEmail}>john.doe@email.com</Text>
//             </View>
//             <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
//           </TouchableOpacity>
//         </SettingsSection>

//         {/* Store Setup */}
//         <SettingsSection title="Store Setup">
//           <SettingsItem
//             IconComponent={Store}
//             title="Manage Store"
//             subtitle="Setup store info, location, hours & payments"
//             onPress={() => navigation.navigate("store-setup")}
//           />
//         </SettingsSection>

//         {/* App Preferences */}
//         <SettingsSection title="App Preferences">
//           <ToggleItem
//             IconComponent={Bell}
//             title="Push Notifications"
//             subtitle="Get notified about updates"
//             value={pushNotifications}
//             onValueChange={setPushNotifications}
//           />
//         </SettingsSection>

//         {/* Support */}
//         <SettingsSection title="Support">
//           <SettingsItem
//             IconComponent={HelpCircle}
//             title="Help Center"
//             subtitle="FAQs and guides"
//             onPress={() => {}}
//           />
//           <SettingsItem
//             IconComponent={MessageCircle}
//             title="Contact Support"
//             subtitle="Get help from our team"
//             onPress={() => {}}
//           />
//           <SettingsItem
//             IconComponent={Star}
//             title="Rate App"
//             subtitle="Share your feedback"
//             onPress={() => {}}
//           />
//           <SettingsItem
//             IconComponent={Shield}
//             title="Privacy Policy"
//             onPress={() => {}}
//           />
//           <SettingsItem
//             IconComponent={FileText}
//             title="Terms of Service"
//             onPress={() => {}}
//           />
//         </SettingsSection>

//         {/* Logout Button */}
//         <View style={styles.section}>
//           <TouchableOpacity style={styles.logoutButton} activeOpacity={0.8}>
//             <LogOut size={20} color="#FF3B30" strokeWidth={2} />
//             <Text style={styles.logoutText}>Logout</Text>
//           </TouchableOpacity>
//         </View>

//         {/* App Version */}
//         <Text style={styles.versionText}>Version 1.2.0 (Build 45)</Text>
        
//         <View style={styles.bottomSpacer} />
//       </ScrollView>
//     </View>
//   );
// };

// export default SettingsScreen;

import React, { useState, useEffect, ReactNode } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Switch,
} from 'react-native';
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
  Store,
} from 'lucide-react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { styles } from './styles';
import AsyncStorage from "@react-native-async-storage/async-storage";

// ----------------------
// ✅ Type Definitions
// ----------------------
interface SettingsSectionProps {
  title: string;
  children: ReactNode;
}

interface SettingsItemProps {
  IconComponent: React.ComponentType<any>;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: ReactNode;
}

interface ToggleItemProps {
  IconComponent: React.ComponentType<any>;
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
}

// ----------------------
// Component
// ----------------------
const SettingsScreen = () => {
  const navigation = useNavigation<NavigationProp<any>>();
  const [pushNotifications, setPushNotifications] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const loadUser = async () => {
      const stored = await AsyncStorage.getItem("user");
      console.log("stored", stored)
      if (stored) setUser(JSON.parse(stored));
    };

    loadUser();
  }, []);

  console.log("user Details", user)

  const SettingsSection = ({ title, children }: SettingsSectionProps) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );

  const SettingsItem = ({
    IconComponent,
    title,
    subtitle,
    onPress,
    rightElement,
  }: SettingsItemProps) => (
    <TouchableOpacity
      style={styles.settingsItem}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.itemLeft}>
        <View style={styles.iconContainer}>
          <IconComponent size={22} color="#7C3AED" strokeWidth={2} />
        </View>
        <View style={styles.itemTextContainer}>
          <Text style={styles.itemTitle}>{title}</Text>
          {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightElement || (
        <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
      )}
    </TouchableOpacity>
  );

  const ToggleItem = ({
    IconComponent,
    title,
    subtitle,
    value,
    onValueChange,
  }: ToggleItemProps) => (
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

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings new</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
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
              <Text style={styles.profileName}>{user.email}</Text>
              <Text style={styles.profileEmail}>john.doe@email.com</Text>
            </View>
            <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
          </TouchableOpacity>
        </SettingsSection>

        {/* Store */}
        <SettingsSection title="Store Setup">
          <SettingsItem
            IconComponent={Store}
            title="Manage Store"
            subtitle="Setup store info, location, hours & payments"
            onPress={() => navigation.navigate('store-setup')}
          />
        </SettingsSection>

        {/* App Preferences */}
        <SettingsSection title="App Preferences">
          <ToggleItem
            IconComponent={Bell}
            title="Push Notifications"
            subtitle="Get notified about updates"
            value={pushNotifications}
            onValueChange={setPushNotifications}
          />
        </SettingsSection>

        {/* Support */}
        <SettingsSection title="Support">
          <SettingsItem
            IconComponent={HelpCircle}
            title="Help Center"
            subtitle="FAQs and guides"
          />
          <SettingsItem
            IconComponent={MessageCircle}
            title="Contact Support"
            subtitle="Get help from our team"
          />
          <SettingsItem
            IconComponent={Star}
            title="Rate App"
            subtitle="Share your feedback"
          />
          <SettingsItem IconComponent={Shield} title="Privacy Policy" />
          <SettingsItem IconComponent={FileText} title="Terms of Service" />
        </SettingsSection>

        {/* Logout */}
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
