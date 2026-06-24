import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  StyleSheet,
} from 'react-native';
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
import { LogoutSheet } from './LogoutSheet';
import { DeleteAccountOtpSheet } from './DeleteAccountOtpSheet';
import { IUser } from '@adipeli/shared-types/src/user';
import { showSplashScreen } from '../../utils/splashScreenControl';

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

  // Delete account: OTP bottom-sheet state (mirrors the LogoutSheet pattern).
  const [showDeleteOtpSheet, setShowDeleteOtpSheet] = useState(false);
  const [deleteOtpDigits, setDeleteOtpDigits] = useState<string[]>(() => Array(6).fill(''));
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [countdown, setCountdown] = useState(0);

  const handleDeleteOtpDigitsChange = useCallback((next: string[]) => {
    setDeleteOtpDigits(next);
    if (otpError) setOtpError('');
  }, [otpError]);

  // Logout bottom-sheet state (matches the Account sheet design).
  const [showLogoutSheet, setShowLogoutSheet] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
      // Flash the brand splash for a moment before swapping to sign-in so
      // the user always sees the intro on the way out.
      try {
        showSplashScreen();
      } catch (e) {
        console.warn("Splash trigger on logout failed", e);
      }
    } catch (e) {
      console.warn("Logout failed", e);
    }
  };

  const handleLogout = () => {
    setShowLogoutSheet(true);
  };

  const handleCancelLogout = useCallback(() => {
    if (isLoggingOut) return;
    setShowLogoutSheet(false);
  }, [isLoggingOut]);

  const handleConfirmLogout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await performLogout();
    } finally {
      setIsLoggingOut(false);
      setShowLogoutSheet(false);
    }
  }, []);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const handleCloseDeleteOtpSheet = () => {
    if (isVerifyingOtp) return;
    setShowDeleteOtpSheet(false);
    setDeleteOtpDigits(Array(6).fill(''));
    setOtpError('');
    setCountdown(0);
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
    const otpString = deleteOtpDigits.join('');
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
      setShowDeleteOtpSheet(false);
      setDeleteOtpDigits(Array(6).fill(''));
      showDeleteConfirmation();
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        (typeof error?.message === 'string' && !/request failed|status code/i.test(error.message) ? error.message : null) ||
        'Invalid or expired verification code. Please request a new code and try again.';
      setOtpError(msg);
      setDeleteOtpDigits(Array(6).fill(''));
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
      } catch (sessionErr) {
        console.warn('session.end failed after account delete', sessionErr);
        setAlertConfig({
          visible: true,
          title: 'Sign-out incomplete',
          message: 'Your account was deleted but we could not sign you out locally. Please restart the app or sign in again.',
          type: 'error',
          onClose: () => {
            setAlertConfig((p) => ({ ...p, visible: false }));
            navigation.reset({ index: 0, routes: [{ name: 'sign-in' }] });
          },
        });
        return;
      }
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
    setDeleteOtpDigits(Array(6).fill(''));
    setOtpError('');
    setCountdown(0);
    setChangeContactCountdown(0);
    setShowDeleteOtpSheet(true);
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
    setCountdown(0);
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
        fixedTop: { paddingHorizontal: u(layout.contentPadX) },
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

      <View style={figmaStyles.fixedTop}>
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
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={figmaStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <View style={figmaStyles.content}>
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

      {/* Delete Account – OTP Verification bottom sheet (matches the Account / Logout sheet style) */}
      <DeleteAccountOtpSheet
        u={u}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={showDeleteOtpSheet}
        digits={deleteOtpDigits}
        setDigits={handleDeleteOtpDigitsChange}
        error={otpError}
        countdown={countdown}
        isSending={isSendingOtp}
        onResend={handleSendOtp}
        isVerifying={isVerifyingOtp}
        onCancel={handleCloseDeleteOtpSheet}
        onVerify={handleVerifyOtp}
      />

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

      <LogoutSheet
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={showLogoutSheet}
        onCancel={handleCancelLogout}
        onConfirm={handleConfirmLogout}
        confirming={isLoggingOut}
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

