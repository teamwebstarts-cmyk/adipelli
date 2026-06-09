import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputKeyPressEventData,
  View,
} from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  WITHDRAW_MODAL_COPY,
  WITHDRAW_MODAL_ICONS,
  WITHDRAW_MODAL_LAYOUT,
  WITHDRAW_OTP_LENGTH,
} from './withdrawModalAssets';

type ScaleProps = { u: (n: number) => number };

const androidFont = Platform.OS === 'android' ? { includeFontPadding: false } : {};

function WithdrawModalIconBadge({ u }: ScaleProps) {
  const L = WITHDRAW_MODAL_LAYOUT;
  const LockIcon = WITHDRAW_MODAL_ICONS.verificationLock;

  return (
    <View
      style={{
        alignSelf: 'center',
        width: u(L.iconOuterSize),
        height: u(L.iconOuterSize),
        borderRadius: u(L.iconOuterSize / 2),
        borderWidth: 1,
        borderColor: L.iconBorderColor,
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: u(L.iconMarginTop),
      }}
    >
      <View
        style={{
          width: u(L.iconInnerSize),
          height: u(L.iconInnerSize),
          borderRadius: u(L.iconInnerSize / 2),
          backgroundColor: '#fe5200',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <LockIcon width={u(L.iconLockWidth)} height={u(L.iconLockHeight)} />
      </View>
    </View>
  );
}

function WithdrawModalHandle({ u }: ScaleProps) {
  const L = WITHDRAW_MODAL_LAYOUT;
  return (
    <View
      style={{
        alignSelf: 'center',
        width: u(L.handleWidth),
        height: u(L.handleHeight),
        borderRadius: u(100),
        backgroundColor: L.handleColor,
        marginTop: u(L.handleMarginTop),
      }}
    />
  );
}

function WithdrawModalHomeIndicator({ u }: ScaleProps) {
  const L = WITHDRAW_MODAL_LAYOUT;
  return (
    <View
      style={{
        alignSelf: 'center',
        width: u(L.homeIndicatorWidth),
        height: u(L.homeIndicatorHeight),
        borderRadius: u(100),
        backgroundColor: L.homeIndicatorColor,
        marginTop: u(L.homeIndicatorMarginTop),
      }}
    />
  );
}

function WithdrawModalPrimaryButton({
  u,
  label,
  onPress,
}: ScaleProps & { label: string; onPress?: () => void }) {
  const L = WITHDRAW_MODAL_LAYOUT;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.primaryButton,
        {
          width: u(L.buttonWidth),
          height: u(L.buttonHeight),
          borderRadius: u(L.buttonRadius),
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(16),
          lineHeight: u(23),
          color: '#ffffff',
          letterSpacing: u(L.buttonLetterSpacing),
          textTransform: 'uppercase',
          ...androidFont,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function WithdrawOtpRow({
  u,
  value,
  onChange,
}: ScaleProps & { value: string; onChange: (next: string) => void }) {
  const L = WITHDRAW_MODAL_LAYOUT;
  const inputsRef = useRef<Array<TextInput | null>>([]);
  const digits = Array.from({ length: WITHDRAW_OTP_LENGTH }, (_, index) => value[index] ?? '');

  const focusIndex = useCallback((index: number) => {
    inputsRef.current[index]?.focus();
  }, []);

  const updateDigit = useCallback(
    (index: number, text: string) => {
      const digit = text.replace(/\D/g, '').slice(-1);
      const nextDigits = value.split('');
      while (nextDigits.length < WITHDRAW_OTP_LENGTH) {
        nextDigits.push('');
      }
      nextDigits[index] = digit;
      onChange(nextDigits.join('').slice(0, WITHDRAW_OTP_LENGTH));
      if (digit && index < WITHDRAW_OTP_LENGTH - 1) {
        focusIndex(index + 1);
      }
    },
    [focusIndex, onChange, value],
  );

  const handleKeyPress = useCallback(
    (index: number, event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
      if (event.nativeEvent.key === 'Backspace' && !value[index] && index > 0) {
        focusIndex(index - 1);
      }
    },
    [focusIndex, value],
  );

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'center',
        gap: u(L.otpBoxGap),
        marginTop: u(L.otpMarginTop),
      }}
    >
      {digits.map((digit, index) => (
        <View
          key={`withdraw-otp-${index}`}
          style={{
            width: u(L.otpBoxWidth),
            height: u(L.otpBoxHeight),
            borderRadius: u(L.otpBoxRadius),
            borderWidth: 1,
            borderColor: L.otpBoxBorderColor,
            backgroundColor: '#ffffff',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <TextInput
            ref={(ref) => {
              inputsRef.current[index] = ref;
            }}
            value={digit}
            onChangeText={(text) => updateDigit(index, text)}
            onKeyPress={(event) => handleKeyPress(index, event)}
            keyboardType="number-pad"
            maxLength={1}
            selectTextOnFocus
            accessibilityLabel={`Verification digit ${index + 1}`}
            style={{
              width: '100%',
              height: '100%',
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.otpDigitSize),
              lineHeight: u(L.otpDigitLineHeight),
              color: '#191818',
              textAlign: 'center',
              paddingVertical: 0,
              ...androidFont,
            }}
          />
        </View>
      ))}
    </View>
  );
}

type WithdrawBottomSheetProps = ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  minHeight: number;
  onClose: () => void;
  children: React.ReactNode;
};

function WithdrawBottomSheet({
  u,
  visible,
  screenWidth,
  bottomInset,
  minHeight,
  onClose,
  children,
}: WithdrawBottomSheetProps) {
  const L = WITHDRAW_MODAL_LAYOUT;
  const sheetWidth = u(L.sheetWidth);
  const sheetLeft = (screenWidth - sheetWidth) / 2;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close modal">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetHost}
        >
          <Pressable onPress={(event) => event.stopPropagation()}>
            <View
              style={{
                position: 'absolute',
                left: sheetLeft,
                bottom: u(L.sheetBottom) + bottomInset,
                width: sheetWidth,
              }}
            >
              <View
                style={[
                  styles.sheet,
                  {
                    borderRadius: u(L.sheetRadius),
                    borderColor: L.sheetBorderColor,
                    minHeight: u(minHeight),
                    paddingBottom: bottomInset > 0 ? bottomInset : u(12),
                  },
                ]}
              >
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: u(L.contentPadX) }}
                >
                  {children}
                </ScrollView>
              </View>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

