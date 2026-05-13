import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Trash2, X, Mail } from 'lucide-react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { styles } from './styles';
import { useAuth } from '../../hooks/useAuth';
import { session } from '../../services/utils';
import { useSession } from '../../contexts/SessionContext';
import { Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { userService } from '../../services';
import { ModalDimmedBackdrop } from '../../components/ModalDimmedBackdrop';
import {
  getPushNotificationsEnabled,
  pushNotificationService,
  setPushNotificationsEnabled,
} from '../../services/pushNotification';
import SettingsFigmaView from './SettingsFigmaView';
import AccountModal from './AccountModal';
import ChangeEmailModal from './ChangeEmailModal';
import ChangePasswordModal from './ChangePasswordModal';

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

  const handleChangeEmailModalClose = () => {
    handleCloseChangeEmailModal();
    setShowProfileActionModal(true);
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

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <StatusBar barStyle="light-content" backgroundColor="#083b30" />

      <SettingsFigmaView
        authLoading={authLoading}
        userName={user?.name || user?.email || 'User'}
        userEmail={user?.email || 'No email available'}
        pushEnabled={pushNotifications}
        isUpdatingPush={isUpdatingPushNotifications}
        isLoggingOut={isLoggingOut}
        isDeletingAccount={isDeletingAccount}
        isUpdatingEmail={isUpdatingEmail}
        onBack={() => navigation.goBack()}
        onAccountPress={handleOpenProfileActionModal}
        onManageStore={() => navigation.navigate('store-setup')}
        onCoffeeStreak={() => navigation.navigate('CoffeeStreakProgram')}
        onSpecialDeals={() => navigation.navigate('StoreAdCreator')}
        onNotifications={() => navigation.navigate('AppTabs', { screen: 'alerts' })}
        onPushToggle={handlePushNotificationsToggle}
        onHelpCenter={() => navigation.navigate('HelpCenter')}
        onContactSupport={() => navigation.navigate('ContactSupport')}
        onRateApp={() => {}}
        onPrivacyPolicy={() => navigation.navigate('PrivacyPolicy')}
        onTermsOfService={() => navigation.navigate('TermsService')}
        onDeleteAccount={handleDeleteAccount}
        onLogout={handleLogout}
      />

      <AccountModal
        visible={showProfileActionModal}
        onRequestClose={handleCloseProfileActionModal}
        onChangeEmailPress={handleChooseChangeEmail}
        onChangePasswordPress={handleChooseChangePassword}
      />

      <ChangeEmailModal
        visible={showChangeEmailModal}
        step={changeEmailStep}
        email={newEmailInput}
        onEmailChange={(t) => {
          setNewEmailInput(t);
          setChangeEmailError('');
        }}
        otp={changeEmailOtp}
        onOtpChange={handleChangeEmailOtpChange}
        onOtpKeyPress={handleChangeEmailOtpKeyPress}
        otpRefs={changeEmailOtpRefs}
        error={changeEmailError}
        countdown={changeEmailCountdown}
        isSending={isSendingChangeEmailOtp}
        onRequestClose={handleChangeEmailModalClose}
        onSendCode={handleSendChangeEmailOtp}
        onVerify={handleChangeEmailVerify}
        onResend={handleSendChangeEmailOtp}
      />

      <ChangePasswordModal
        visible={showChangePasswordModal}
        currentPassword={oldPassword}
        newPassword={newPassword}
        confirmPassword={confirmPassword}
        onCurrentPasswordChange={(t) => {
          setOldPassword(t);
          setChangePasswordError('');
        }}
        onNewPasswordChange={(t) => {
          setNewPassword(t);
          setChangePasswordError('');
        }}
        onConfirmPasswordChange={(t) => {
          setConfirmPassword(t);
          setChangePasswordError('');
        }}
        showCurrent={showCurrentPassword}
        showNew={showNewPassword}
        showConfirm={showConfirmPassword}
        onToggleShowCurrent={() => setShowCurrentPassword((p) => !p)}
        onToggleShowNew={() => setShowNewPassword((p) => !p)}
        onToggleShowConfirm={() => setShowConfirmPassword((p) => !p)}
        error={changePasswordError}
        isUpdating={isUpdatingPassword}
        onRequestClose={() => {
          handleCloseChangePasswordModal();
          setShowProfileActionModal(true);
        }}
        onUpdate={handleUpdatePassword}
      />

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
