import React, { useCallback, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Trash2 } from 'lucide-react-native';

import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  DELETE_ACCOUNT_OTP_SHEET_COPY,
  DELETE_ACCOUNT_OTP_SHEET_LAYOUT,
} from './deleteAccountOtpSheetAssets';

type ScaleProps = { u: (n: number) => number };

const OTP_LENGTH = 6;

function SheetHandle({ u }: { u: (n: number) => number }) {
  const L = DELETE_ACCOUNT_OTP_SHEET_LAYOUT;
  return (
    <View
      style={{
        alignSelf: 'center',
        width: u(L.handleWidth),
        height: u(L.handleHeight),
        borderRadius: u(100),
        backgroundColor: L.handleColor,
        marginTop: u(12),
      }}
    />
  );
}

/** Hero badge with a soft peach ring (matches Account/Logout sheets). */
function HeroTrashBadge({ u }: { u: (n: number) => number }) {
  const L = DELETE_ACCOUNT_OTP_SHEET_LAYOUT;
  const outer = u(L.heroOuterSize);
  const inner = u(L.heroInnerSize);

  return (
    <View
      style={{
        width: outer,
        height: outer,
        borderRadius: outer / 2,
        backgroundColor: L.heroOuterBg,
        borderWidth: 1,
        borderColor: L.heroBorder,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
      }}
    >
      <View
        style={{
          width: inner,
          height: inner,
          borderRadius: inner / 2,
          backgroundColor: L.heroInnerBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Trash2 size={26} color="#FE5200" strokeWidth={2} />
      </View>
    </View>
  );
}

function SheetDualButtons({
  u,
  primaryLabel,
  onCancel,
  onPrimary,
  primaryDisabled,
  cancelDisabled,
}: {
  u: (n: number) => number;
  primaryLabel: string;
  onCancel: () => void;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  cancelDisabled?: boolean;
}) {
  const L = DELETE_ACCOUNT_OTP_SHEET_LAYOUT;
  const copy = DELETE_ACCOUNT_OTP_SHEET_COPY;

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: u(L.contentWidth),
        alignSelf: 'center',
        marginTop: u(20),
      }}
    >
      <Pressable
        onPress={onCancel}
        disabled={cancelDisabled}
        accessibilityRole="button"
        accessibilityLabel={copy.cancel}
        style={({ pressed }) => ({
          width: u(L.buttonWidth),
          height: u(L.buttonHeight),
          borderRadius: u(L.cancelRadius),
          borderWidth: 1,
          borderColor: L.cancelBorder,
          backgroundColor: '#ffffff',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: cancelDisabled ? 0.5 : pressed ? 0.85 : 1,
        })}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.medium,
            fontSize: u(15),
            color: '#2a2929',
          }}
        >
          {copy.cancel}
        </Text>
      </Pressable>

      <Pressable
        onPress={onPrimary}
        disabled={primaryDisabled}
        accessibilityRole="button"
        accessibilityLabel={copy.verify}
        style={({ pressed }) => ({
          width: u(L.buttonWidth),
          height: u(L.buttonHeight),
          borderRadius: u(L.primaryRadius),
          backgroundColor: L.primaryBg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: primaryDisabled ? 0.55 : pressed ? 0.85 : 1,
        })}
      >
        <Text
          style={{
            fontFamily: FIGMA_FONT.semibold,
            fontSize: u(15),
            color: '#ffffff',
          }}
        >
          {primaryLabel}
        </Text>
      </Pressable>
    </View>
  );
}

/**
 * 6-digit OTP input row — same look as the existing Account-OTP row
 * (rounded boxes that highlight in brand orange when focused or filled).
 */
