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
  Modal,
  TextInput,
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
  Trash2,
} from 'lucide-react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { styles } from './styles';
import { useAuth } from '../../hooks/useAuth';
import { session } from '../../services/utils';
import { useSession } from '../../contexts/SessionContext';
import { Alert, Platform, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { userService } from '../../services';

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
  const { user, isLoading: authLoading } = useAuth();
  const { refreshSession } = useSession();
  const [pushNotifications, setPushNotifications] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const handleLogout = async () => {
    // Show platform-native confirmation alert
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => {
            // User cancelled - do nothing
          },
        },
        {
          text: 'Logout',
          style: Platform.OS === 'ios' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              setIsLoggingOut(true);
              console.log('[Settings] Starting logout process...');
              
              // Get auth info before ending session to ensure we have the token
              const authInfo = await AsyncStorage.getItem('authInfo');
              let sessionId = null;
              
              if (authInfo) {
                try {
                  const parsed = JSON.parse(authInfo);
                  sessionId = parsed?.sessionId || parsed?.user?.sessionId;
                } catch (e) {
                  console.warn('[Settings] Could not parse authInfo:', e);
                }
              }
              
              // Remove session from server first (this prevents session conflicts)
              try {
                await session.end();
                console.log('[Settings] Session removed from server and local storage');
              } catch (sessionError: any) {
                // 401 errors are expected when session is already expired/invalid
                // Silently handle them without showing to UI
                if (sessionError?.response?.status === 401) {
                  console.log('[Settings] Session already expired/invalid, skipping server removal');
                } else {
                  // Only log non-401 errors, but don't show to UI
                  console.warn('[Settings] Error removing session (non-critical):', sessionError?.response?.status || sessionError?.message);
                }
                // Even if session removal fails, clear local storage
                await AsyncStorage.removeItem('authInfo');
                console.log('[Settings] Local storage cleared as fallback');
              }
              
              // Clear any additional stored data
              try {
                await AsyncStorage.removeItem('authInfo');
                // Clear any other auth-related keys
                const keys = await AsyncStorage.getAllKeys();
                const authKeys = keys.filter(key => 
                  key.includes('auth') || 
                  key.includes('token') || 
                  key.includes('session') ||
                  key.includes('user_') && key.includes('_has_logged_in')
                );
                if (authKeys.length > 0) {
                  await AsyncStorage.multiRemove(authKeys);
                  console.log('[Settings] Cleared additional auth keys:', authKeys);
                }
              } catch (storageError) {
                console.error('[Settings] Error clearing storage:', storageError);
              }
              
              // Refresh session state - this will make isLoggedIn = false and App.tsx will navigate to sign-in
              await refreshSession();
              
              console.log('[Settings] Logout completed successfully');
            } catch (error: any) {
              console.error('[Settings] Error during logout:', error);
              
              // Clear local storage as fallback
              try {
                await AsyncStorage.removeItem('authInfo');
                const keys = await AsyncStorage.getAllKeys();
                const authKeys = keys.filter(key => 
                  key.includes('auth') || 
                  key.includes('token') || 
                  key.includes('session')
                );
                if (authKeys.length > 0) {
                  await AsyncStorage.multiRemove(authKeys);
                }
              } catch (storageError) {
                console.error('[Settings] Error clearing storage:', storageError);
              }
              
              // Refresh session state - this will make isLoggedIn = false and App.tsx will navigate to sign-in
              await refreshSession();
              
              // Show success message with platform-native alert
              Alert.alert(
                'Logout',
                'You have been logged out successfully.',
                [{ text: 'OK' }],
                { cancelable: false }
              );
            } finally {
              setIsLoggingOut(false);
              navigation.navigate('sign-in');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const handleDeleteAccount = () => {
    if (!user?._id) {
      Alert.alert('Error', 'User information not available');
      return;
    }

    // First step: Show modal asking user to type "DELETE"
    setDeleteConfirmText('');
    setShowDeleteConfirmModal(true);
  };

  const handleDeleteConfirmSubmit = () => {
    // Check if user exists
    if (!user?._id) {
      Alert.alert('Error', 'User information not available');
      setShowDeleteConfirmModal(false);
      setDeleteConfirmText('');
      return;
    }

    // Check if user typed "DELETE" correctly
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      Alert.alert('Invalid Input', 'Please type "DELETE" to confirm account deletion.');
      return;
    }

    // Store user ID for use in async callback
    const userId = user._id;

    // Close the modal
    setShowDeleteConfirmModal(false);
    setDeleteConfirmText('');

    // Second step: Show the existing confirmation alert
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone.\n\nThis will permanently delete:\n• Your store\n• All inventory\n• All carts\n• All purchase history\n• Your account\n\nYour account will be completely removed from the system.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsDeletingAccount(true);
              console.log('[Settings] Starting account deletion...');

              // Call backend to delete account and all related data
              await userService.deleteAccount(userId);
              console.log('[Settings] Account deleted successfully');

              // Clear local storage
              try {
                await AsyncStorage.removeItem('authInfo');
                const keys = await AsyncStorage.getAllKeys();
                const authKeys = keys.filter(
                  (key) =>
                    key.includes('auth') ||
                    key.includes('token') ||
                    key.includes('session') ||
                    (key.includes('user_') && key.includes('_has_logged_in')) ||
                    key.includes('cart_')
                );
                if (authKeys.length > 0) {
                  await AsyncStorage.multiRemove(authKeys);
                  console.log('[Settings] Cleared all local data');
                }
              } catch (storageError) {
                console.error('[Settings] Error clearing storage:', storageError);
              }

              // End session
              try {
                await session.end();
              } catch (sessionError) {
                console.error('[Settings] Error ending session:', sessionError);
              }

              // Refresh session state
              await refreshSession();

              // Show success message
              Alert.alert(
                'Account Deleted',
                'Your account and all associated data have been permanently deleted.',
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      navigation.navigate('sign-in');
                    },
                  },
                ],
                { cancelable: false }
              );
            } catch (error: any) {
              console.error('[Settings] Error deleting account:', error);
              Alert.alert(
                'Error',
                error?.response?.data?.message ||
                  error?.message ||
                  'Failed to delete account. Please try again.'
              );
            } finally {
              setIsDeletingAccount(false);
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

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
        <Text style={styles.headerTitle}>Settings</Text>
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
              <Text style={styles.profileName}>
                {user?.name || user?.email || 'User'}
              </Text>
              <Text style={styles.profileEmail}>
                {user?.email || 'No email available'}
              </Text>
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
          <SettingsItem
            IconComponent={Bell}
            title="Notifications"
            subtitle="View all alerts and updates"
            onPress={() => navigation.navigate("AppTabs", { screen: "alerts" })}
          />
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

        {/* Account Actions */}
        <View style={styles.accountActionsSection}>
          <TouchableOpacity 
            style={[styles.logoutButton, isLoggingOut && { opacity: 0.6 }]} 
            activeOpacity={0.8}
            onPress={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? (
              <ActivityIndicator size="small" color="#FF3B30" style={{ marginRight: 10 }} />
            ) : (
              <LogOut size={20} color="#FF3B30" strokeWidth={2.5} />
            )}
            <Text style={styles.logoutText}>
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.deleteAccountButton, isDeletingAccount && { opacity: 0.6 }]} 
            activeOpacity={0.8}
            onPress={handleDeleteAccount}
            disabled={isDeletingAccount}
          >
            {isDeletingAccount ? (
              <ActivityIndicator size="small" color="#EF4444" style={{ marginRight: 10 }} />
            ) : (
              <Trash2 size={20} color="#EF4444" strokeWidth={2.5} />
            )}
            <Text style={styles.deleteAccountText}>
              {isDeletingAccount ? 'Deleting account...' : 'Delete Account'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.versionText}>Version 1.2.0 (Build 45)</Text>
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteConfirmModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setShowDeleteConfirmModal(false);
          setDeleteConfirmText('');
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Account Deletion</Text>
            <Text style={styles.modalMessage}>
              To confirm that you want to delete your account, please type{' '}
              <Text style={styles.deleteTextHighlight}>DELETE</Text> below:
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Type DELETE"
              placeholderTextColor="#9CA3AF"
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => {
                  setShowDeleteConfirmModal(false);
                  setDeleteConfirmText('');
                }}
              >
                <Text style={styles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.modalButtonConfirm,
                  deleteConfirmText.trim().toUpperCase() !== 'DELETE' && styles.modalButtonDisabled,
                ]}
                onPress={handleDeleteConfirmSubmit}
                disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
              >
                <Text style={styles.modalButtonConfirmText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default SettingsScreen;