export function WithdrawVerificationModal({
  u,
  visible,
  screenWidth,
  bottomInset,
  onClose,
  onVerify,
}: ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  onClose: () => void;
  onVerify?: (code: string) => void;
}) {
  const L = WITHDRAW_MODAL_LAYOUT;
  const copy = WITHDRAW_MODAL_COPY;
  const [code, setCode] = useState('');

  const handleClose = useCallback(() => {
    setCode('');
    onClose();
  }, [onClose]);

  const handleVerify = useCallback(() => {
    if (code.length < WITHDRAW_OTP_LENGTH) {
      Alert.alert('Verification', 'Please enter the 4-digit verification code.');
      return;
    }
    onVerify?.(code);
    setCode('');
  }, [code, onVerify]);

  const handleResend = useCallback(() => {
    Alert.alert('Code Sent', 'A new verification code has been sent.');
  }, []);

  return (
    <WithdrawBottomSheet
      u={u}
      visible={visible}
      screenWidth={screenWidth}
      bottomInset={bottomInset}
      minHeight={L.verificationSheetMinHeight}
      onClose={handleClose}
    >
      <WithdrawModalHandle u={u} />
      <WithdrawModalIconBadge u={u} />

      <Text
        style={{
          marginTop: u(L.titleMarginTop),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
          textAlign: 'center',
          textTransform: 'capitalize',
          ...androidFont,
        }}
      >
        {copy.verificationTitle}
      </Text>

      <Text
        style={{
          marginTop: u(12),
          alignSelf: 'center',
          maxWidth: u(L.verificationSubtitleMaxWidth),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.subtitleSize),
          lineHeight: u(L.subtitleLineHeight),
          color: L.subtitleColor,
          opacity: L.subtitleOpacity,
          textAlign: 'center',
          ...androidFont,
        }}
      >
        {copy.verificationSubtitle}
      </Text>

      <WithdrawOtpRow u={u} value={code} onChange={setCode} />

      <View style={{ marginTop: u(L.resendMarginTop), alignItems: 'center' }}>
        <Text
          style={{
            fontFamily: FIGMA_FONT.regular,
            fontSize: u(15),
            lineHeight: u(20),
            color: '#000000',
            textAlign: 'center',
            ...androidFont,
          }}
        >
          Didn't receive the code?
        </Text>
        <Pressable
          onPress={handleResend}
          accessibilityRole="button"
          accessibilityLabel="Resend code"
          style={{ marginTop: u(4) }}
        >
          <Text
            style={{
              fontFamily: FIGMA_FONT.medium,
              fontSize: u(15),
              lineHeight: u(20),
              color: '#fe5200',
              textDecorationLine: 'underline',
              textAlign: 'center',
              ...androidFont,
            }}
          >
            Resend Now
          </Text>
        </Pressable>
      </View>

      <View style={{ alignItems: 'center', marginTop: u(L.buttonMarginTop) }}>
        <WithdrawModalPrimaryButton u={u} label={copy.verifyButton} onPress={handleVerify} />
      </View>
    </WithdrawBottomSheet>
  );
}

