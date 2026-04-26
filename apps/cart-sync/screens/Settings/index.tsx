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
//           <IconComponent size={22} color="#166534" strokeWidth={2} />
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
//           <IconComponent size={22} color="#166534" strokeWidth={2} />
//         </View>
//         <View style={styles.itemTextContainer}>
//           <Text style={styles.itemTitle}>{title}</Text>
//           {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
//         </View>
//       </View>
//       <Switch
//         value={value}
//         onValueChange={onValueChange}
//         trackColor={{ false: '#E0E0E0', true: '#15803d' }}
//         thumbColor={value ? '#FFFFFF' : '#F4F4F4'}
//         ios_backgroundColor="#E0E0E0"
//       />
//     </View>
//   );

//   return (
//     <View style={styles.container}>
//       <StatusBar barStyle="light-content" backgroundColor="#166534" />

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

import React, { useState, ReactNode, useRef, Children } from 'react';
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
  StyleSheet,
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
  Coffee,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { styles } from './styles';
import { useAuth } from '../../hooks/useAuth';
import { session } from '../../services/utils';
import { useSession } from '../../contexts/SessionContext';
import { Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { userService } from '../../services';
import { Skeleton, SkeletonCard } from '../../components/SkeletonLoader';
import { ModalDimmedBackdrop } from '../../components/ModalDimmedBackdrop';
import { UserRole } from '@adipeli/shared-types/src/user';
import {
  getPushNotificationsEnabled,
  pushNotificationService,
  setPushNotificationsEnabled,
} from '../../services/pushNotification';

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
  const { user, isLoading: authLoading, refreshAuthInfo } = useAuth();
  const { refreshSession } = useSession();
  const [pushNotifications, setPushNotifications] = useState(true);
  const [isUpdatingPushNotifications, setIsUpdatingPushNotifications] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);

  // Profile action modal (Change Email / Change Password choice)
  const [showProfileActionModal, setShowProfileActionModal] = useState(false);

  // Change Password flow
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changePasswordError, setChangePasswordError] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
  const changeEmailConfirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  React.useEffect(() => {
    return () => {
      if (changeEmailConfirmTimerRef.current) {
        clearTimeout(changeEmailConfirmTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    let isMounted = true;
    const loadPushNotificationPreference = async () => {
      const enabled = await getPushNotificationsEnabled();
      if (isMounted) {
        setPushNotifications(enabled);
      }
    };
    loadPushNotificationPreference();
    return () => {
      isMounted = false;
    };
  }, []);

  const handlePushNotificationsToggle = async (enabled: boolean) => {
    if (isUpdatingPushNotifications) {
      return;
    }

    const previous = pushNotifications;
    setPushNotifications(enabled);
    setIsUpdatingPushNotifications(true);

    try {
      await setPushNotificationsEnabled(enabled);

      if (user?._id) {
        if (enabled) {
          await pushNotificationService.registerPushToken(user._id);
        } else {
          await pushNotificationService.unregisterPushToken(user._id);
          await pushNotificationService.clearAllNotifications();
        }
      }
    } catch (error) {
      console.error('[Settings] Failed to update push notification preference:', error);
      setPushNotifications(previous);
      await setPushNotificationsEnabled(previous);
      Alert.alert('Error', 'Failed to update notification preference. Please try again.');
    } finally {
      setIsUpdatingPushNotifications(false);
    }
  };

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
      const status = error?.response?.status;
      const serverMessage: string =
        (error?.response?.data?.message || error?.message || '').toString();

      let uiMessage = 'Invalid verification code. Please try again.';

      // OTP expired or not found (backend returns 404 for "OTP expired or not found")
      if (status === 404 || /expired|not found/i.test(serverMessage)) {
        uiMessage = 'This verification code has expired. Please request a new code.';
        setCountdown(0);
      } else if (/maximum.*attempts exceeded|too many.*attempts/i.test(serverMessage)) {
        uiMessage = 'Too many incorrect attempts. Please request a new code.';
        setCountdown(0);
      } else if (status === 400 && serverMessage) {
        // Wrong code (backend: "Invalid or expired verification code")
        uiMessage = serverMessage.includes('expired')
          ? 'This verification code has expired. Please request a new code.'
          : 'Incorrect verification code. Please check and try again, or request a new code.';
        if (serverMessage.includes('expired')) setCountdown(0);
      }

      setOtpError(uiMessage);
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

  // ----- Profile action (choice) modal -----
  const handleOpenProfileActionModal = () => {
    setShowProfileActionModal(true);
  };

  const handleCloseProfileActionModal = () => {
    setShowProfileActionModal(false);
  };

  const handleChooseChangeEmail = () => {
    setShowProfileActionModal(false);
    handleOpenChangeEmail();
  };

  const handleChooseChangePassword = () => {
    setShowProfileActionModal(false);
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setChangePasswordError('');
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setShowChangePasswordModal(true);
  };

  // ----- Change Password flow -----
  const handleCloseChangePasswordModal = () => {
    setShowChangePasswordModal(false);
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setChangePasswordError('');
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const handleUpdatePassword = async () => {
    const current = oldPassword.trim();
    const newP = newPassword.trim();
    const confirm = confirmPassword.trim();
    setChangePasswordError('');
    if (!current) {
      setChangePasswordError('Please enter your current password');
      return;
    }
    if (!newP) {
      setChangePasswordError('Please enter a new password');
      return;
    }
    if (newP.length < 6) {
      setChangePasswordError('New password must be at least 6 characters long');
      return;
    }
    if (newP !== confirm) {
      setChangePasswordError('New password and confirm password do not match');
      return;
    }
    if (!user?._id) {
      Alert.alert('Error', 'User information not available');
      return;
    }
    setIsUpdatingPassword(true);
    try {
      await userService.updatePassword(user._id, current, newP);
      handleCloseChangePasswordModal();
      Alert.alert('Password updated', 'Your password has been updated successfully.', [{ text: 'OK' }]);
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to update password. Please try again.';
      setChangePasswordError(msg);
      Alert.alert('Error', msg);
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // ----- Change Email flow -----
  const handleOpenChangeEmail = () => {
    if (changeEmailConfirmTimerRef.current) {
      clearTimeout(changeEmailConfirmTimerRef.current);
      changeEmailConfirmTimerRef.current = null;
    }
    setChangeEmailStep('email');
    setNewEmailInput('');
    setChangeEmailOtp(['', '', '', '', '', '']);
    setChangeEmailError('');
    setChangeEmailCountdown(0);
    setShowChangeEmailModal(true);
  };

  const handleCloseChangeEmailModal = () => {
    if (changeEmailConfirmTimerRef.current) {
      clearTimeout(changeEmailConfirmTimerRef.current);
      changeEmailConfirmTimerRef.current = null;
    }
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
    if (changeEmailConfirmTimerRef.current) {
      clearTimeout(changeEmailConfirmTimerRef.current);
    }
    // Wait for the close animation to finish before opening confirm modal.
    changeEmailConfirmTimerRef.current = setTimeout(() => {
      setShowChangeEmailConfirmModal(true);
      changeEmailConfirmTimerRef.current = null;
    }, 180);
  };

  const handleConfirmUpdateEmail = async () => {
    if (!pendingNewEmail || !pendingOtp) return;
    setIsUpdatingEmail(true);
    try {
      await userService.updateEmail(pendingNewEmail, pendingOtp);
      // Refresh auth so profile name/email update immediately in Settings
      await refreshAuthInfo({ silent: true });
      setShowChangeEmailConfirmModal(false);
      setPendingNewEmail('');
      setPendingOtp('');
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
    if (changeEmailConfirmTimerRef.current) {
      clearTimeout(changeEmailConfirmTimerRef.current);
      changeEmailConfirmTimerRef.current = null;
    }
    setShowChangeEmailConfirmModal(false);
    setPendingNewEmail('');
    setPendingOtp('');
    setChangeEmailOtp(['', '', '', '', '', '']);
  };

  const SettingsSection = ({ title, children }: SettingsSectionProps) => {
    const rows = Children.toArray(children).filter((c) => c != null && c !== false);
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.sectionContent}>
          {rows.map((child, index) => (
            <React.Fragment key={index}>
              {child}
              {index < rows.length - 1 ? <View style={styles.rowSeparator} /> : null}
            </React.Fragment>
          ))}
        </View>
      </View>
    );
  };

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
          <IconComponent size={isSmallScreen ? 20 : 22} color="#166534" strokeWidth={2} />
        </View>
        <View style={styles.itemTextContainer}>
          <Text style={styles.itemTitle}>{title}</Text>
          {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightElement || (
        <ChevronRight size={isSmallScreen ? 18 : 20} color="#CBD5E1" strokeWidth={2.2} />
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
          <IconComponent size={isSmallScreen ? 20 : 22} color="#166534" strokeWidth={2} />
        </View>
        <View style={styles.itemTextContainer}>
          <Text style={styles.itemTitle}>{title}</Text>
          {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={isUpdatingPushNotifications}
        trackColor={{ false: '#E5E7EB', true: '#15803d' }}
        thumbColor={value ? '#FFFFFF' : '#F9FAFB'}
        ios_backgroundColor="#E5E7EB"
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      {/* Header — gradient + pattern aligned with Store Setup / tabs */}
      <View style={styles.header}>
        <LinearGradient
          colors={['#15803d', '#166534', '#14532d']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        />
        <View style={styles.headerPattern} pointerEvents="none">
          <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
          <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
          <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        </View>
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ChevronLeft size={isSmallScreen ? 22 : 24} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Settings</Text>
            <Text style={styles.headerSubtitle}>Account, store & preferences</Text>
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
            <SkeletonCard
              style={StyleSheet.flatten([
                styles.profileCard,
                { flexDirection: 'row', alignItems: 'center' },
              ])}
            >
              <Skeleton width={56} height={56} borderRadius={28} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Skeleton width={120} height={16} borderRadius={4} />
                <Skeleton width={160} height={12} borderRadius={4} style={{ marginTop: 6 }} />
              </View>
            </SkeletonCard>
            <Skeleton width={90} height={14} borderRadius={4} style={{ marginTop: 24, marginBottom: 12 }} />
            {[1, 2].map((i) => (
              <SkeletonCard
                key={i}
                style={StyleSheet.flatten([
                  styles.settingsItem,
                  { flexDirection: 'row', alignItems: 'center' },
                ])}
              >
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
              <TouchableOpacity
                style={styles.profileCard}
                activeOpacity={0.8}
                onPress={handleOpenProfileActionModal}
                disabled={isUpdatingEmail || isUpdatingPassword}
              >
                <View style={styles.avatarContainer}>
                  <View style={styles.avatar}>
                    <User size={isSmallScreen ? 28 : 32} color="#FFFFFF" strokeWidth={2} />
                  </View>
                  {/* Verified badge - same for owner and store manager */}
                  <View style={styles.onlineBadge}>
                    <Check size={isSmallScreen ? 8 : 10} color="#FFFFFF" strokeWidth={3} />
                  </View>
                </View>
                <View style={styles.profileInfo}>
                  <Text style={styles.profileName} numberOfLines={1}>
                    {user?.name || user?.email || 'User'}
                  </Text>
                  <Text style={styles.profileEmail} numberOfLines={1}>
                    {user?.email || 'No email available'}
                  </Text>
                </View>
                <ChevronRight size={isSmallScreen ? 18 : 20} color="#CBD5E1" strokeWidth={2.2} />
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
                IconComponent={Coffee}
                title="Coffee Streak Program"
                subtitle="Manage store loyalty streaks and free coffee rewards"
                onPress={() => navigation.navigate('CoffeeStreakProgram')}
              />
              <SettingsItem
                IconComponent={Sparkles}
                title="Special deals"
                subtitle="Banners in Find — photo or AI"
                onPress={() => navigation.navigate('StoreAdCreator')}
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
                onValueChange={handlePushNotificationsToggle}
              />
            </SettingsSection>

            {/* Support */}
            <SettingsSection title="Support">
              <SettingsItem
                IconComponent={HelpCircle}
                title="Help Center"
                subtitle="FAQs and guides"
                onPress={() => navigation.navigate('HelpCenter')}
              />
              <SettingsItem
                IconComponent={MessageCircle}
                title="Contact Support"
                subtitle="Get help from our team"
                onPress={() => navigation.navigate('ContactSupport')}
              />
              <SettingsItem
                IconComponent={Star}
                title="Rate App"
                subtitle="Share your feedback"
              />
              <SettingsItem
                IconComponent={Shield}
                title="Privacy Policy"
                subtitle="How we protect your data"
                onPress={() => navigation.navigate('PrivacyPolicy')}
              />
              <SettingsItem
                IconComponent={FileText}
                title="Terms of Service"
                subtitle="Terms and conditions"
                onPress={() => navigation.navigate('TermsService')}
              />
            </SettingsSection>

            {/* Account Actions */}
            <View style={styles.accountActionsSection}>
              <Text style={styles.accountActionsLabel}>Session & data</Text>
              <TouchableOpacity
                style={[styles.logoutButton, (isLoggingOut || isDeletingAccount) && styles.buttonDisabled]}
                activeOpacity={0.85}
                onPress={handleLogout}
                disabled={isLoggingOut || isDeletingAccount}
              >
                <View style={styles.buttonIconContainer}>
                  <LogOut size={isSmallScreen ? 18 : 20} color="#475569" strokeWidth={2.5} />
                </View>
                <Text style={styles.logoutText}>
                  {isLoggingOut ? 'Logging out...' : 'Logout'}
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

      {/* Profile action modal: Change Email or Change Password */}
      <Modal
        visible={showProfileActionModal}
        transparent
        animationType="slide"
        onRequestClose={handleCloseProfileActionModal}
      >
        <ModalDimmedBackdrop
          onRequestClose={handleCloseProfileActionModal}
          contentLayout="bottom"
          contentContainerStyle={styles.profileActionSheetContainer}
        >
          <View style={styles.profileActionSheet}>
            <View style={styles.profileActionSheetHandle} />
            <View style={styles.profileActionSheetInner}>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 4 }}>
                <TouchableOpacity onPress={handleCloseProfileActionModal} style={{ padding: 6 }} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                  <X size={22} color="#9CA3AF" strokeWidth={2} />
                </TouchableOpacity>
              </View>
              <View style={styles.changeEmailModalHeader}>
                <View style={styles.changeEmailModalIconWrap}>
                  <Sparkles size={26} color="#166534" strokeWidth={2.1} />
                </View>
                <Text style={styles.changeEmailModalTitle}>Account</Text>
                <Text style={styles.changeEmailModalSubtitle}>
                  Update your email or password
                </Text>
              </View>
              <TouchableOpacity
                style={styles.profileActionOption}
                onPress={handleChooseChangeEmail}
                activeOpacity={0.85}
              >
                <View style={[styles.profileActionOptionIcon, styles.profileActionOptionIconEmail]}>
                  <Mail size={20} color="#166534" strokeWidth={2.1} />
                </View>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.profileActionOptionTitle}>Change Email</Text>
                  <Text style={styles.profileActionOptionSubtitle}>Update your account email with OTP verification</Text>
                </View>
                <ChevronRight size={20} color="#9CA3AF" strokeWidth={2} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.profileActionOption}
                onPress={handleChooseChangePassword}
                activeOpacity={0.85}
              >
                <View style={[styles.profileActionOptionIcon, styles.profileActionOptionIconPassword]}>
                  <Shield size={20} color="#1E40AF" strokeWidth={2.1} />
                </View>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.profileActionOptionTitle}>Change Password</Text>
                  <Text style={styles.profileActionOptionSubtitle}>Set a new password using your current password</Text>
                </View>
                <ChevronRight size={20} color="#9CA3AF" strokeWidth={2} />
              </TouchableOpacity>
            </View>
          </View>
        </ModalDimmedBackdrop>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={showChangePasswordModal}
        transparent
        animationType="fade"
        onRequestClose={handleCloseChangePasswordModal}
        statusBarTranslucent
      >
        <ModalDimmedBackdrop onRequestClose={handleCloseChangePasswordModal}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ width: '100%' }}
            keyboardVerticalOffset={0}
            pointerEvents="box-none"
          >
            <View style={styles.changeEmailModalContent}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
              >
                <View style={styles.changeEmailModalInner}>
                  <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 4 }}>
                    <TouchableOpacity onPress={handleCloseChangePasswordModal} style={{ padding: 6 }} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                      <X size={22} color="#9CA3AF" strokeWidth={2} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.changeEmailModalHeader}>
                    <View style={[styles.changeEmailModalIconWrap, { backgroundColor: '#DBEAFE' }]}>
                      <Lock size={28} color="#2563EB" strokeWidth={2} />
                    </View>
                    <Text style={styles.changeEmailModalTitle}>Change Password</Text>
                    <Text style={styles.changeEmailModalSubtitle}>
                      Enter your current password and choose a new one.
                    </Text>
                  </View>
                  <View style={styles.changeEmailInputWrap}>
                    <Lock size={20} color="#9CA3AF" strokeWidth={2} style={{ marginRight: 10 }} />
                    <TextInput
                      style={styles.changeEmailInput}
                      placeholder="Current password"
                      placeholderTextColor="#9CA3AF"
                      value={oldPassword}
                      onChangeText={(t) => { setOldPassword(t); setChangePasswordError(''); }}
                      secureTextEntry={!showCurrentPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TouchableOpacity
                      style={styles.passwordToggleButton}
                      onPress={() => setShowCurrentPassword((prev) => !prev)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      {showCurrentPassword ? (
                        <EyeOff size={18} color="#6B7280" strokeWidth={2} />
                      ) : (
                        <Eye size={18} color="#6B7280" strokeWidth={2} />
                      )}
                    </TouchableOpacity>
                  </View>
                  <View style={styles.changeEmailInputWrap}>
                    <Lock size={20} color="#9CA3AF" strokeWidth={2} style={{ marginRight: 10 }} />
                    <TextInput
                      style={styles.changeEmailInput}
                      placeholder="New password (min 6 characters)"
                      placeholderTextColor="#9CA3AF"
                      value={newPassword}
                      onChangeText={(t) => { setNewPassword(t); setChangePasswordError(''); }}
                      secureTextEntry={!showNewPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TouchableOpacity
                      style={styles.passwordToggleButton}
                      onPress={() => setShowNewPassword((prev) => !prev)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      {showNewPassword ? (
                        <EyeOff size={18} color="#6B7280" strokeWidth={2} />
                      ) : (
                        <Eye size={18} color="#6B7280" strokeWidth={2} />
                      )}
                    </TouchableOpacity>
                  </View>
                  <View style={styles.changeEmailInputWrap}>
                    <Lock size={20} color="#9CA3AF" strokeWidth={2} style={{ marginRight: 10 }} />
                    <TextInput
                      style={styles.changeEmailInput}
                      placeholder="Confirm new password"
                      placeholderTextColor="#9CA3AF"
                      value={confirmPassword}
                      onChangeText={(t) => { setConfirmPassword(t); setChangePasswordError(''); }}
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TouchableOpacity
                      style={styles.passwordToggleButton}
                      onPress={() => setShowConfirmPassword((prev) => !prev)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} color="#6B7280" strokeWidth={2} />
                      ) : (
                        <Eye size={18} color="#6B7280" strokeWidth={2} />
                      )}
                    </TouchableOpacity>
                  </View>
                  {changePasswordError ? (
                    <Text style={styles.changeEmailErrorText}>{changePasswordError}</Text>
                  ) : null}
                  <View style={styles.changeEmailModalActions}>
                    <TouchableOpacity
                      style={[styles.modalButton, styles.modalButtonCancel]}
                      onPress={handleCloseChangePasswordModal}
                      disabled={isUpdatingPassword}
                    >
                      <Text style={styles.modalButtonCancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.modalButton, styles.modalButtonConfirmChangeEmail]}
                      onPress={handleUpdatePassword}
                      disabled={isUpdatingPassword}
                    >
                      {isUpdatingPassword ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.modalButtonConfirmText}>Update</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </ModalDimmedBackdrop>
      </Modal>

      {/* Delete Account – OTP Verification Modal */}
      <Modal
        visible={showOtpModal}
        transparent
        animationType="fade"
        onRequestClose={handleCloseOtpModal}
        statusBarTranslucent
      >
        <ModalDimmedBackdrop onRequestClose={handleCloseOtpModal}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ width: '100%' }}
            keyboardVerticalOffset={0}
            pointerEvents="box-none"
          >
            <View style={styles.deleteModalContent}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
              >
                <View style={styles.changeEmailModalInner}>
                  <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 4 }}>
                    <TouchableOpacity onPress={handleCloseOtpModal} style={{ padding: 6 }} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                      <X size={22} color="#9CA3AF" strokeWidth={2} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.changeEmailModalHeader}>
                    <View style={styles.deleteModalIconWrap}>
                      <Trash2 size={28} color="#DC2626" strokeWidth={2} />
                    </View>
                    <Text style={styles.changeEmailModalTitle}>Verify your email</Text>
                    <Text style={styles.changeEmailModalSubtitle}>
                      We sent a 6-digit code to {user?.email}. Enter it below to confirm account deletion.
                    </Text>
                  </View>

                  <View style={styles.changeEmailOtpRow}>
                    {otp.map((digit, index) => (
                      <View
                        key={index}
                        style={[
                          styles.changeEmailOtpBox,
                          digit ? styles.deleteOtpBoxFilled : null,
                          otpError ? styles.changeEmailOtpBoxError : null,
                        ]}
                      >
                        <TextInput
                          ref={otpRefs[index]}
                          style={styles.changeEmailOtpInput}
                          value={digit}
                          onChangeText={(value) => handleOtpChange(index, value)}
                          onKeyPress={({ nativeEvent }) => handleOtpKeyPress(index, nativeEvent.key)}
                          keyboardType="number-pad"
                          maxLength={1}
                          selectTextOnFocus
                          placeholder=""
                          autoFocus={index === 0 && !otp[0]}
                        />
                      </View>
                    ))}
                  </View>
                  {otpError ? (
                    <Text style={[styles.changeEmailErrorText, { textAlign: 'center' }]}>{otpError}</Text>
                  ) : null}
                  <View style={styles.changeEmailResendRow}>
                    <Text style={styles.changeEmailResendText}>Didn't receive the code?</Text>
                    <TouchableOpacity
                      onPress={handleSendOtp}
                      disabled={countdown > 0 || isSendingOtp}
                      style={{ opacity: countdown > 0 || isSendingOtp ? 0.5 : 1 }}
                    >
                      <Text style={[styles.changeEmailResendLink, { color: '#DC2626' }]}>
                        {countdown > 0 ? `Resend in ${countdown}s` : isSendingOtp ? 'Sending...' : 'Resend code'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.changeEmailModalActions}>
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
                        (otp.some((d) => !d) || isVerifyingOtp) && styles.modalButtonDisabled,
                      ]}
                      onPress={handleVerifyOtp}
                      disabled={otp.some((d) => !d) || isVerifyingOtp}
                    >
                      {isVerifyingOtp ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.modalButtonConfirmText}>Verify & delete</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </ModalDimmedBackdrop>
      </Modal>

      {/* Change Email Modal (new email + OTP) */}
      <Modal
        visible={showChangeEmailModal}
        transparent
        animationType="fade"
        onRequestClose={handleCloseChangeEmailModal}
        statusBarTranslucent
      >
        <ModalDimmedBackdrop onRequestClose={handleCloseChangeEmailModal}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ width: '100%' }}
            keyboardVerticalOffset={0}
            pointerEvents="box-none"
          >
            <View style={styles.changeEmailModalContent}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
              >
                <View style={styles.changeEmailModalInner}>
                  <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 4 }}>
                    <TouchableOpacity onPress={handleCloseChangeEmailModal} style={{ padding: 6 }} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                      <X size={22} color="#9CA3AF" strokeWidth={2} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.changeEmailModalHeader}>
                    <View style={styles.changeEmailModalIconWrap}>
                      <Mail size={28} color="#166534" strokeWidth={2} />
                    </View>
                    <Text style={styles.changeEmailModalTitle}>
                      {changeEmailStep === 'email' ? 'Change Email' : 'Verify New Email'}
                    </Text>
                    <Text style={styles.changeEmailModalSubtitle}>
                      {changeEmailStep === 'email'
                        ? "Enter your new email and we'll send a verification code to confirm."
                        : `We sent a 6-digit code to ${newEmailInput.trim()}. Enter it below.`}
                    </Text>
                  </View>

                  {changeEmailStep === 'email' ? (
                    <>
                      <View style={styles.changeEmailInputWrap}>
                        <View style={styles.changeEmailInputIcon}>
                          <Mail size={20} color="#9CA3AF" strokeWidth={2} />
                        </View>
                        <TextInput
                          style={styles.changeEmailInput}
                          placeholder="name@example.com"
                          placeholderTextColor="#9CA3AF"
                          value={newEmailInput}
                          onChangeText={(t) => { setNewEmailInput(t); setChangeEmailError(''); }}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          autoCorrect={false}
                        />
                      </View>
                      {changeEmailError ? (
                        <Text style={styles.changeEmailErrorText}>{changeEmailError}</Text>
                      ) : null}
                      <View style={styles.changeEmailModalActions}>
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
                      <View style={styles.changeEmailOtpRow}>
                        {changeEmailOtp.map((digit, index) => (
                          <View
                            key={index}
                            style={[
                              styles.changeEmailOtpBox,
                              digit ? styles.changeEmailOtpBoxFilled : null,
                              changeEmailError ? styles.changeEmailOtpBoxError : null,
                            ]}
                          >
                            <TextInput
                              ref={changeEmailOtpRefs[index]}
                              style={styles.changeEmailOtpInput}
                              value={digit}
                              onChangeText={(v) => handleChangeEmailOtpChange(index, v)}
                              onKeyPress={({ nativeEvent }) => handleChangeEmailOtpKeyPress(index, nativeEvent.key)}
                              keyboardType="number-pad"
                              maxLength={1}
                              selectTextOnFocus
                              placeholder=""
                            />
                          </View>
                        ))}
                      </View>
                      {changeEmailError ? (
                        <Text style={[styles.changeEmailErrorText, { textAlign: 'center' }]}>{changeEmailError}</Text>
                      ) : null}
                      <View style={styles.changeEmailResendRow}>
                        <Text style={styles.changeEmailResendText}>Didn't receive the code?</Text>
                        <TouchableOpacity
                          onPress={handleSendChangeEmailOtp}
                          disabled={changeEmailCountdown > 0 || isSendingChangeEmailOtp}
                          style={{ opacity: changeEmailCountdown > 0 || isSendingChangeEmailOtp ? 0.5 : 1 }}
                        >
                          <Text style={styles.changeEmailResendLink}>
                            {changeEmailCountdown > 0 ? `Resend in ${changeEmailCountdown}s` : isSendingChangeEmailOtp ? 'Sending...' : 'Resend code'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                      <View style={styles.changeEmailModalActions}>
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
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </ModalDimmedBackdrop>
      </Modal>

      {/* Confirm update email modal */}
      <Modal
        visible={showChangeEmailConfirmModal}
        transparent
        animationType="fade"
        onRequestClose={handleCloseChangeEmailConfirmModal}
      >
        <ModalDimmedBackdrop onRequestClose={handleCloseChangeEmailConfirmModal}>
          <View style={styles.changeEmailModalContent}>
            <View style={[styles.changeEmailModalInner, styles.changeEmailConfirmContent]}>
              <View style={styles.changeEmailModalHeader}>
                <View style={styles.changeEmailModalIconWrap}>
                  <Mail size={28} color="#166534" strokeWidth={2} />
                </View>
                <Text style={styles.changeEmailModalTitle}>Update email?</Text>
                <Text style={styles.changeEmailModalSubtitle}>
                  Your account email will be changed to
                </Text>
                <Text style={styles.changeEmailConfirmEmail}>{pendingNewEmail}</Text>
              </View>
              <View style={styles.changeEmailModalActions}>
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
                    <Text style={styles.modalButtonConfirmText}>Update email</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ModalDimmedBackdrop>
      </Modal>
    </View>
  );
};

export default SettingsScreen;
