import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FigmaPrimaryButtonFill } from '../../components/FigmaPrimaryButtonFill';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  MODAL_SHEET_EDGE_INSET_PT,
  MODAL_SHEET_INNER_PAD_PT,
  MODAL_SHEET_MAX_WIDTH_PT,
} from '../constants/modalSheetLayout';
import { AUTH_ASSETS } from '../Auth/authAssets';
import ChangeEmailHeaderIcon from '../../assets/images/auth/change email header icon.svg';

/** Figma: Change Email sheet — frame 101:14354 */
const FIGMA_W = 428;

const M = {
  sheetBgTop: '#ffffff',
  sheetBgBottom: '#f3fff5',
  overlay: 'rgba(0,0,0,0.35)',
  title: '#070606',
  subtitle: '#2a2929',
  label: '#282727',
  placeholder: '#c7c7c7',
  inputBorder: '#dddddd',
  inputText: 'rgba(0,0,0,0.8)',
  green: '#083b30',
  cancelBorder: 'rgba(8,59,48,0.17)',
  handle: '#d9d9d9',
  iconHalo: 'rgba(4, 193, 41, 0.12)',
  error: '#c42b2b',
};

const ASSETS = {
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
  step: 'email' | 'otp';
  email: string;
  onEmailChange: (value: string) => void;
  otp: string[];
  onOtpChange: (index: number, value: string) => void;
  onOtpKeyPress: (index: number, key: string) => void;
  otpRefs: React.RefObject<TextInput | null>[];
  error?: string;
  countdown: number;
  isSending: boolean;
  onRequestClose: () => void;
  onSendCode: () => void;
  onVerify: () => void;
  onResend: () => void;
};

export default function ChangeEmailModal({
  visible,
  step,
  email,
  onEmailChange,
  otp,
  onOtpChange,
  onOtpKeyPress,
  otpRefs,
  error,
  countdown,
  isSending,
  onRequestClose,
  onSendCode,
  onVerify,
  onResend,
}: Props) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = screenW / FIGMA_W;
  const sheetW = Math.min(
    u(MODAL_SHEET_MAX_WIDTH_PT, sx),
    screenW - u(MODAL_SHEET_EDGE_INSET_PT, sx) * 2,
  );
  const insetX = u(MODAL_SHEET_INNER_PAD_PT, sx);
  const contentW = sheetW - insetX * 2;

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
    }
  }, [visible]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => setKeyboardHeight(e.endCoordinates.height));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const scrollFieldIntoView = (offsetY: number) => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, offsetY), animated: true });
    }, Platform.OS === 'ios' ? 50 : 120);
  };

  const btnGap = u(15, sx);
  const btnW = (contentW - btnGap) / 2;
  const iconBox = u(24, sx);
  const heroIconSize = u(75, sx);
  const defaultSheetH = step === 'email' ? u(420, sx) + insets.bottom : u(480, sx) + insets.bottom;
  const sheetMaxH =
    keyboardHeight > 0
      ? Math.min(defaultSheetH, screenH - keyboardHeight - insets.top - u(12, sx))
      : defaultSheetH;
  const scrollBottomPad = Math.max(insets.bottom, u(12, sx)) + u(8, sx);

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
          accessibilityLabel="Dismiss change email"
        />
        <KeyboardAvoidingView
          style={styles.sheetAvoid}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}
          pointerEvents="box-none"
        >
          <View style={styles.sheetOuter}>
            <LinearGradient
              colors={[M.sheetBgBottom, M.sheetBgTop]}
              locations={[0, 0.87]}
              style={[
                styles.sheet,
                {
                  width: sheetW,
                  maxHeight: sheetMaxH,
                  borderTopLeftRadius: u(20, sx),
                  borderTopRightRadius: u(20, sx),
                },
              ]}
            >
              <ScrollView
                ref={scrollRef}
                style={styles.sheetScroll}
                contentContainerStyle={{
                  paddingHorizontal: insetX,
                  paddingBottom: scrollBottomPad + (Platform.OS === 'android' ? keyboardHeight : 0),
                }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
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
                  <ChangeEmailHeaderIcon width={heroIconSize} height={heroIconSize} />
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
                  {step === 'email' ? 'Change Email' : 'Verify New Email'}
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
                  {step === 'email'
                    ? "Enter your new email and we'll send a verification code to confirm."
                    : `We sent a 6-digit code to ${email.trim()}. Enter it below.`}
                </Text>

                {step === 'email' ? (
                  <View style={{ paddingTop: u(20, sx) }}>
                    <Label sx={sx}>Email Address</Label>
                    <View
                      style={[
                        styles.inputRow,
                        {
                          width: contentW,
                          height: u(55, sx),
                          marginTop: u(8, sx),
                          borderRadius: u(10, sx),
                          paddingHorizontal: u(14, sx),
                        },
                        fieldShadow(),
                      ]}
                    >
                      <View style={{ width: iconBox, height: iconBox, alignItems: 'center', justifyContent: 'center' }}>
                        <AUTH_ASSETS.iconEnvelope width={iconBox} height={iconBox * (21 / 24)} />
                      </View>
                      <TextInput
                        value={email}
                        onChangeText={onEmailChange}
                        placeholder="email"
                        placeholderTextColor={M.placeholder}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        onFocus={() => scrollFieldIntoView(u(120, sx))}
                        style={[
                          styles.input,
                          {
                            marginLeft: u(12, sx),
                            fontSize: u(16, sx),
                            color: M.inputText,
                            paddingVertical: Platform.OS === 'ios' ? u(14, sx) : u(10, sx),
                            textTransform: 'lowercase',
                          },
                        ]}
                        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
                      />
                    </View>
                  </View>
                ) : (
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
                            style={[
                              styles.otpInput,
                              { fontSize: u(20, sx) },
                            ]}
                            value={digit}
                            onChangeText={(v) => onOtpChange(index, v)}
                            onKeyPress={({ nativeEvent }) => onOtpKeyPress(index, nativeEvent.key)}
                            keyboardType="number-pad"
                            maxLength={1}
                            selectTextOnFocus
                            onFocus={() => scrollFieldIntoView(u(100, sx))}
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
                          {countdown > 0 ? `Resend in ${countdown}s` : isSending ? 'Sending...' : 'Resend code'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                )}

                {error ? (
                  <Text
                    style={[
                      styles.errorText,
                      {
                        fontSize: u(13, sx),
                        marginTop: u(10, sx),
                        textAlign: step === 'otp' ? 'center' : 'left',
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
                    disabled={isSending}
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
                    accessibilityLabel={step === 'email' ? 'Send verification code' : 'Verify'}
                    onPress={step === 'email' ? onSendCode : onVerify}
                    disabled={isSending || (step === 'otp' && otp.some((d) => !d))}
                    style={[
                      styles.primaryShell,
                      {
                        width: btnW,
                        height: u(55, sx),
                        borderRadius: u(10, sx),
                        overflow: 'hidden',
                        opacity: isSending || (step === 'otp' && otp.some((d) => !d)) ? 0.7 : 1,
                      },
                    ]}
                  >
                    <Image
                      source={ASSETS.ctaBg}
                      style={StyleSheet.absoluteFillObject}
                      resizeMode="stretch"
                      accessibilityIgnoresInvertColors
                    />
                    {isSending ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={[styles.primaryLabel, { fontSize: u(16, sx), letterSpacing: u(1, sx) }]}>
                        {step === 'email' ? 'SEND CODE' : 'VERIFY'}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </ScrollView>
            </LinearGradient>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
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