export function WithdrawSuccessModal({
  u,
  visible,
  screenWidth,
  bottomInset,
  onClose,
  onBackToWallet,
}: ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  onClose: () => void;
  onBackToWallet?: () => void;
}) {
  const L = WITHDRAW_MODAL_LAYOUT;
  const copy = WITHDRAW_MODAL_COPY;

  const handleBackToWallet = useCallback(() => {
    onBackToWallet?.();
    onClose();
  }, [onBackToWallet, onClose]);

  return (
    <WithdrawBottomSheet
      u={u}
      visible={visible}
      screenWidth={screenWidth}
      bottomInset={bottomInset}
      minHeight={L.successSheetMinHeight}
      onClose={onClose}
    >
      <WithdrawModalHandle u={u} />
      <WithdrawModalIconBadge u={u} />

      <Text
        style={{
          marginTop: u(L.titleMarginTop),
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(L.titleSize),
          lineHeight: u(L.titleLineHeight),
          color: L.titleColor,
          textAlign: 'center',
          textTransform: 'capitalize',
          ...androidFont,
        }}
      >
        {copy.successTitle}
      </Text>

      <Text
        numberOfLines={2}
        style={{
          marginTop: u(12),
          alignSelf: 'center',
          maxWidth: u(L.subtitleMaxWidth),
          fontFamily: FIGMA_FONT.regular,
          fontSize: u(L.subtitleSize),
          lineHeight: u(L.subtitleLineHeight),
          color: L.subtitleColor,
          opacity: L.subtitleOpacity,
          textAlign: 'center',
          ...androidFont,
        }}
      >
        {copy.successSubtitle}
      </Text>

      <View style={{ alignItems: 'center', marginTop: u(L.buttonMarginTop) }}>
        <WithdrawModalPrimaryButton
          u={u}
          label={copy.backToWalletButton}
          onPress={handleBackToWallet}
        />
      </View>
    </WithdrawBottomSheet>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheetHost: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    overflow: 'hidden',
  },
  primaryButton: {
    backgroundColor: '#fe5200',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#221B3F',
    shadowOffset: { width: 0, height: 25 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 8,
  },
});