function OtpRow({
  u,
  digits,
  setDigits,
  error,
}: {
  u: (n: number) => number;
  digits: string[];
  setDigits: (next: string[]) => void;
  error?: string;
}) {
  const L = DELETE_ACCOUNT_OTP_SHEET_LAYOUT;
  const inputsRef = useRef<Array<TextInput | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState(0);

  const updateDigit = useCallback(
    (index: number, text: string) => {
      const clean = text.replace(/\D/g, '').slice(-1);
      const next = [...digits];
      while (next.length < OTP_LENGTH) next.push('');
      next[index] = clean;
      setDigits(next);
      if (clean && index < OTP_LENGTH - 1) {
        inputsRef.current[index + 1]?.focus();
      }
    },
    [digits, setDigits],
  );

  const handleKeyPress = useCallback(
    (index: number, key: string) => {
      if (key === 'Backspace' && !digits[index] && index > 0) {
        inputsRef.current[index - 1]?.focus();
      }
    },
    [digits],
  );

  return (
    <View style={{ width: '100%' }}>
      {error ? (
        <Text
          style={{
            color: '#DC2626',
            fontSize: u(12),
            lineHeight: u(16),
            marginTop: u(2),
            marginBottom: u(8),
          }}
        >
          {error}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          width: '100%',
          columnGap: u(L.otpBoxGap),
        }}
      >
        {digits.map((digit, index) => (
          <View
            key={index}
            style={{
              width: u(L.otpBoxSize),
              height: u(L.otpBoxSize),
              borderRadius: u(L.otpBoxRadius),
              borderWidth: 1.5,
              borderColor: error
                ? '#DC2626'
                : focusedIndex === index || digit
                  ? FIGMA_COLORS.primary
                  : FIGMA_COLORS.border,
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
              onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
              onFocus={() => setFocusedIndex(index)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              autoFocus={index === 0 && !digit}
              accessibilityLabel={`OTP digit ${index + 1}`}
              style={{
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(L.otpDigitFontSize),
                lineHeight: u(L.otpDigitLineHeight),
                color: '#191818',
                textAlign: 'center',
                padding: 0,
                ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
              }}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

function DeleteAccountOtpSheetPanel({
  u,
  screenWidth,
  bottomInset,
  digits,
  setDigits,
  error,
  countdown,
  isSending,
  onResend,
  isVerifying,
  onCancel,
  onVerify,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  digits: string[];
  setDigits: (next: string[]) => void;
  error?: string;
  countdown: number;
  isSending: boolean;
  onResend: () => void;
  isVerifying: boolean;
  onCancel: () => void;
  onVerify: () => void;
}) {
  const L = DELETE_ACCOUNT_OTP_SHEET_LAYOUT;
  const copy = DELETE_ACCOUNT_OTP_SHEET_COPY;
  const sheetWidth = u(L.sheetWidth);

  const resendLabel = isSending
    ? copy.resendSending
    : countdown > 0
      ? copy.resendCountdown(countdown)
      : copy.resendIdle;

  const verifyDisabled =
    isVerifying || digits.some((d) => !d);
  const cancelDisabled = isVerifying;

  return (
    <View
      style={{
        position: 'absolute',
        left: (screenWidth - sheetWidth) / 2,
        bottom: bottomInset + u(L.sheetBottom),
        width: sheetWidth,
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: u(L.sheetRadius),
            minHeight: u(L.sheetHeight),
            paddingBottom: u(20),
          }}
        >
          <SheetHandle u={u} />

          <View style={{ marginTop: u(20) }}>
            <HeroTrashBadge u={u} />
          </View>

          <Text
            style={{
              marginTop: u(16),
              fontFamily: FIGMA_FONT.semibold,
              fontSize: u(L.titleSize),
              lineHeight: u(33),
              color: '#070606',
              textAlign: 'center',
            }}
          >
            {copy.title}
          </Text>

          <Text
            style={{
              marginTop: u(8),
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.subtitleSize),
              lineHeight: u(22),
              color: '#2a2929',
              textAlign: 'center',
              paddingHorizontal: u(28),
              opacity: 0.7,
            }}
          >
            {copy.subtitle}
          </Text>

          <Text
            style={{
              marginTop: u(20),
              marginLeft: u(L.sheetPadX),
              fontFamily: FIGMA_FONT.regular,
              fontSize: u(L.fieldLabelSize),
              color: '#282727',
              letterSpacing: u(0.16),
            }}
          >
            {copy.otpLabel}
          </Text>

          <View style={{ marginTop: u(12), paddingHorizontal: u(L.sheetPadX) }}>
            <OtpRow
              u={u}
              digits={digits}
              setDigits={setDigits}
              error={error}
            />
          </View>

          <SheetDualButtons
            u={u}
            primaryLabel={isVerifying ? copy.verifying : copy.verify}
            onCancel={onCancel}
            onPrimary={onVerify}
            primaryDisabled={verifyDisabled}
            cancelDisabled={cancelDisabled}
          />

          <Pressable
            onPress={onResend}
            disabled={countdown > 0 || isSending}
            accessibilityRole="button"
            accessibilityLabel="Resend OTP code"
            accessibilityState={{ disabled: countdown > 0 || isSending }}
            style={{
              marginTop: u(15),
              alignSelf: 'center',
              opacity: countdown > 0 || isSending ? 0.45 : 1,
            }}
          >
            <Text
              style={{
                fontFamily: FIGMA_FONT.semibold,
                fontSize: u(14),
                color: FIGMA_COLORS.primary,
                textAlign: 'center',
                textDecorationLine: 'underline',
              }}
            >
              {resendLabel}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

export function DeleteAccountOtpSheet({
  u,
  screenWidth,
  bottomInset,
  visible,
  digits,
  setDigits,
  error,
  countdown,
  isSending,
  onResend,
  isVerifying,
  onCancel,
  onVerify,
}: ScaleProps & {
  screenWidth: number;
  bottomInset: number;
  visible: boolean;
  digits: string[];
  setDigits: (next: string[]) => void;
  error?: string;
  countdown: number;
  isSending: boolean;
  onResend: () => void;
  isVerifying: boolean;
  onCancel: () => void;
  onVerify: () => void;
}) {
  // The parent owns the OTP error state — clearing happens via setDigits.
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <Pressable
        style={styles.backdrop}
        onPress={isVerifying ? undefined : onCancel}
        accessibilityLabel="Close delete-account sheet"
      >
        <Pressable style={styles.sheetHost} onPress={(e) => e.stopPropagation()}>
          <DeleteAccountOtpSheetPanel
            u={u}
            screenWidth={screenWidth}
            bottomInset={bottomInset}
            digits={digits}
            setDigits={setDigits}
            error={error}
            countdown={countdown}
            isSending={isSending}
            onResend={onResend}
            isVerifying={isVerifying}
            onCancel={onCancel}
            onVerify={onVerify}
          />
        </Pressable>
      </Pressable>
    </Modal>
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
});