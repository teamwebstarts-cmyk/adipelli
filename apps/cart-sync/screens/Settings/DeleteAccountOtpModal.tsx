import React from 'react';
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

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
  useStableModalLayout,
} from '../constants/modalSheetLayout';
import { SETTINGS_PROFILE_ICONS } from './settingsProfileIcons';

const DeleteAccountIcon = SETTINGS_PROFILE_ICONS.deleteAccount;

/** Figma 438:17954 — delete account OTP verification sheet (Settings flow). */
const FIGMA_W = 428;

const M = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  subtitle: '#2a2929',
  inputBorder: '#dddddd',
  inputText: 'rgba(0,0,0,0.8)',
  green: '#083b30',
  danger: '#f51414',
  iconHalo: 'rgba(245, 20, 20, 0.12)',
  iconHaloMid: 'rgba(245, 20, 20, 0.1)',
  iconHaloStroke: 'rgba(245, 20, 20, 0.08)',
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

type Props = {
  visible: boolean;
  email: string;
  otp: string[];
  onOtpChange: (index: number, value: string) => void;
  onOtpKeyPress: (index: number, key: string) => void;
  otpRefs: React.RefObject<TextInput | null>[];
  error?: string;
  countdown: number;
  isSending: boolean;
  isVerifying: boolean;
  onRequestClose: () => void;
  onVerify: () => void;
  onResend: () => void;
};

export default function DeleteAccountOtpModal({
  visible,
  email,
  otp,
  onOtpChange,
  onOtpKeyPress,
  otpRefs,
  error,
  countdown,
  isSending,
  isVerifying,
  onRequestClose,
  onVerify,
  onResend,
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

  const btnGap = u(15, sx);
  const btnW = (contentW - btnGap) / 2;
  const heroIconSize = u(75, sx);
  const heroGlyphSize = u(28, sx);
  const sheetKeyboardLift = Platform.OS === 'ios' ? keyboardBottomOffset : 0;
  const sheetMaxH = u(480, sx) + insets.bottom;
  const effectiveSheetMaxH =
    keyboardHeight > 0 && Platform.OS === 'ios'
      ? Math.min(sheetMaxH, screenH - keyboardHeight - u(24, sx))
      : sheetMaxH;
  const scrollBottomPad =
    Math.max(insets.bottom, u(12, sx)) + u(8, sx) + (keyboardHeight > 0 ? u(12, sx) : 0);
  const otpIncomplete = otp.some((d) => !d);
  const busy = isSending || isVerifying;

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
          accessibilityLabel="Dismiss delete account verification"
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
                },
              ]}
            >
              <ScrollView
                style={styles.sheetScroll}
                contentContainerStyle={{
                  paddingHorizontal: insetX,
                  paddingBottom: scrollBottomPad,
                  flexGrow: 1,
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
                  <View
                    style={{
                      width: heroIconSize,
                      height: heroIconSize,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <View
                      style={[
                        styles.heroHaloOuter,
                        {
                          width: heroIconSize,
                          height: heroIconSize,
                          borderRadius: heroIconSize / 2,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.heroHaloMid,
                        {
                          width: u(58, sx),
                          height: u(58, sx),
                          borderRadius: u(29, sx),
                        },
                      ]}
                    />
                    <DeleteAccountIcon width={heroGlyphSize} height={heroGlyphSize} />
                  </View>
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
                  Verify Your Email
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
                  {`We sent a 6-digit code to ${email}. Enter it below to confirm account deletion.`}
                </Text>

                <View style={{ paddingTop: u(20, sx) }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      width: contentW,
                      alignSelf: 'center',
                    }}
                  >
                    {otp.map((digit, index) => (
                      <View
                        key={index}
                        style={[
                          styles.otpBox,
                          {
                            width: u(48, sx),
                            height: u(55, sx),
                            borderRadius: u(10, sx),
                            borderColor: error ? M.error : digit ? M.green : M.inputBorder,
                          },
                          fieldShadow(),
                        ]}
                      >
                        <TextInput
                          ref={otpRefs[index]}
                          style={[styles.otpInput, { fontSize: u(20, sx) }]}
                          value={digit}
                          onChangeText={(v) => onOtpChange(index, v)}
                          onKeyPress={({ nativeEvent }) => onOtpKeyPress(index, nativeEvent.key)}
                          keyboardType="number-pad"
                          maxLength={1}
                          selectTextOnFocus
                          autoFocus={index === 0 && !otp[0]}
                        />
                      </View>
                    ))}
                  </View>
                  <View style={{ alignItems: 'center', marginTop: u(12, sx) }}>
                    <Text style={[styles.resendText, { fontSize: u(14, sx) }]}>Didn't receive the code?</Text>
                    <Pressable
                      onPress={onResend}
                      disabled={countdown > 0 || isSending}
                      style={{ opacity: countdown > 0 || isSending ? 0.5 : 1, marginTop: u(4, sx) }}
                    >
                      <Text style={[styles.resendLink, { fontSize: u(14, sx) }]}>
                        {countdown > 0
                          ? `Resend in ${countdown}s`
                          : isSending
                            ? 'Sending...'
                            : 'Resend code'}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {error ? (
                  <Text
                    style={[
                      styles.errorText,
                      {
                        fontSize: u(13, sx),
                        marginTop: u(10, sx),
                        textAlign: 'center',
                      },
                    ]}
                  >
                    {error}
                  </Text>
                ) : null}

                <View
                  style={{
                    flexDirection: 'row',
                    width: contentW,
                    alignSelf: 'center',
                    justifyContent: 'space-between',
                    marginTop: u(24, sx),
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cancel"
                    onPress={onRequestClose}
                    disabled={busy}
                    style={[
                      styles.cancelBtn,
                      {
                        width: btnW,
                        height: u(55, sx),
                        borderRadius: u(10, sx),
                        borderColor: M.cancelBorder,
                        opacity: busy ? 0.7 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.cancelLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>
                      CANCEL
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Verify email code"
                    onPress={onVerify}
                    disabled={busy || otpIncomplete}
                    style={[
                      styles.primaryShell,
                      {
                        width: btnW,
                        height: u(55, sx),
                        borderRadius: u(10, sx),
                        overflow: 'hidden',
                        opacity: busy || otpIncomplete ? 0.7 : 1,
                      },
                    ]}
                  >
                    <FigmaPrimaryButtonFill style={StyleSheet.absoluteFillObject} />
                    {isVerifying ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={[styles.primaryLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>
                        VERIFY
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
  heroHaloOuter: {
    position: 'absolute',
    backgroundColor: M.iconHalo,
    borderWidth: 1,
    borderColor: M.iconHaloStroke,
  },
  heroHaloMid: {
    position: 'absolute',
    backgroundColor: M.iconHaloMid,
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
  otpBox: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpInput: {
    fontFamily: 'Parkinsans_600SemiBold',
    color: M.inputText,
    textAlign: 'center',
    width: '100%',
    height: '100%',
  },
  resendText: {
    fontFamily: 'Inter_400Regular',
    color: M.subtitle,
  },
  resendLink: {
    fontFamily: 'Parkinsans_500Medium',
    color: M.green,
  },
  errorText: {
    fontFamily: 'Inter_400Regular',
    color: M.error,
    alignSelf: 'stretch',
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
