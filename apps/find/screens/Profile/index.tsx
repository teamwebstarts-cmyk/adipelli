import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Trash2, X } from 'lucide-react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';
import { ProfileScreenSkeleton } from '@/components/skeleton/ProfileScreenSkeleton';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';
import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';

import {
  SETTINGS_GENERAL_ITEMS,
  SETTINGS_LAYOUT,
  SETTINGS_QUICK_ACTIONS,
  SETTINGS_SESSION_ITEMS,
  type SettingsMenuItem,
} from './settingsScreenAssets';
import {
  SettingsDivider,
  SettingsMenuRow,
  SettingsProfileCard,
  SettingsQuickActionCard,
  SettingsSectionLabel,
  SettingsBackButton,
} from './settingsFigmaUi';
import {
  ProfileAccountSheets,
  type ProfileAccountSheetBindings,
  type ProfileAccountSheetMode,
} from './profileAccountFigmaUi';
import { styles } from './styles';
import { session, pushNotificationService, userService } from '../../services';
import CustomAlert from '../../components/CustomAlert';
import { IUser } from '@adipeli/shared-types/src/user';

/** Mirror of the streak-service flag — keeps the dev row out of release builds. */
const USE_MOCK_STREAK =
  typeof process !== 'undefined' &&
  !!(
    process.env.EXPO_PUBLIC_USE_MOCK_STREAK &&
    process.env.EXPO_PUBLIC_USE_MOCK_STREAK !== '0' &&
    process.env.EXPO_PUBLIC_USE_MOCK_STREAK !== 'false'
  );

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
    '#166534', '#166534', '#14532d', '#14532d',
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
  // Coupon badge disabled — Rewards & Offers rework (was: available coupon count for menu badge)
  // const [availableCouponsCount, setAvailableCouponsCount] = useState<number | null>(null);

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info' | 'confirm';
    onConfirm?: () => void;
    onClose?: () => void;
    confirmText?: string;
    cancelText?: string;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  // Delete account: OTP modal state
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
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

  // FYNGO account sheets (email / password / OTP)
  const [accountSheetMode, setAccountSheetMode] = useState<ProfileAccountSheetMode>(null);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changePasswordError, setChangePasswordError] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [newContactValue, setNewContactValue] = useState('');
  const [accountOtp, setAccountOtp] = useState('');
  const [changeContactOtpError, setChangeContactOtpError] = useState('');
  const [changeContactCountdown, setChangeContactCountdown] = useState(0);
  const [isSendingChangeOtp, setIsSendingChangeOtp] = useState(false);
  const [isUpdatingContact, setIsUpdatingContact] = useState(false);
  const [pendingContactUpdate, setPendingContactUpdate] = useState<{ type: 'email'; value: string; otp: string } | null>(null);

  // const fetchAvailableCoupons = async () => {
  //   try {
  //     const userData = await session.getUser();
  //     if (userData?.role === 'customer') {
  //       const { couponService } = await import('../../services/coupon');
  //       const available = await couponService.getAvailable();
  //       setAvailableCouponsCount(Array.isArray(available) ? available.length : 0);
  //     } else {
  //       setAvailableCouponsCount(0);
  //     }
  //   } catch (error: any) {
  //     if (error?.response?.status !== 403) {
  //       console.warn("Failed to fetch available coupons count", error?.message);
  //     }
  //     setAvailableCouponsCount(0);
  //   }
  // };

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const userData = await session.getUser();
          if (active) setUser(userData);
        } catch (error) {
          console.warn('Failed to fetch user data', error);
        } finally {
          if (active) setLoading(false);
        }
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  // Countdown for OTP resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Countdown for change contact OTP resend
  useEffect(() => {
    if (changeContactCountdown > 0) {
      const timer = setTimeout(() => setChangeContactCountdown(changeContactCountdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [changeContactCountdown]);

  const performLogout = async () => {
    try {
      const userData = await session.getUser();
      if (userData?._id) {
        await pushNotificationService.unregisterPushToken(userData._id);
      }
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
      onConfirm: performLogout,
      confirmText: 'Log Out',
      cancelText: 'Cancel',
    });
  };

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleCloseOtpModal = () => {
    setShowOtpModal(false);
    setOtp(['', '', '', '', '', '']);
    setOtpError('');
    setCountdown(0);
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value && !/^\d+$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setOtpError('');
    if (value && index < 5) otpRefs[index + 1].current?.focus();
    if (newOtp.every((d) => d !== '') && index === 5) handleVerifyOtp();
  };

  const handleOtpKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !otp[index] && index > 0) otpRefs[index - 1].current?.focus();
  };

  const handleSendOtp = async () => {
    const hasEmail = !!user?.email;
    const hasPhone = !!user?.phone;
    if (!hasEmail && !hasPhone) return;
    setIsSendingOtp(true);
    setOtpError('');
    try {
      if (hasEmail) {
        await userService.sendVerificationCodeForDeletion();
      } else {
        await userService.sendPhoneVerificationCodeForDeletion();
      }
      setCountdown(60);
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'Failed to send verification code.';
      setOtpError(msg);
      setAlertConfig({ visible: true, title: 'Error', message: msg, type: 'error', onClose: () => setAlertConfig((p) => ({ ...p, visible: false })) });
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const otpString = otp.join('');
    const hasEmail = !!user?.email;
    const hasPhone = !!user?.phone;
    if (otpString.length !== 6) {
      setOtpError('Please enter the complete 6-digit code');
      return;
    }
    if (!hasEmail && !hasPhone) {
      setOtpError('User contact not available');
      return;
    }
    setIsVerifyingOtp(true);
    setOtpError('');
    try {
      if (hasEmail) {
        await userService.verifyEmail(user!.email!, otpString);
      } else {
        await userService.verifyPhone(user!.phone!, otpString);
      }
      setShowOtpModal(false);
      setOtp(['', '', '', '', '', '']);
      showDeleteConfirmation();
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        (typeof error?.message === 'string' && !/request failed|status code/i.test(error.message) ? error.message : null) ||
        'Invalid or expired verification code. Please request a new code and try again.';
      setOtpError(msg);
      setAlertConfig({
        visible: true,
        title: 'Verification Failed',
        message: msg,
        type: 'error',
        onClose: () => setAlertConfig((p) => ({ ...p, visible: false })),
      });
      setOtp(['', '', '', '', '', '']);
      otpRefs[0].current?.focus();
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const showDeleteConfirmation = () => {
    setAlertConfig({
      visible: true,
      title: 'Delete Account',
      message: 'Are you sure you want to delete your account? This action cannot be undone. Your account and all associated data will be permanently removed.',
      type: 'confirm',
      confirmText: 'Yes',
      cancelText: 'No',
      onConfirm: performDeleteAccount,
    });
  };

  const performDeleteAccount = async () => {
    if (!user?._id) return;
    setIsDeletingAccount(true);
    try {
      try {
        await pushNotificationService.unregisterPushToken(user._id);
      } catch (_) { }
      await userService.deleteAccount(user._id);
      try {
        await AsyncStorage.removeItem('authInfo');
        const keys = await AsyncStorage.getAllKeys();
        const authKeys = keys.filter(
          (k) => k.includes('auth') || k.includes('token') || k.includes('session') || (k.includes('user_') && k.includes('_has_logged_in'))
        );
        if (authKeys.length > 0) await AsyncStorage.multiRemove(authKeys);
      } catch (_) { }
      try {
        await session.end();
      } catch (_) { }
      setAlertConfig({
        visible: true,
        title: 'Account Deleted',
        message: 'Your account and all associated data have been permanently deleted.',
        type: 'success',
        onClose: () => {
          setAlertConfig((p) => ({ ...p, visible: false }));
          navigation.reset({ index: 0, routes: [{ name: 'sign-in' }] });
        },
      });
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'Failed to delete account. Please try again.';
      setAlertConfig({ visible: true, title: 'Error', message: msg, type: 'error', onClose: () => setAlertConfig((p) => ({ ...p, visible: false })) });
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleDeleteAccount = () => {
    const hasEmail = !!user?.email;
    const hasPhone = !!user?.phone;
    if (!user?._id || (!hasEmail && !hasPhone)) {
      setAlertConfig({ visible: true, title: 'Error', message: 'User information not available', type: 'error', onClose: () => setAlertConfig((p) => ({ ...p, visible: false })) });
      return;
    }
    setOtp(['', '', '', '', '', '']);
    setOtpError('');
    setCountdown(0);
    setShowOtpModal(true);
    setIsSendingOtp(true);
    const sendOtp = hasEmail ? userService.sendVerificationCodeForDeletion() : userService.sendPhoneVerificationCodeForDeletion();
    sendOtp.then(() => setCountdown(60)).catch((error: any) => {
      const msg = error?.response?.data?.message || error?.message || 'Failed to send verification code.';
      setOtpError(msg);
      setAlertConfig({ visible: true, title: 'Error', message: msg, type: 'error', onClose: () => setAlertConfig((p) => ({ ...p, visible: false })) });
    }).finally(() => setIsSendingOtp(false));
  };

  const handleCloseAccountSheets = useCallback(() => {
    setAccountSheetMode(null);
    setNewContactValue('');
    setAccountOtp('');
    setChangeContactOtpError('');
    setChangeContactCountdown(0);
    setPendingContactUpdate(null);
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setChangePasswordError('');
  }, []);

  const handleSendChangeContactOtp = async () => {
    const value = newContactValue.trim();
    if (!value) {
      setChangeContactOtpError('Please enter your new email');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      setChangeContactOtpError('Please enter a valid email address');
      return;
    }
    const contactValue = value;
    setIsSendingChangeOtp(true);
    setChangeContactOtpError('');
    try {
      await userService.sendVerificationCode(contactValue);
      setAccountSheetMode('verifyOtp');
      setChangeContactCountdown(60);
      setAccountOtp('');
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'Failed to send verification code to email.';
      setChangeContactOtpError(msg);
    } finally {
      setIsSendingChangeOtp(false);
    }
  };

  const handleChangeContactVerifyAndConfirm = () => {
    const otpString = accountOtp.trim();
    if (otpString.length !== 6) {
      setChangeContactOtpError('Please enter the complete 6-digit code');
      return;
    }
    setChangeContactOtpError('');
    const contactValue = newContactValue.trim();
    const pendingData = { type: 'email' as const, value: contactValue, otp: otpString };
    setPendingContactUpdate(pendingData);
    setAlertConfig({
      visible: true,
      title: 'Update contact',
      message: 'Are you sure you want to update your email?',
      type: 'confirm',
      confirmText: 'Yes, update',
      cancelText: 'Cancel',
      onConfirm: () => performUpdateContact(pendingData),
      onClose: () => {
        setAlertConfig((p) => ({ ...p, visible: false }));
        setPendingContactUpdate(null);
      },
    });
  };

  const performUpdateContact = async (data?: { type: 'email'; value: string; otp: string } | null) => {
    const pendingData = data ?? pendingContactUpdate;
    if (!pendingData || !user?._id) {
      setAlertConfig({ visible: true, title: 'Error', message: 'Session expired. Please sign in again.', type: 'error', onClose: () => setAlertConfig((p) => ({ ...p, visible: false })) });
      return;
    }
    setAlertConfig((p) => ({ ...p, visible: false }));
    setIsUpdatingContact(true);
    try {
      await userService.updateEmail(pendingData.value, pendingData.otp);
      await session.refreshUser();
      const freshUser = await session.getUser();
      setUser(freshUser);
      setAlertConfig({
        visible: true,
        title: 'Updated',
        message: 'Your email has been updated successfully.',
        type: 'success',
        onClose: () => {
          setAlertConfig((p) => ({ ...p, visible: false }));
          handleCloseAccountSheets();
        },
      });
      setPendingContactUpdate(null);
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'Failed to update. Please try again.';
      setAlertConfig({ visible: true, title: 'Error', message: msg, type: 'error', onClose: () => setAlertConfig((p) => ({ ...p, visible: false })) });
      setChangeContactOtpError(msg);
      setPendingContactUpdate(null);
    } finally {
      setIsUpdatingContact(false);
    }
  };

  const handleOpenProfileActionModal = () => {
    setAccountSheetMode('account');
  };

  const handleChooseChangeEmail = () => {
    setNewContactValue('');
    setChangeContactOtpError('');
    setAccountOtp('');
    setAccountSheetMode('changeEmail');
  };

  const handleChooseChangePassword = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setChangePasswordError('');
    setAccountSheetMode('changePassword');
  };

  const handleResendAccountOtp = useCallback(async () => {
    if (changeContactCountdown > 0 || isSendingChangeOtp) return;
    const contactValue = newContactValue.trim();
    if (!contactValue) return;
    setIsSendingChangeOtp(true);
    setChangeContactOtpError('');
    try {
      await userService.sendVerificationCode(contactValue);
      setChangeContactCountdown(60);
      setAccountOtp('');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string };
      setChangeContactOtpError(error?.response?.data?.message || error?.message || 'Failed to resend.');
    } finally {
      setIsSendingChangeOtp(false);
    }
  }, [changeContactCountdown, isSendingChangeOtp, newContactValue]);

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
      setAlertConfig({ visible: true, title: 'Error', message: 'User information not available', type: 'error', onClose: () => setAlertConfig((p) => ({ ...p, visible: false })) });
      return;
    }
    setIsUpdatingPassword(true);
    try {
      await userService.updatePassword(user._id, current, newP);
      handleCloseAccountSheets();
      setAlertConfig({
        visible: true,
        title: 'Password updated',
        message: 'Your password has been updated successfully.',
        type: 'success',
        onClose: () => setAlertConfig((p) => ({ ...p, visible: false })),
      });
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to update password. Please try again.';
      setChangePasswordError(msg);
      setAlertConfig({ visible: true, title: 'Error', message: msg, type: 'error', onClose: () => setAlertConfig((p) => ({ ...p, visible: false })) });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const { u, screenWidth, sx } = useFigmaScale(SETTINGS_LAYOUT.frameWidth);
  const insets = useSafeAreaInsets();
  const layout = SETTINGS_LAYOUT;

  const displayName = user?.name || user?.email?.split('@')[0] || 'User';
  const displayEmail = user?.email || user?.phone || 'No contact info';

  const handleMenuPress = useCallback(
    (item: SettingsMenuItem) => {
      if (item.action === 'logout') {
        handleLogout();
        return;
      }
      if (item.action === 'delete') {
        handleDeleteAccount();
        return;
      }
      if (item.action === 'rate') {
        setAlertConfig({
          visible: true,
          title: 'Rate Us',
          message: 'App store rating will be available in a future update.',
          type: 'info',
          onClose: () => setAlertConfig((p) => ({ ...p, visible: false })),
        });
        return;
      }
      if (item.stackRoute) {
        navigation.navigate(item.stackRoute);
      }
    },
    [handleDeleteAccount, handleLogout, navigation],
  );

  const handleQuickActionPress = useCallback(
    (actionId: (typeof SETTINGS_QUICK_ACTIONS)[number]['id']) => {
      if (actionId === 'favorites') navigation.navigate('favorites');
      if (actionId === 'wallet') navigation.navigate('wallet');
      if (actionId === 'invite') navigation.navigate('referral');
    },
    [navigation],
  );

  const accountSheetBindings = useMemo<ProfileAccountSheetBindings>(
    () => ({
      newEmail: newContactValue,
      onNewEmailChange: (value) => {
        setNewContactValue(value);
        setChangeContactOtpError('');
      },
      emailError: accountSheetMode === 'changeEmail' ? changeContactOtpError : '',
      isSendingEmailCode: isSendingChangeOtp,
      onSendEmailCode: handleSendChangeContactOtp,
      accountOtp,
      onAccountOtpChange: (value) => {
        setAccountOtp(value);
        setChangeContactOtpError('');
      },
      otpError: accountSheetMode === 'verifyOtp' ? changeContactOtpError : '',
      otpCountdown: changeContactCountdown,
      onResendOtp: handleResendAccountOtp,
      isVerifyingOtp: isUpdatingContact,
      onVerifyOtp: handleChangeContactVerifyAndConfirm,
      pendingEmail: newContactValue.trim(),
      oldPassword,
      onOldPasswordChange: (value) => {
        setOldPassword(value);
        setChangePasswordError('');
      },
      newPassword,
      onNewPasswordChange: (value) => {
        setNewPassword(value);
        setChangePasswordError('');
      },
      confirmPassword,
      onConfirmPasswordChange: (value) => {
        setConfirmPassword(value);
        setChangePasswordError('');
      },
      passwordError: changePasswordError,
      isUpdatingPassword,
      onUpdatePassword: handleUpdatePassword,
    }),
    [
      accountOtp,
      accountSheetMode,
      changeContactCountdown,
      changeContactOtpError,
      changePasswordError,
      confirmPassword,
      handleResendAccountOtp,
      handleSendChangeContactOtp,
      handleChangeContactVerifyAndConfirm,
      handleUpdatePassword,
      isSendingChangeOtp,
      isUpdatingContact,
      isUpdatingPassword,
      newContactValue,
      newPassword,
      oldPassword,
    ],
  );

  const figmaStyles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: FIGMA_COLORS.screenBg },
        headerGradient: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(layout.headerGradientHeight) + insets.top,
        },
        content: { flex: 1, paddingHorizontal: u(layout.contentPadX) },
        headerBlock: { paddingTop: insets.top + u(16) },
        title: {
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(layout.titleSize),
          lineHeight: u(layout.titleLineHeight),
          color: layout.titleColor,
          textTransform: 'capitalize',
          marginBottom: u(6),
        },
        subtitle: {
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(layout.subtitleSize),
          lineHeight: u(layout.subtitleLineHeight),
          color: layout.subtitleColor,
          marginBottom: u(24),
        },
        quickRow: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          width: u(layout.contentWidth),
          alignSelf: 'center',
          marginBottom: u(4),
        },
        scrollContent: { paddingBottom: insets.bottom + u(100), paddingTop: u(2) },
      }),
    [insets.bottom, insets.top, layout, screenWidth, u],
  );

  if (loading) {
    return (
      <View style={figmaStyles.root}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <ProfileScreenSkeleton />
      </View>
    );
  }

  return (
    <View style={figmaStyles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>
        <TopToMiddleBg
          width={screenWidth}
          height={u(layout.headerGradientHeight) + insets.top}
          preserveAspectRatio="none"
          style={figmaStyles.headerGradient}
        />
        <AuthCardBackground screenW={screenWidth} sx={sx} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={figmaStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <View style={figmaStyles.content}>
          <View style={figmaStyles.headerBlock}>
            {navigation.canGoBack() && (
              <View style={{ marginBottom: u(layout.titleGapAfterBackButton) }}>
                <SettingsBackButton u={u} onPress={handleBack} />
              </View>
            )}
            <Text style={figmaStyles.title}>Settings</Text>
            <Text style={figmaStyles.subtitle}>Manage your account details</Text>
          </View>

          <SettingsProfileCard
            u={u}
            name={displayName}
            email={displayEmail}
            showVerified={!!user?.email}
            onPress={handleOpenProfileActionModal}
          />

          <View style={figmaStyles.quickRow}>
            {SETTINGS_QUICK_ACTIONS.map((action) => (
              <SettingsQuickActionCard
                key={action.id}
                u={u}
                actionId={action.id}
                label={action.label}
                onPress={() => handleQuickActionPress(action.id)}
              />
            ))}
          </View>

          <SettingsDivider u={u} screenWidth={screenWidth} />

          <SettingsSectionLabel u={u} title="General" />
          {SETTINGS_GENERAL_ITEMS.map((item) => (
            <SettingsMenuRow key={item.id} u={u} item={item} onPress={() => handleMenuPress(item)} />
          ))}

          {USE_MOCK_STREAK ? (
            <>
              <SettingsSectionLabel u={u} title="Developer" />
              <SettingsMenuRow
                key="coffee-streak-dev"
                u={u}
                item={{
                  id: 'coffee-streak-dev',
                  title: '☕ Coffee Streak mocks',
                  subtitle: 'Active / Completed / Non-partner',
                  stackRoute: 'coffee-streak-dev',
                }}
                onPress={() => navigation.navigate('coffee-streak-dev')}
              />
            </>
          ) : null}

          <SettingsSectionLabel u={u} title="session & data" />
          {SETTINGS_SESSION_ITEMS.map((item) => (
            <SettingsMenuRow key={item.id} u={u} item={item} onPress={() => handleMenuPress(item)} />
          ))}
        </View>
      </ScrollView>

      {/* Delete Account – OTP Verification Modal (professional card UI) */}
      <Modal
        visible={showOtpModal}
        transparent
        animationType="fade"
        onRequestClose={handleCloseOtpModal}
        statusBarTranslucent
      >
        <View style={styles.modalOverlayWrapper}>
          <View style={styles.modalOverlayBg} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.deleteModalOverlay}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
          >
            <View style={styles.deleteModalCard}>
              <LinearGradient
                colors={['#DC2626', '#B91C1C', '#991B1B']}
                style={styles.deleteModalAccent}
              />
              <View style={styles.deleteModalBody}>
                <TouchableOpacity onPress={handleCloseOtpModal} style={styles.deleteModalCloseBtn}>
                  <X size={20} color="#64748B" strokeWidth={2} />
                </TouchableOpacity>
                <View style={styles.deleteModalIconWrap}>
                  <Trash2 size={28} color="#DC2626" strokeWidth={2} />
                </View>
                <Text style={styles.deleteModalTitle}>Verify before deleting</Text>
                <Text style={styles.deleteModalSubtitle}>
                  We sent a 6-digit code to{' '}
                  <Text style={styles.deleteModalEmailHighlight}>{user?.email || user?.phone}</Text>
                  . Enter it below to confirm account deletion. This action cannot be undone.
                </Text>
                <View style={styles.otpInputRow}>
                  {otp.map((digit, index) => (
                    <TextInput
                      key={index}
                      ref={otpRefs[index]}
                      style={[
                        styles.otpInput,
                        otpError && styles.otpInputError,
                        digit && styles.otpInputFilled,
                      ]}
                      value={digit}
                      onChangeText={(v) => handleOtpChange(index, v)}
                      onKeyPress={({ nativeEvent }) => handleOtpKeyPress(index, nativeEvent.key)}
                      keyboardType="number-pad"
                      maxLength={1}
                      selectTextOnFocus
                      autoFocus={index === 0 && !otp[0]}
                    />
                  ))}
                </View>
                {otpError ? <Text style={styles.otpErrorText}>{otpError}</Text> : null}
                <View style={styles.otpResendRow}>
                  <Text style={styles.otpResendLabel}>Didn’t receive the code? </Text>
                  <TouchableOpacity
                    onPress={handleSendOtp}
                    disabled={countdown > 0 || isSendingOtp}
                    style={{ opacity: countdown > 0 || isSendingOtp ? 0.5 : 1 }}
                  >
                    <Text style={[styles.otpResendLink, { color: '#DC2626' }]}>
                      {countdown > 0 ? `Resend in ${countdown}s` : isSendingOtp ? 'Sending...' : 'Resend code'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.otpModalButtons}>
                  <TouchableOpacity
                    style={[styles.otpModalBtn, styles.otpModalBtnCancel]}
                    onPress={handleCloseOtpModal}
                    disabled={isVerifyingOtp}
                  >
                    <Text style={styles.otpModalBtnCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.otpModalBtn,
                      styles.deleteModalVerifyBtn,
                      (otp.some((d) => !d) || isVerifyingOtp) && styles.deleteModalVerifyBtnDisabled,
                    ]}
                    onPress={handleVerifyOtp}
                    disabled={otp.some((d) => !d) || isVerifyingOtp}
                  >
                    {isVerifyingOtp ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.otpModalBtnVerifyText} numberOfLines={1}>Verify</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <ProfileAccountSheets
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        mode={accountSheetMode}
        bindings={accountSheetBindings}
        onClose={handleCloseAccountSheets}
        onOpenChangeEmail={handleChooseChangeEmail}
        onOpenChangePassword={handleChooseChangePassword}
      />

      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={alertConfig.onClose ?? (() => setAlertConfig(prev => ({ ...prev, visible: false })))}
        onConfirm={alertConfig.onConfirm}
        confirmText={alertConfig.confirmText ?? 'Confirm'}
        cancelText={alertConfig.cancelText ?? 'Cancel'}
      />
    </View>
  );
};

export default ProfileScreen;

