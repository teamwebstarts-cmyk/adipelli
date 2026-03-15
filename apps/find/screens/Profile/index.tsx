import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StatusBar,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  FileText,
  Gift,
  HelpCircle,
  MessageCircle,
  Star,
  ChevronRight,
  LogOut,
  Trash2,
  X,
  Heart, // For Favorites
  Bell, // For Notifications
  Mail,
  Phone,
  Check,
} from 'lucide-react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { styles } from "./styles";
import { session, pushNotificationService, userService } from '../../services';
import CustomAlert from '../../components/CustomAlert';
import { IUser } from '@adipeli/shared-types/src/user';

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
  const [availableCouponsCount, setAvailableCouponsCount] = useState<number | null>(null);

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

  // Change email/phone: modal state
  const [showChangeContactModal, setShowChangeContactModal] = useState(false);
  const [changeContactType, setChangeContactType] = useState<'email' | 'phone'>('email');
  const [newContactValue, setNewContactValue] = useState('');
  const [changeContactStep, setChangeContactStep] = useState<'input' | 'otp'>('input');
  const [changeContactOtpError, setChangeContactOtpError] = useState('');
  const [changeContactCountdown, setChangeContactCountdown] = useState(0);
  const [isSendingChangeOtp, setIsSendingChangeOtp] = useState(false);
  const [isUpdatingContact, setIsUpdatingContact] = useState(false);
  const [pendingContactUpdate, setPendingContactUpdate] = useState<{ type: 'email' | 'phone'; value: string; otp: string } | null>(null);

  const fetchAvailableCoupons = async () => {
    try {
      // Only fetch if user is a customer
      const userData = await session.getUser();
      if (userData?.role === 'customer') {
        const { couponService } = await import('../../services/coupon');
        const available = await couponService.getAvailable();
        setAvailableCouponsCount(Array.isArray(available) ? available.length : 0);
      } else {
        setAvailableCouponsCount(0);
      }
    } catch (error: any) {
      // Silently handle errors (403 for non-customers, network errors, etc.)
      if (error?.response?.status !== 403) {
        console.warn("Failed to fetch available coupons count", error?.message);
      }
      setAvailableCouponsCount(0);
    }
  };

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userData = await session.getUser();
        setUser(userData);
      } catch (error) {
        console.warn("Failed to fetch user data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
    fetchAvailableCoupons();
  }, []);

  // Refresh coupon count when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      fetchAvailableCoupons();
    }, [])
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
    if (!user?.email) return;
    setIsSendingOtp(true);
    setOtpError('');
    try {
      await userService.sendVerificationCodeForDeletion();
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
    if (otpString.length !== 6 || !user?.email) {
      setOtpError(otpString.length !== 6 ? 'Please enter the complete 6-digit code' : 'User email not available');
      return;
    }
    setIsVerifyingOtp(true);
    setOtpError('');
    try {
      await userService.verifyEmail(user.email, otpString);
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
      } catch (_) {}
      await userService.deleteAccount(user._id);
      try {
        await AsyncStorage.removeItem('authInfo');
        const keys = await AsyncStorage.getAllKeys();
        const authKeys = keys.filter(
          (k) => k.includes('auth') || k.includes('token') || k.includes('session') || (k.includes('user_') && k.includes('_has_logged_in'))
        );
        if (authKeys.length > 0) await AsyncStorage.multiRemove(authKeys);
      } catch (_) {}
      try {
        await session.end();
      } catch (_) {}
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
    if (!user?._id || !user?.email) {
      setAlertConfig({ visible: true, title: 'Error', message: 'User information not available', type: 'error', onClose: () => setAlertConfig((p) => ({ ...p, visible: false })) });
      return;
    }
    setOtp(['', '', '', '', '', '']);
    setOtpError('');
    setCountdown(0);
    setShowOtpModal(true);
    setIsSendingOtp(true);
    userService.sendVerificationCodeForDeletion().then(() => setCountdown(60)).catch((error: any) => {
      const msg = error?.response?.data?.message || error?.message || 'Failed to send verification code.';
      setOtpError(msg);
      setAlertConfig({ visible: true, title: 'Error', message: msg, type: 'error', onClose: () => setAlertConfig((p) => ({ ...p, visible: false })) });
    }).finally(() => setIsSendingOtp(false));
  };

  const handleCloseChangeContactModal = () => {
    setShowChangeContactModal(false);
    setChangeContactStep('input');
    setNewContactValue('');
    setChangeContactOtpError('');
    setChangeContactCountdown(0);
    setOtp(['', '', '', '', '', '']);
    setPendingContactUpdate(null);
  };

  const handleSendChangeContactOtp = async () => {
    const value = newContactValue.trim();
    if (!value) {
      setChangeContactOtpError(changeContactType === 'email' ? 'Please enter your new email' : 'Please enter your new phone number');
      return;
    }
    if (changeContactType === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        setChangeContactOtpError('Please enter a valid email address');
        return;
      }
    }
    setIsSendingChangeOtp(true);
    setChangeContactOtpError('');
    try {
      if (changeContactType === 'email') {
        await userService.sendVerificationCode(value);
      } else {
        await userService.sendPhoneVerificationCode(value);
      }
      setChangeContactStep('otp');
      setChangeContactCountdown(60);
      setOtp(['', '', '', '', '', '']);
      otpRefs[0].current?.focus();
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || (changeContactType === 'email' ? 'Failed to send verification code to email.' : 'Failed to send verification code to phone.');
      setChangeContactOtpError(msg);
    } finally {
      setIsSendingChangeOtp(false);
    }
  };

  const handleChangeContactVerifyAndConfirm = () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setChangeContactOtpError('Please enter the complete 6-digit code');
      return;
    }
    setChangeContactOtpError('');
    setPendingContactUpdate({ type: changeContactType, value: newContactValue.trim(), otp: otpString });
    setAlertConfig({
      visible: true,
      title: 'Update contact',
      message: 'Are you sure you want to update your ' + (changeContactType === 'email' ? 'email' : 'phone number') + '?',
      type: 'confirm',
      confirmText: 'Yes, update',
      cancelText: 'Cancel',
      onConfirm: performUpdateContact,
      onClose: () => {
        setAlertConfig((p) => ({ ...p, visible: false }));
        setPendingContactUpdate(null);
      },
    });
  };

  const performUpdateContact = async () => {
    if (!pendingContactUpdate || !user?._id) return;
    setAlertConfig((p) => ({ ...p, visible: false }));
    setIsUpdatingContact(true);
    try {
      if (pendingContactUpdate.type === 'email') {
        await userService.updateEmail(pendingContactUpdate.value, pendingContactUpdate.otp);
        setUser((prev) => (prev ? { ...prev, email: pendingContactUpdate!.value } : null));
      } else {
        await userService.updatePhone(pendingContactUpdate.value, pendingContactUpdate.otp);
        setUser((prev) => (prev ? { ...prev, phone: pendingContactUpdate!.value } : null));
      }
      setAlertConfig({
        visible: true,
        title: 'Updated',
        message: (pendingContactUpdate.type === 'email' ? 'Your email has' : 'Your phone number has') + ' been updated successfully.',
        type: 'success',
        onClose: () => {
          setAlertConfig((p) => ({ ...p, visible: false }));
          handleCloseChangeContactModal();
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

  const handleChangeContactOtpChange = (index: number, value: string) => {
    if (value && !/^\d+$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setChangeContactOtpError('');
    if (value && index < 5) otpRefs[index + 1].current?.focus();
    if (newOtp.every((d) => d !== '') && index === 5) {
      setChangeContactOtpError('');
      // Don't auto-submit; user taps Verify to see confirmation
    }
  };

  const getRewardsBadge = () => {
    if (availableCouponsCount === null) return null; // Still loading
    if (availableCouponsCount === 0) return null; // No available coupons
    return `${availableCouponsCount} New`;
  };

  const menuItems = [
    { icon: Heart, label: 'My Favorites', badge: null, route: 'favorites' },
    { icon: Gift, label: 'Rewards & Offers', badge: getRewardsBadge(), route: 'rewards' },
    { icon: Bell, label: 'Notifications', hasToggle: true, route: 'alerts' },
    { icon: FileText, label: 'Terms and Conditions', badge: null, route: 'TermsAndConditions' },
    { icon: HelpCircle, label: 'Help Center', badge: null, route: 'HelpCenter' },
    { icon: MessageCircle, label: 'Contact Support', badge: null, route: 'ContactSupport' },
    { icon: Star, label: 'Rate Us', badge: null, route: null },
  ];

  const handleMenuItemPress = (item: typeof menuItems[0]) => {
    if (item.route) {
      // Navigate to tab if it's a tab route, otherwise use stack navigation
      if (item.route === 'rewards' || item.route === 'home' || item.route === 'alerts') {
        // Navigate to AppTabs and then to the specific tab screen
        navigation.navigate('AppTabs', { screen: item.route });
      } else {
        // For stack screens like 'favorites', navigate directly
        navigation.navigate(item.route);
      }
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#166534" />

      {/* Header - plain green */}
      <View style={[styles.headerBg, { backgroundColor: '#166534' }]}>
        <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
        <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
        <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <ArrowLeft size={22} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Profile</Text>
          </View>
          <View style={styles.headerRight}>
            {/* Spacer to balance layout */}
            <View style={{ width: 44 }} />
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollView}
      >
        {/* Profile Card - cart-sync style: horizontal row, tappable for change email/phone */}
        <View style={styles.profileSection}>
          <Text style={styles.profileSectionTitle}>Profile</Text>
          <TouchableOpacity
            style={styles.profileCard}
            activeOpacity={0.8}
            onPress={() => {
              setChangeContactType('email');
              setNewContactValue('');
              setChangeContactStep('input');
              setChangeContactOtpError('');
              setShowChangeContactModal(true);
            }}
          >
            <View style={styles.profileAvatarContainer}>
              {(() => {
                if (!user) {
                  return (
                    <View style={[styles.profileAvatar, styles.avatarInitials, { backgroundColor: '#166534' }]}>
                      <Text style={styles.profileAvatarInitialsText}>U</Text>
                    </View>
                  );
                }
                const initials = getInitials(user.name, user.email);
                const avatarColor = getAvatarColor(initials);
                const hasImage = false;
                return hasImage ? (
                  <Image source={{ uri: 'https://i.pravatar.cc/150?img=32' }} style={styles.profileAvatar} />
                ) : (
                  <View style={[styles.profileAvatar, styles.avatarInitials, { backgroundColor: avatarColor }]}>
                    <Text style={styles.profileAvatarInitialsText}>{initials}</Text>
                  </View>
                );
              })()}
              <View style={styles.profileOnlineBadge}>
                <Check size={10} color="#FFFFFF" strokeWidth={3} />
              </View>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user?.name || user?.email?.split('@')[0] || 'User'}
              </Text>
              <Text style={styles.profileEmail} numberOfLines={1}>
                {user?.phone || user?.email || 'No contact info'}
              </Text>
            </View>
            <ChevronRight size={20} color="#94A3B8" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        {/* Promo Banner */}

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
                  onPress={() => handleMenuItemPress(item)}
                >
                  <View style={styles.menuLeft}>
                    <View style={styles.menuIconBg}>
                      <Icon size={20} color="#166534" />
                    </View>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                  </View>
                  <View style={styles.menuRight}>
                    {item.badge && (
                      <View style={styles.menuBadge}>
                        <Text style={styles.menuBadgeText}>{item.badge}</Text>
                      </View>
                    )}
                    <ChevronRight size={20} color="#94A3B8" />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Delete Account - above Logout */}
        <TouchableOpacity
          style={[styles.deleteAccountBtn, (isDeletingAccount) && styles.buttonDisabled]}
          activeOpacity={0.8}
          onPress={handleDeleteAccount}
          disabled={isDeletingAccount}
        >
          <Trash2 size={18} color="#EF4444" />
          <Text style={styles.deleteAccountText}>
            {isDeletingAccount ? 'Deleting account...' : 'Delete Account'}
          </Text>
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity
          style={[styles.logoutBtn, isDeletingAccount && styles.buttonDisabled]}
          activeOpacity={0.8}
          onPress={handleLogout}
          disabled={isDeletingAccount}
        >
          <LogOut size={18} color="#EF4444" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>v1.0.0 • Made with 💚 (Adipelli)</Text>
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
                <Text style={styles.deleteModalEmailHighlight}>{user?.email}</Text>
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

      {/* Change email/phone number modal – professional card UI */}
      <Modal
        visible={showChangeContactModal}
        transparent
        animationType="fade"
        onRequestClose={handleCloseChangeContactModal}
        statusBarTranslucent
      >
        <View style={styles.modalOverlayWrapper}>
          <View style={styles.modalOverlayBg} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.changeContactModalOverlay}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <View style={styles.changeContactModalCard}>
            <View style={[styles.changeContactModalAccent, { backgroundColor: '#166534' }]} />
            <View style={styles.changeContactModalBody}>
              <TouchableOpacity onPress={handleCloseChangeContactModal} style={styles.changeContactModalCloseBtn}>
                <X size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>

              {changeContactStep === 'input' ? (
                <>
                  <View style={styles.changeContactModalIconWrap}>
                    {changeContactType === 'email' ? (
                      <Mail size={28} color="#166534" strokeWidth={2} />
                    ) : (
                      <Phone size={28} color="#166534" strokeWidth={2} />
                    )}
                  </View>
                  <Text style={styles.changeContactModalTitle}>Update your contact</Text>
                  <Text style={styles.changeContactModalSubtitle}>
                    {changeContactType === 'email'
                      ? 'Enter your new email. We’ll send a verification code to confirm.'
                      : 'Enter your new phone number. We’ll send a code to verify.'}
                  </Text>
                  <View style={styles.changeContactTypeRow}>
                    <TouchableOpacity
                      style={[styles.changeContactTypeBtn, changeContactType === 'email' && styles.changeContactTypeBtnActive]}
                      onPress={() => { setChangeContactType('email'); setChangeContactOtpError(''); setNewContactValue(''); }}
                    >
                      <Mail size={20} color={changeContactType === 'email' ? '#166534' : '#64748B'} strokeWidth={2} />
                      <Text style={[styles.changeContactTypeBtnText, changeContactType === 'email' && styles.changeContactTypeBtnTextActive]}>Email</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.changeContactTypeBtn, changeContactType === 'phone' && styles.changeContactTypeBtnActive]}
                      onPress={() => { setChangeContactType('phone'); setChangeContactOtpError(''); setNewContactValue(''); }}
                    >
                      <Phone size={20} color={changeContactType === 'phone' ? '#166534' : '#64748B'} strokeWidth={2} />
                      <Text style={[styles.changeContactTypeBtnText, changeContactType === 'phone' && styles.changeContactTypeBtnTextActive]}>Phone</Text>
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={styles.changeContactInput}
                    placeholder={changeContactType === 'email' ? 'New email address' : 'New phone number'}
                    placeholderTextColor="#94A3B8"
                    value={newContactValue}
                    onChangeText={(v) => { setNewContactValue(v); setChangeContactOtpError(''); }}
                    keyboardType={changeContactType === 'email' ? 'email-address' : 'phone-pad'}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isSendingChangeOtp}
                  />
                  {changeContactOtpError ? <Text style={styles.otpErrorText}>{changeContactOtpError}</Text> : null}
                  <TouchableOpacity
                    style={[
                      styles.changeContactPrimaryBtn,
                      (isSendingChangeOtp || !newContactValue.trim()) && styles.changeContactPrimaryBtnDisabled,
                    ]}
                    onPress={handleSendChangeContactOtp}
                    disabled={isSendingChangeOtp || !newContactValue.trim()}
                  >
                    {isSendingChangeOtp ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.changeContactPrimaryBtnText}>Send verification code</Text>
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <View style={styles.changeContactModalIconWrap}>
                    {changeContactType === 'email' ? (
                      <Mail size={28} color="#166534" strokeWidth={2} />
                    ) : (
                      <Phone size={28} color="#166534" strokeWidth={2} />
                    )}
                  </View>
                  <View style={styles.changeContactStepPill}>
                    <Text style={styles.changeContactStepPillText}>Step 2 of 2</Text>
                  </View>
                  <Text style={styles.changeContactModalTitle}>Enter verification code</Text>
                  <Text style={styles.changeContactOtpSentTo}>
                    We sent a 6-digit code to{' '}
                    <Text style={styles.changeContactOtpSentToValue}>{newContactValue}</Text>
                    . Enter it below.
                  </Text>
                  <View style={styles.otpInputRow}>
                    {otp.map((digit, index) => (
                      <TextInput
                        key={index}
                        ref={otpRefs[index]}
                        style={[
                          styles.otpInput,
                          changeContactOtpError && styles.otpInputError,
                          digit && styles.otpInputFilled,
                        ]}
                        value={digit}
                        onChangeText={(v) => handleChangeContactOtpChange(index, v)}
                        onKeyPress={({ nativeEvent }) => handleOtpKeyPress(index, nativeEvent.key)}
                        keyboardType="number-pad"
                        maxLength={1}
                        selectTextOnFocus
                        autoFocus={index === 0 && !otp[0]}
                      />
                    ))}
                  </View>
                  {changeContactOtpError ? <Text style={styles.otpErrorText}>{changeContactOtpError}</Text> : null}
                  <View style={styles.otpResendRow}>
                    <Text style={styles.otpResendLabel}>Didn’t receive the code? </Text>
                    <TouchableOpacity
                      onPress={async () => {
                        setIsSendingChangeOtp(true);
                        setChangeContactOtpError('');
                        try {
                          if (changeContactType === 'email') {
                            await userService.sendVerificationCode(newContactValue.trim());
                          } else {
                            await userService.sendPhoneVerificationCode(newContactValue.trim());
                          }
                          setChangeContactCountdown(60);
                        } catch (err: any) {
                          setChangeContactOtpError(err?.response?.data?.message || err?.message || 'Failed to resend.');
                        } finally {
                          setIsSendingChangeOtp(false);
                        }
                      }}
                      disabled={changeContactCountdown > 0 || isSendingChangeOtp}
                      style={{ opacity: changeContactCountdown > 0 || isSendingChangeOtp ? 0.5 : 1 }}
                    >
                      <Text style={styles.otpResendLink}>
                        {changeContactCountdown > 0 ? `Resend in ${changeContactCountdown}s` : isSendingChangeOtp ? 'Sending...' : 'Resend code'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.otpModalButtons}>
                    <TouchableOpacity
                      style={[styles.otpModalBtn, styles.otpModalBtnCancel]}
                      onPress={() => setChangeContactStep('input')}
                      disabled={isUpdatingContact}
                    >
                      <Text style={styles.otpModalBtnCancelText}>Back</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.otpModalBtn,
                        styles.otpModalBtnVerify,
                        (otp.some((d) => !d) || isUpdatingContact) && styles.otpModalBtnDisabled,
                      ]}
                      onPress={handleChangeContactVerifyAndConfirm}
                      disabled={otp.some((d) => !d) || isUpdatingContact}
                    >
                      {isUpdatingContact ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={styles.otpModalBtnVerifyText}>Verify</Text>}
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
        </View>
      </Modal>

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

