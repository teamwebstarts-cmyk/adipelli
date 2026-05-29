import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useModalKeyboardInset } from '../../hooks/useModalKeyboardInset';
import { getPasswordErrorMessage } from '../../utils/passwordValidation';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
  useStableModalLayout,
} from '../constants/modalSheetLayout';
import { AUTH_ASSETS } from '../Auth/authAssets';
import ChangePasswordHeaderIcon from '../../assets/images/auth/change pasword header icons.svg';
import { EyeToggle } from '../Auth/authFigmaUi';
/** Figma: Change Password sheet — frame 101:14752 */
const FIGMA_W = 428;

const M = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.55)',
  title: '#070606',
  subtitle: '#2a2929',
  label: '#282727',
  placeholder: '#c7c7c7',
  inputBorder: '#dddddd',
  inputText: 'rgba(0,0,0,0.8)',
  green: '#083b30',
  cancelBorder: 'rgba(8,59,48,0.17)',
  handle: '#d9d9d9',
  error: '#c42b2b',
};

function u(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

function fieldShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

type PasswordField = 'current' | 'new' | 'confirm';

type Props = {
  visible: boolean;
  error?: string;
  isUpdating: boolean;
  onRequestClose: () => void;
  onClearErrors: () => void;
  onUpdate: (currentPassword: string, newPassword: string, confirmPassword: string) => void;
};

export default function ChangePasswordModal({
  visible,
  error,
  isUpdating,
  onRequestClose,
  onClearErrors,
  onUpdate,
}: Props) {
  const { width: screenW, height: screenH } = useStableModalLayout(visible);
  const insets = useSafeAreaInsets();
  const { keyboardHeight, keyboardBottomOffset } = useModalKeyboardInset(
    visible && Platform.OS === 'ios',
  );
  const sx = screenW / FIGMA_W;
  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<PasswordField, string>>>({});

  useEffect(() => {
    if (!visible) return;
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    setFieldErrors({});
  }, [visible]);

  const btnGap = u(15, sx);
  const btnW = (contentW - btnGap) / 2;
  const iconBox = u(24, sx);
  const heroIconSize = u(75, sx);
  const sheetKeyboardLift = Platform.OS === 'ios' ? keyboardBottomOffset : 0;
  const sheetMaxH = Math.min(screenH * 0.92, screenH - u(48, sx));
  const effectiveSheetMaxH =
    keyboardHeight > 0
      ? Math.min(sheetMaxH, screenH - keyboardHeight - u(16, sx))
      : sheetMaxH;
  const scrollBottomPad = Math.max(insets.bottom, u(16, sx));

  const clearFieldError = (field: PasswordField) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (error) onClearErrors();
  };

  const touchField =
    (field: PasswordField, setter: (value: string) => void) => (value: string) => {
      setter(value);
      clearFieldError(field);
    };

  const validateFields = (): boolean => {
    const current = currentPassword.trim();
    const newP = newPassword.trim();
    const confirm = confirmPassword.trim();
    const next: Partial<Record<PasswordField, string>> = {};

    if (!current) {
      next.current = 'Please enter your current password';
    }
    if (!newP) {
      next.new = 'Please enter a new password';
    } else {
      const passwordRuleError = getPasswordErrorMessage(newP);
      if (passwordRuleError) {
        next.new = passwordRuleError;
      }
    }
    if (!confirm) {
      next.confirm = 'Please confirm your new password';
    } else if (newP && confirm !== newP) {
      next.confirm = 'Passwords do not match';
    }

    setFieldErrors(next);
    if (Object.keys(next).length > 0 && error) {
      onClearErrors();
    }
    return Object.keys(next).length === 0;
  };

  const handleUpdatePress = () => {
    if (!validateFields()) return;
    onUpdate(currentPassword, newPassword, confirmPassword);
  };

  const apiError = error || undefined;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onRequestClose}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={onRequestClose}
          accessibilityLabel="Dismiss change password"
        />
        <View style={styles.sheetAvoid} pointerEvents="box-none">
          <View style={[styles.sheetOuter, { marginBottom: sheetKeyboardLift }]}>
            <LinearGradient
              colors={[M.sheetBgBottom, M.sheetBgTop]}
              locations={[0, 0.87]}
              style={[
                styles.sheet,
                {
                  width: sheetW,
                  maxHeight: effectiveSheetMaxH,
                  borderTopLeftRadius: u(20, sx),
                  borderTopRightRadius: u(20, sx),
                  paddingBottom: scrollBottomPad,
                },
              ]}
            >
              <ScrollView
                style={styles.sheetScroll}
                contentContainerStyle={{
                  paddingHorizontal: insetX,
                  paddingBottom: u(4, sx),
                }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
                nestedScrollEnabled={Platform.OS === 'android'}
                showsVerticalScrollIndicator={false}
                bounces={false}
              >
                <View style={[styles.handleWrap, { marginTop: u(10, sx) }]}>
                  <View
                    style={[
                      styles.handleBar,
                      { width: u(60, sx), height: u(5, sx), borderRadius: u(100, sx) },
                    ]}
                  />
                </View>

                <View style={[styles.heroIconWrap, { marginTop: u(12, sx) }]}>
                  <ChangePasswordHeaderIcon width={heroIconSize} height={heroIconSize} />
                </View>

                <Text
                  style={[
                    styles.heroTitle,
                    {
                      marginTop: u(14, sx),
                      fontSize: u(22, sx),
                      lineHeight: u(33, sx),
                    },
                  ]}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  Change Password
                </Text>

                <Text
                  style={[
                    styles.subtitle,
                    {
                      marginTop: u(6, sx),
                      fontSize: u(15, sx),
                      lineHeight: u(20, sx),
                    },
                  ]}
                  {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                >
                  Enter your password and choose a new one.
                </Text>

                <View style={{ paddingTop: u(18, sx) }}>
                  <Label sx={sx}>Current Password</Label>
                  <PasswordRow
                    sx={sx}
                    value={currentPassword}
                    onChangeText={touchField('current', setCurrentPassword)}
                    visible={showCurrent}
                    onToggleVisible={() => setShowCurrent((p) => !p)}
                    iconBox={iconBox}
                    contentW={contentW}
                    hasError={!!fieldErrors.current}
                  />
                  <FieldError sx={sx} message={fieldErrors.current} />

                  <Label sx={sx} style={{ marginTop: u(20, sx) }}>
                    New Password
                  </Label>
                  <PasswordRow
                    sx={sx}
                    value={newPassword}
                    onChangeText={touchField('new', setNewPassword)}
                    visible={showNew}
                    onToggleVisible={() => setShowNew((p) => !p)}
                    iconBox={iconBox}
                    contentW={contentW}
                    hasError={!!fieldErrors.new}
                  />
                  <FieldError sx={sx} message={fieldErrors.new} />

                  <Label sx={sx} style={{ marginTop: u(20, sx) }}>
                    Confirm Password
                  </Label>
                  <PasswordRow
                    sx={sx}
                    value={confirmPassword}
                    onChangeText={touchField('confirm', setConfirmPassword)}
                    visible={showConfirm}
                    onToggleVisible={() => setShowConfirm((p) => !p)}
                    iconBox={iconBox}
                    contentW={contentW}
                    hasError={!!fieldErrors.confirm}
                  />
                  <FieldError sx={sx} message={fieldErrors.confirm} />

                  {apiError ? (
                    <Text style={[styles.errorText, { fontSize: u(13, sx), marginTop: u(10, sx) }]}>
                      {apiError}
                    </Text>
                  ) : null}
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    width: contentW,
                    alignSelf: 'center',
                    justifyContent: 'space-between',
                    marginTop: u(20, sx),
                    marginBottom: u(4, sx),
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cancel"
                    onPress={onRequestClose}
                    disabled={isUpdating}
                    style={[
                      styles.cancelBtn,
                      {
                        width: btnW,
                        height: u(55, sx),
                        borderRadius: u(10, sx),
                        borderColor: M.cancelBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.cancelLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>
                      CANCEL
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Update password"
                    onPress={handleUpdatePress}
                    disabled={isUpdating}
                    style={[
                      styles.primaryShell,
                      {
                        width: btnW,
                        height: u(55, sx),
                        borderRadius: u(10, sx),
                        overflow: 'hidden',
                        opacity: isUpdating ? 0.7 : 1,
                      },
                    ]}
                  >
                    <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                    {isUpdating ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={[styles.primaryLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>
                        UPDATE
                      </Text>
                    )}
                  </Pressable>
                </View>
              </ScrollView>
            </LinearGradient>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function PasswordRow({
  sx,
  value,
  onChangeText,
  visible,
  onToggleVisible,
  iconBox,
  contentW,
  hasError,
}: {
  sx: number;
  value: string;
  onChangeText: (t: string) => void;
  visible: boolean;
  onToggleVisible: () => void;
  iconBox: number;
  contentW: number;
  hasError?: boolean;
}) {
  return (
    <View
      style={[
        styles.inputRow,
        {
          width: contentW,
          height: u(55, sx),
          marginTop: u(8, sx),
          borderRadius: u(10, sx),
          paddingHorizontal: u(14, sx),
          borderColor: hasError ? M.error : M.inputBorder,
        },
        fieldShadow(),
      ]}
    >
      <View style={{ width: iconBox, height: iconBox, alignItems: 'center', justifyContent: 'center' }}>
        <AUTH_ASSETS.iconLock width={iconBox} height={iconBox} />
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="enter password"
        placeholderTextColor={M.placeholder}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        style={[
          styles.input,
          {
            marginLeft: u(12, sx),
            fontSize: u(16, sx),
            paddingVertical: Platform.OS === 'ios' ? u(14, sx) : u(10, sx),
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      />
      <EyeToggle sx={sx} active={visible} onPress={onToggleVisible} />
    </View>
  );
}

function Label({
  sx,
  style,
  children,
}: {
  sx: number;
  style?: object;
  children: React.ReactNode;
}) {
  return (
    <Text
      style={[
        styles.fieldLabel,
        { fontSize: u(16, sx), letterSpacing: u(0.16, sx), alignSelf: 'flex-start' },
        style,
      ]}
      {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
    >
      {children}
    </Text>
  );
}

function FieldError({ sx, message }: { sx: number; message?: string }) {
  if (!message) return null;
  return (
    <Text
      style={[styles.errorText, { fontSize: u(12, sx), marginTop: u(6, sx), lineHeight: u(16, sx) }]}
      accessibilityLiveRegion="polite"
      {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
    >
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: M.overlay,
  },
  sheetAvoid: { width: '100%', justifyContent: 'flex-end' },
  sheetOuter: {
    alignItems: 'center',
    zIndex: 1,
    elevation: 10,
  },
  sheet: {
    overflow: 'hidden',
  },
  sheetScroll: { flexGrow: 0 },
  handleWrap: {
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  handleBar: {
    backgroundColor: M.handle,
    alignSelf: 'center',
  },
  heroIconWrap: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: M.title,
    textAlign: 'center',
    alignSelf: 'stretch',
    textTransform: 'capitalize',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    color: M.subtitle,
    textAlign: 'center',
    alignSelf: 'stretch',
  },
  fieldLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: M.label,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: M.inputBorder,
  },
  input: {
    flex: 1,
    fontFamily: 'Parkinsans_400Regular',
    color: M.inputText,
  },
  errorText: {
    fontFamily: 'Inter_400Regular',
    color: M.error,
  },
  cancelBtn: {
    borderWidth: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: M.green,
    lineHeight: 23,
    textTransform: 'uppercase',
  },
  primaryShell: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryLabel: {
    fontFamily: 'Parkinsans_500Medium',
    color: '#ffffff',
    lineHeight: 23,
    textTransform: 'uppercase',
  },
});
