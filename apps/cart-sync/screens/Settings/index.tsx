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

import React, { useState, ReactNode, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Switch,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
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
  X,
  QrCode,
  Receipt,
  Mail,
} from 'lucide-react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { styles } from './styles';
import { useAuth } from '../../hooks/useAuth';
import { session } from '../../services/utils';
import { useSession } from '../../contexts/SessionContext';
import { Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { userService } from '../../services';
import { Skeleton, SkeletonCard } from '../../components/SkeletonLoader';
import { UserRole } from '@adipeli/shared-types/src/user';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const isSmallScreen = SCREEN_WIDTH < 375;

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
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);

  // Change Email flow
  const [showChangeEmailModal, setShowChangeEmailModal] = useState(false);
  const [changeEmailStep, setChangeEmailStep] = useState<'email' | 'otp'>('email');
  const [newEmailInput, setNewEmailInput] = useState('');
  const [changeEmailOtp, setChangeEmailOtp] = useState(['', '', '', '', '', '']);
  const [changeEmailError, setChangeEmailError] = useState('');
  const [changeEmailCountdown, setChangeEmailCountdown] = useState(0);
  const [isSendingChangeEmailOtp, setIsSendingChangeEmailOtp] = useState(false);
  const [showChangeEmailConfirmModal, setShowChangeEmailConfirmModal] = useState(false);
  const [pendingNewEmail, setPendingNewEmail] = useState('');
  const [pendingOtp, setPendingOtp] = useState('');
  const changeEmailOtpRefs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  // OTP Modal State
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [countdown, setCountdown] = useState(0);
  const otpRefs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  // Countdown timer for resend OTP - Must be before any conditional returns (React Rules of Hooks)
  React.useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  React.useEffect(() => {
    if (changeEmailCountdown > 0) {
      const timer = setTimeout(() => setChangeEmailCountdown(changeEmailCountdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [changeEmailCountdown]);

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

  // Handle OTP input change
  const handleOtpChange = (index: number, value: string) => {
    // Only allow numbers
    if (value && !/^\d+$/.test(value)) {
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1); // Only take the last character
    setOtp(newOtp);
    setOtpError('');

    // Auto-focus next input
    if (value && index < 5) {
      otpRefs[index + 1].current?.focus();
    }

    // Auto-verify when all fields are filled
    if (newOtp.every((digit) => digit !== '') && index === 5) {
      handleVerifyOtp();
    }
  };

  // Handle OTP key press (backspace)
  const handleOtpKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  // Send OTP to email
  const handleSendOtp = async () => {
    if (!user?.email) {
      Alert.alert('Error', 'User email not available');
      return;
    }

    setIsSendingOtp(true);
    setOtpError('');
    try {
      await userService.sendVerificationCodeForDeletion();
      setCountdown(60); // 60 seconds countdown
      Alert.alert(
        'OTP Sent',
        `A verification code has been sent to ${user.email}. Please check your email.`,
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to send verification code. Please try again.';
      setOtpError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = async () => {
    const otpString = otp.join('');

    if (otpString.length !== 6) {
      setOtpError('Please enter the complete 6-digit code');
      return;
    }

    if (!user?.email) {
      setOtpError('User email not available');
      return;
    }

    setIsVerifyingOtp(true);
    setOtpError('');

    try {
      await userService.verifyEmail(user.email, otpString);
      // OTP verified successfully, close modal and show confirmation
      setShowOtpModal(false);
      setOtp(['', '', '', '', '', '']);
      setIsVerifyingOtp(false);
      
      // Now show the delete confirmation
      showDeleteConfirmation();
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        'Invalid verification code. Please try again.';
      setOtpError(errorMessage);
      // Clear OTP on error
      setOtp(['', '', '', '', '', '']);
      otpRefs[0].current?.focus();
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // Show delete confirmation after OTP verification
  const showDeleteConfirmation = () => {
    if (!user?._id) {
      Alert.alert('Error', 'User information not available');
      return;
    }

    const userId = user._id;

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

  // Handle delete account button press - show OTP modal first
  const handleDeleteAccount = async () => {
    if (!user?._id || !user?.email) {
      Alert.alert('Error', 'User information not available');
      return;
    }

    // Reset OTP state
    setOtp(['', '', '', '', '', '']);
    setOtpError('');
    setCountdown(0);
    setShowOtpModal(true);

    // Automatically send OTP when modal opens
    setIsSendingOtp(true);
    try {
      await userService.sendVerificationCodeForDeletion();
      setCountdown(60);
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to send verification code. Please try again.';
      setOtpError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Close OTP modal
  const handleCloseOtpModal = () => {
    setShowOtpModal(false);
    setOtp(['', '', '', '', '', '']);
    setOtpError('');
    setCountdown(0);
  };

  // ----- Change Email flow -----
  const handleOpenChangeEmail = () => {
    setChangeEmailStep('email');
    setNewEmailInput('');
    setChangeEmailOtp(['', '', '', '', '', '']);
    setChangeEmailError('');
    setChangeEmailCountdown(0);
    setShowChangeEmailModal(true);
  };

  const handleCloseChangeEmailModal = () => {
    setShowChangeEmailModal(false);
    setChangeEmailStep('email');
    setNewEmailInput('');
    setChangeEmailOtp(['', '', '', '', '', '']);
    setChangeEmailError('');
    setChangeEmailCountdown(0);
  };

  const handleSendChangeEmailOtp = async () => {
    const email = newEmailInput.trim().toLowerCase();
    if (!email) {
      setChangeEmailError('Please enter your new email address');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setChangeEmailError('Please enter a valid email address');
      return;
    }
    if (user?.email && email === user.email.toLowerCase()) {
      setChangeEmailError('New email must be different from your current email');
      return;
    }
    setIsSendingChangeEmailOtp(true);
    setChangeEmailError('');
    try {
      await userService.sendVerificationCode(email);
      setChangeEmailStep('otp');
      setChangeEmailCountdown(60);
      setChangeEmailOtp(['', '', '', '', '', '']);
      Alert.alert(
        'Code sent',
        `A verification code has been sent to ${email}. Please check your email.`,
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to send verification code. Please try again.';
      setChangeEmailError(msg);
      Alert.alert('Error', msg);
    } finally {
      setIsSendingChangeEmailOtp(false);
    }
  };

  const handleChangeEmailOtpChange = (index: number, value: string) => {
    if (value && !/^\d+$/.test(value)) return;
    const newOtp = [...changeEmailOtp];
    newOtp[index] = value.slice(-1);
    setChangeEmailOtp(newOtp);
    setChangeEmailError('');
    if (value && index < 5) changeEmailOtpRefs[index + 1].current?.focus();
    if (newOtp.every((d) => d !== '') && index === 5) {
      setPendingNewEmail(newEmailInput.trim().toLowerCase());
      setPendingOtp(newOtp.join(''));
      setShowChangeEmailModal(false);
      setShowChangeEmailConfirmModal(true);
    }
  };

  const handleChangeEmailOtpKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !changeEmailOtp[index] && index > 0) {
      changeEmailOtpRefs[index - 1].current?.focus();
    }
  };

  const handleChangeEmailVerify = () => {
    const otpString = changeEmailOtp.join('');
    if (otpString.length !== 6) {
      setChangeEmailError('Please enter the complete 6-digit code');
      return;
    }
    setPendingNewEmail(newEmailInput.trim().toLowerCase());
    setPendingOtp(otpString);
    setShowChangeEmailModal(false);
    setShowChangeEmailConfirmModal(true);
  };

  const handleConfirmUpdateEmail = async () => {
    if (!pendingNewEmail || !pendingOtp) return;
    setIsUpdatingEmail(true);
    try {
      await userService.updateEmail(pendingNewEmail, pendingOtp);
      setShowChangeEmailConfirmModal(false);
      setPendingNewEmail('');
      setPendingOtp('');
      await refreshSession();
      Alert.alert(
        'Email updated',
        `Your email has been updated to ${pendingNewEmail}.`,
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to update email. Please try again.';
      Alert.alert('Error', msg);
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const handleCloseChangeEmailConfirmModal = () => {
    setShowChangeEmailConfirmModal(false);
    setPendingNewEmail('');
    setPendingOtp('');
    setChangeEmailOtp(['', '', '', '', '', '']);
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
          <IconComponent size={isSmallScreen ? 20 : 22} color="#7C3AED" strokeWidth={2} />
        </View>
        <View style={styles.itemTextContainer}>
          <Text style={styles.itemTitle}>{title}</Text>
          {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightElement || (
        <ChevronRight size={isSmallScreen ? 18 : 20} color="#9CA3AF" strokeWidth={2} />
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
          <IconComponent size={isSmallScreen ? 20 : 22} color="#7C3AED" strokeWidth={2} />
        </View>
        <View style={styles.itemTextContainer}>
          <Text style={styles.itemTitle}>{title}</Text>
          {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#E5E7EB', true: '#8B5CF6' }}
        thumbColor={value ? '#FFFFFF' : '#F9FAFB'}
        ios_backgroundColor="#E5E7EB"
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />

      {/* Header - Consistent with Dashboard/Inventory/Cart */}
      <View style={styles.header}>
        {/* Decorative Pattern Circles */}
        <View style={styles.headerPattern}>
          <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <ChevronLeft size={isSmallScreen ? 20 : 24} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Settings</Text>
            <Text style={styles.headerSubtitle}>Manage your account & preferences</Text>
          </View>
          <View style={styles.placeholder} />
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {authLoading ? (
          <View style={{ paddingHorizontal: 18, paddingTop: 24 }}>
            <Skeleton width={60} height={14} borderRadius={4} style={{ marginBottom: 12 }} />
            <SkeletonCard style={[styles.profileCard, { flexDirection: 'row', alignItems: 'center' }]}>
              <Skeleton width={56} height={56} borderRadius={28} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Skeleton width={120} height={16} borderRadius={4} />
                <Skeleton width={160} height={12} borderRadius={4} style={{ marginTop: 6 }} />
              </View>
            </SkeletonCard>
            <Skeleton width={90} height={14} borderRadius={4} style={{ marginTop: 24, marginBottom: 12 }} />
            {[1, 2].map((i) => (
              <SkeletonCard key={i} style={[styles.settingsItem, { flexDirection: 'row', alignItems: 'center' }]}>
                <Skeleton width={40} height={40} borderRadius={12} />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Skeleton width={100} height={16} borderRadius={4} />
                  <Skeleton width={140} height={12} borderRadius={4} style={{ marginTop: 4 }} />
                </View>
              </SkeletonCard>
            ))}
          </View>
        ) : (
          <>
        <SettingsSection title="Profile">
          <TouchableOpacity style={styles.profileCard} activeOpacity={0.8}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <User size={isSmallScreen ? 28 : 32} color="#FFFFFF" strokeWidth={2} />
              </View>
              {/* Only show verified badge for non-store-manager users */}
              {user?.role !== UserRole.STORE_MANAGER && (
                <View style={styles.onlineBadge}>
                  <Check size={isSmallScreen ? 8 : 10} color="#FFFFFF" strokeWidth={3} />
                </View>
              )}
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user?.name || user?.email || 'User'}
              </Text>
              <Text style={styles.profileEmail} numberOfLines={1}>
                {user?.email || 'No email available'}
              </Text>
            </View>
            <ChevronRight size={isSmallScreen ? 18 : 20} color="#C7C7CC" strokeWidth={2} />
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
          <SettingsItem
            IconComponent={QrCode}
            title="Coupon Scanner"
            subtitle="Scan customer coupon QR codes to redeem"
            onPress={() => navigation.navigate('CouponScanner')}
          />
          <SettingsItem
            IconComponent={Receipt}
            title="Coupon Redemptions"
            subtitle="View all coupons redeemed at your store"
            onPress={() => navigation.navigate('CouponRedemptions')}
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
            style={[styles.logoutButton, (isLoggingOut || isDeletingAccount || isUpdatingEmail) && styles.buttonDisabled]} 
            activeOpacity={0.85}
            onPress={handleLogout}
            disabled={isLoggingOut || isDeletingAccount || isUpdatingEmail}
          >
            <View style={styles.buttonIconContainer}>
              <LogOut size={isSmallScreen ? 18 : 20} color="#DC2626" strokeWidth={2.5} />
            </View>
            <Text style={styles.logoutText}>
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.changeEmailButton, (isLoggingOut || isDeletingAccount || isUpdatingEmail) && styles.buttonDisabled]} 
            activeOpacity={0.85}
            onPress={handleOpenChangeEmail}
            disabled={isLoggingOut || isDeletingAccount || isUpdatingEmail}
          >
            <View style={styles.changeEmailButtonIconContainer}>
              <Mail size={isSmallScreen ? 18 : 20} color="#7C3AED" strokeWidth={2.5} />
            </View>
            <Text style={styles.changeEmailText}>
              {isUpdatingEmail ? 'Updating email...' : 'Change Email'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.deleteAccountButton, (isLoggingOut || isDeletingAccount || isUpdatingEmail) && styles.buttonDisabled]} 
            activeOpacity={0.85}
            onPress={handleDeleteAccount}
            disabled={isLoggingOut || isDeletingAccount || isUpdatingEmail}
          >
            <View style={styles.deleteButtonIconContainer}>
              <Trash2 size={isSmallScreen ? 18 : 20} color="#DC2626" strokeWidth={2.5} />
            </View>
            <Text style={styles.deleteAccountText}>
              {isDeletingAccount ? 'Deleting account...' : 'Delete Account'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.versionText}>Version 1.2.0 (Build 45)</Text>
        <View style={styles.bottomSpacer} />
          </>
        )}
      </ScrollView>

      {/* OTP Verification Modal */}
      <Modal
        visible={showOtpModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCloseOtpModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={styles.modalTitle}>Verify Your Email</Text>
              <TouchableOpacity
                onPress={handleCloseOtpModal}
                style={{ padding: 4 }}
              >
                <X size={24} color="#6B7280" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            {/* Message */}
            <Text style={styles.modalMessage}>
              We've sent a 6-digit verification code to{'\n'}
              <Text style={{ fontWeight: '700', color: '#1C1C1E' }}>
                {user?.email}
              </Text>
              {'\n\n'}Please enter the code to confirm account deletion.
            </Text>

            {/* OTP Input Container */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginBottom: 20,
                gap: 8,
              }}
            >
              {otp.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={otpRefs[index]}
                  style={[
                    {
                      flex: 1,
                      height: 56,
                      borderWidth: 1.5,
                      borderColor: otpError ? '#EF4444' : digit ? '#7C3AED' : '#E5E7EB',
                      borderRadius: 12,
                      fontSize: 24,
                      fontWeight: '700',
                      textAlign: 'center',
                      backgroundColor: '#F9FAFB',
                      color: '#1C1C1E',
                    },
                  ]}
                  value={digit}
                  onChangeText={(value) => handleOtpChange(index, value)}
                  onKeyPress={({ nativeEvent }) =>
                    handleOtpKeyPress(index, nativeEvent.key)
                  }
                  keyboardType="number-pad"
                  maxLength={1}
                  selectTextOnFocus
                  autoFocus={index === 0 && !otp[0]}
                />
              ))}
            </View>

            {/* Error Message */}
            {otpError ? (
              <Text
                style={{
                  color: '#EF4444',
                  fontSize: 14,
                  marginBottom: 16,
                  textAlign: 'center',
                }}
              >
                {otpError}
              </Text>
            ) : null}

            {/* Resend Code */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: 24,
              }}
            >
              <Text style={{ fontSize: 14, color: '#6B7280' }}>
                Didn't receive the code?{' '}
              </Text>
              <TouchableOpacity
                onPress={handleSendOtp}
                disabled={countdown > 0 || isSendingOtp}
                style={{ opacity: countdown > 0 || isSendingOtp ? 0.5 : 1 }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: '#7C3AED',
                  }}
                >
                  {countdown > 0
                    ? `Resend in ${countdown}s`
                    : isSendingOtp
                    ? 'Sending...'
                    : 'Resend Code'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Buttons */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={handleCloseOtpModal}
                disabled={isVerifyingOtp}
              >
                <Text style={styles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.modalButtonConfirm,
                  (otp.some((digit) => !digit) || isVerifyingOtp) &&
                    styles.modalButtonDisabled,
                ]}
                onPress={handleVerifyOtp}
                disabled={otp.some((digit) => !digit) || isVerifyingOtp}
              >
                {isVerifyingOtp ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalButtonConfirmText}>Verify</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Change Email Modal (new email + OTP) */}
      <Modal
        visible={showChangeEmailModal}
        transparent
        animationType="fade"
        onRequestClose={handleCloseChangeEmailModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={styles.modalTitle}>
                {changeEmailStep === 'email' ? 'Change Email' : 'Verify New Email'}
              </Text>
              <TouchableOpacity onPress={handleCloseChangeEmailModal} style={{ padding: 4 }}>
                <X size={24} color="#6B7280" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            {changeEmailStep === 'email' ? (
              <>
                <Text style={styles.modalMessage}>
                  Enter your new email address. We'll send a verification code to confirm.
                </Text>
                <TextInput
                  style={[styles.modalInput, { marginBottom: 12 }]}
                  placeholder="New email address"
                  placeholderTextColor="#9CA3AF"
                  value={newEmailInput}
                  onChangeText={(t) => { setNewEmailInput(t); setChangeEmailError(''); }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {changeEmailError ? (
                  <Text style={{ color: '#EF4444', fontSize: 14, marginBottom: 12 }}>{changeEmailError}</Text>
                ) : null}
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.modalButtonCancel]}
                    onPress={handleCloseChangeEmailModal}
                    disabled={isSendingChangeEmailOtp}
                  >
                    <Text style={styles.modalButtonCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.modalButtonConfirmChangeEmail]}
                    onPress={handleSendChangeEmailOtp}
                    disabled={isSendingChangeEmailOtp}
                  >
                    {isSendingChangeEmailOtp ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.modalButtonConfirmText}>Send code</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.modalMessage}>
                  We've sent a 6-digit code to{'\n'}
                  <Text style={{ fontWeight: '700', color: '#1C1C1E' }}>{newEmailInput.trim()}</Text>
                  {'\n\n'}Enter the code below.
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, gap: 8 }}>
                  {changeEmailOtp.map((digit, index) => (
                    <TextInput
                      key={index}
                      ref={changeEmailOtpRefs[index]}
                      style={[
                        {
                          flex: 1,
                          height: 56,
                          borderWidth: 1.5,
                          borderColor: changeEmailError ? '#EF4444' : digit ? '#7C3AED' : '#E5E7EB',
                          borderRadius: 12,
                          fontSize: 24,
                          fontWeight: '700',
                          textAlign: 'center',
                          backgroundColor: '#F9FAFB',
                          color: '#1C1C1E',
                        },
                      ]}
                      value={digit}
                      onChangeText={(v) => handleChangeEmailOtpChange(index, v)}
                      onKeyPress={({ nativeEvent }) => handleChangeEmailOtpKeyPress(index, nativeEvent.key)}
                      keyboardType="number-pad"
                      maxLength={1}
                      selectTextOnFocus
                    />
                  ))}
                </View>
                {changeEmailError ? (
                  <Text style={{ color: '#EF4444', fontSize: 14, marginBottom: 16, textAlign: 'center' }}>
                    {changeEmailError}
                  </Text>
                ) : null}
                <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 24 }}>
                  <Text style={{ fontSize: 14, color: '#6B7280' }}>Didn't receive the code? </Text>
                  <TouchableOpacity
                    onPress={handleSendChangeEmailOtp}
                    disabled={changeEmailCountdown > 0 || isSendingChangeEmailOtp}
                    style={{ opacity: changeEmailCountdown > 0 || isSendingChangeEmailOtp ? 0.5 : 1 }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#7C3AED' }}>
                      {changeEmailCountdown > 0 ? `Resend in ${changeEmailCountdown}s` : isSendingChangeEmailOtp ? 'Sending...' : 'Resend Code'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.modalButtonCancel]}
                    onPress={handleCloseChangeEmailModal}
                  >
                    <Text style={styles.modalButtonCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.modalButton,
                      styles.modalButtonConfirmChangeEmail,
                      (changeEmailOtp.some((d) => !d) && styles.modalButtonDisabled),
                    ]}
                    onPress={handleChangeEmailVerify}
                    disabled={changeEmailOtp.some((d) => !d)}
                  >
                    <Text style={styles.modalButtonConfirmText}>Verify</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Confirm update email modal */}
      <Modal
        visible={showChangeEmailConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={handleCloseChangeEmailConfirmModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update email?</Text>
            <Text style={styles.modalMessage}>
              Are you sure you want to update your email to{'\n'}
              <Text style={{ fontWeight: '700', color: '#1C1C1E' }}>{pendingNewEmail}</Text>
              ?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={handleCloseChangeEmailConfirmModal}
                disabled={isUpdatingEmail}
              >
                <Text style={styles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonConfirmChangeEmail]}
                onPress={handleConfirmUpdateEmail}
                disabled={isUpdatingEmail}
              >
                {isUpdatingEmail ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalButtonConfirmText}>Update</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default SettingsScreen;
