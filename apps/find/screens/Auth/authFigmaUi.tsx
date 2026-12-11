import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageSourcePropType,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputKeyPressEventData,
  View,
} from 'react-native';

import { FIGMA_COLORS, FIGMA_LAYOUT, FIGMA_RADII, FIGMA_SHADOWS } from '../../theme/figmaTheme';
import { FIGMA_FONT, FIGMA_TYPOGRAPHY } from '../../theme/fonts';
import { u } from '../../utils/figmaScale';
import { AUTH_ASSETS } from './authAssets';
import ButtonShadowSvg from '../../assets/images/auth/sign_in/buttone_butto_shadow.svg';

/** Figma 101:664 / 101:687 — header decorative pin + glow (428pt frame). */
export const AUTH_HEADER_DECO = {
  glow: {
    left: 208.5,
    top: -118.539,
    width: 357,
    height: 442,
  },
  maskGroup: {
    left: 382.93310546875,
    top: 79,
    width: 49.56689453125,
    height: 116.00116729736328,
    heightExtra: 28,
    widthExtra: -5,
  },
} as const;

export function fieldShadowStyle() {
  return FIGMA_SHADOWS.field;
}

/** Shared auth card background — peach gradient mask, anchored bottom of white card. */
export function AuthCardBackground({
  screenW,
  sx,
}: {
  screenW: number;
  sx: number;
}) {
  const CardBg = AUTH_ASSETS.cardBackground;

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: screenW,
        height: u(FIGMA_LAYOUT.cardBackgroundHeight, sx),
      }}
    >
      <Image
        source={CardBg}
        style={StyleSheet.absoluteFillObject}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

export function AuthFieldRow({
  sx,
  icon,
  iconElement,
  suffix,
  children,
  heightPt = 60,
  iconInsetLeft = 20,
}: {
  sx: number;
  icon?: number;
  iconElement?: React.ReactNode;
  suffix?: React.ReactNode;
  children: React.ReactNode;
  heightPt?: number;
  iconInsetLeft?: number;
}) {
  const iconSize = u(22, sx);
  const iconHeight = u(23, sx);

  return (
    <View
      style={[
        authStyles.fieldRow,
        fieldShadowStyle(),
        {
          height: u(heightPt, sx),
          borderRadius: u(FIGMA_RADII.field, sx),
        },
      ]}
    >
      <View
        style={{
          width: iconSize,
          height: iconHeight,
          marginLeft: u(iconInsetLeft, sx),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {iconElement ??
          (icon ? (
            <Image
              source={icon}
              style={{ width: iconSize, height: iconHeight }}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
          ) : null)}
      </View>
      <View style={{ flex: 1, marginLeft: u(14, sx), justifyContent: 'center' }}>{children}</View>
      {suffix}
    </View>
  );
}

export function EyeToggle({
  sx,
  onPress,
  visible = false,
  iconElement,
  iconElementOff,
}: {
  sx: number;
  onPress: () => void;
  /** When true, password is visible (plain text). */
  visible?: boolean;
  iconElement?: React.ReactNode;
  iconElementOff?: React.ReactNode;
}) {
  const size = u(24, sx);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={visible ? 'Hide password' : 'Show password'}
      accessibilityState={{ selected: visible }}
      style={{
        marginRight: u(20, sx),
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {visible
        ? (iconElementOff ??
          iconElement ?? (
            <Image
              source={AUTH_ASSETS.iconEye}
              style={{ width: size, height: size, opacity: 0.45 }}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
          ))
        : (iconElement ?? (
          <Image
            source={AUTH_ASSETS.iconEye}
            style={{ width: size, height: size }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        ))}
    </Pressable>
  );
}

export function PrimaryCta({
  sx,
  label,
  onPress,
  loading,
  marginTop = 18,
  showGlow = true,
}: {
  sx: number;
  label: string;
  onPress: () => void;
  loading?: boolean;
  marginTop?: number;
  showGlow?: boolean;
}) {
  return (
    <View style={{ width: '100%', marginTop: u(marginTop, sx) }}>
      <View style={{ width: '100%', height: u(60, sx) }}>
        <Pressable
          onPress={onPress}
          disabled={loading}
          style={[
            authStyles.primaryButton,
            {
              height: u(60, sx),
              borderRadius: u(FIGMA_RADII.primaryButton, sx),
              opacity: loading ? 0.65 : 1,
              paddingHorizontal: u(16, sx),
            },
            showGlow ? FIGMA_SHADOWS.primaryButtonGlow : null,
          ]}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text
              style={[
                authStyles.primaryCtaText,
                {
                  fontSize: u(16, sx),
                  lineHeight: u(23, sx),
                  letterSpacing: u(1, sx),
                  textAlign: 'center',
                },
              ]}
              {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
            >
              {label}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

export function GoogleCta({
  sx,
  onPress,
  loading,
  iconElement,
  marginTop = 0,
}: {
  sx: number;
  onPress: () => void;
  loading?: boolean;
  iconElement?: React.ReactNode;
  marginTop?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={[
        authStyles.googleRow,
        fieldShadowStyle(),
        {
          height: u(55, sx),
          borderRadius: u(FIGMA_RADII.field, sx),
          opacity: loading ? 0.65 : 1,
          marginTop: u(marginTop, sx),
          paddingHorizontal: u(16, sx),
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={FIGMA_COLORS.primary} />
      ) : (
        <View style={authStyles.googleRowInner}>
          {iconElement ?? (
            <Image
              source={AUTH_ASSETS.iconGoogle}
              style={{
                width: u(19, sx),
                height: u(19, sx),
                marginRight: u(10, sx),
              }}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
          )}
          <Text
            style={[
              authStyles.googleLabel,
              { fontSize: u(16, sx), lineHeight: u(20, sx), flexShrink: 0 },
            ]}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          >
            Continue with Google
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function OrDivider({
  sx,
  dividerSource,
  marginTop = 21,
  marginBottom = 24,
}: {
  sx: number;
  dividerSource?: ImageSourcePropType;
  marginTop?: number;
  marginBottom?: number;
}) {
  const line = dividerSource ?? AUTH_ASSETS.lineOrDivider;

  return (
    <View
      style={[
        authStyles.orRow,
        { marginTop: u(marginTop, sx), marginBottom: u(marginBottom, sx) },
      ]}
    >
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: FIGMA_COLORS.border }} />
      <Text style={[authStyles.orText, { marginHorizontal: u(14, sx), fontSize: u(16, sx) }]}>OR</Text>
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: FIGMA_COLORS.border }} />
    </View>
  );
}

export function ForgotPasswordLink({
  sx,
  onPress,
  marginTop = 11,
}: {
  sx: number;
  onPress: () => void;
  marginTop?: number;
}) {
  const fontSize = u(16, sx);
  const lineHeight = u(20, sx);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel="Forgot Password"
      style={{
        alignSelf: 'stretch',
        marginTop: u(marginTop, sx),
        alignItems: 'flex-end',
      }}
    >
      <Text
        style={[
          authStyles.forgotLink,
          {
            fontSize,
            lineHeight,
            letterSpacing: 0,
            textAlign: 'right',
          },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        Forgot Password?
      </Text>
    </Pressable>
  );
}

export function AuthPromptRow({
  sx,
  prompt,
  actionLabel,
  onPress,
}: {
  sx: number;
  prompt: string;
  actionLabel: string;
  onPress: () => void;
}) {
  return (
    <View style={[authStyles.promptRow, { marginTop: u(32, sx) }]}>
      <Text style={[authStyles.promptText, { fontSize: u(16, sx) }]}>{prompt}</Text>
      <Pressable onPress={onPress} accessibilityRole="button" style={{ marginLeft: u(5, sx) }}>
        <Text style={[authStyles.promptAction, { fontSize: u(16, sx) }]}>{actionLabel}</Text>
      </Pressable>
    </View>
  );
}

export function ChangeEmailLink({
  sx,
  onPress,
  marginBottom = 10,
}: {
  sx: number;
  onPress: () => void;
  marginBottom?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel="Change email"
      style={{
        alignSelf: 'stretch',
        alignItems: 'flex-end',
        marginBottom: u(marginBottom, sx),
      }}
    >
      <Text
        style={[
          authStyles.changeLink,
          { fontSize: u(16, sx), lineHeight: u(20, sx) },
        ]}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        Change
      </Text>
    </Pressable>
  );
}

export function OtpInputRow({
  sx,
  value,
  onChange,
  length = 6,
  boxSize = 55,
  boxGap = 11,
  boxRadius = 15,
  digitFontSize = 22,
  digitLineHeight = 28,
  marginBottom = 0,
}: {
  sx: number;
  value: string;
  onChange: (next: string) => void;
  length?: number;
  boxSize?: number;
  boxGap?: number;
  boxRadius?: number;
  digitFontSize?: number;
  digitLineHeight?: number;
  marginBottom?: number;
}) {
  const inputsRef = useRef<Array<TextInput | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const digits = Array.from({ length }, (_, index) => value[index] ?? '');

  const focusIndex = useCallback((index: number) => {
    inputsRef.current[index]?.focus();
  }, []);

  const updateDigit = useCallback(
    (index: number, text: string) => {
      const cleanText = text.replace(/\D/g, '');
      if (cleanText.length > 1) {
        const pastedOtp = cleanText.slice(0, length);
        onChange(pastedOtp);
        const nextFocusIndex = Math.min(pastedOtp.length, length - 1);
        focusIndex(nextFocusIndex);
        return;
      }

      const digit = cleanText.slice(-1);
      const nextDigits = value.split('');
      while (nextDigits.length < length) {
        nextDigits.push('');
      }
      nextDigits[index] = digit;
      onChange(nextDigits.join('').slice(0, length));

      if (digit && index < length - 1) {
        focusIndex(index + 1);
      }
    },
    [focusIndex, length, onChange, value],
  );

  // Backspace clears the current digit in one press; if the current box is
  // already empty, it clears the previous digit AND moves focus back.
  // Without this, clearing a digit took three taps: focus the box (1),
  // reveal the OS cut/copy toolbar (2), tap delete (3).
  const handleKeyPress = useCallback(
    (index: number, event: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
      if (event.nativeEvent.key !== 'Backspace') return;
      const next = value.split('');
      while (next.length < length) next.push('');
      if (next[index]) {
        // Current box has a digit — clear it, keep focus.
        next[index] = '';
        onChange(next.join('').slice(0, length));
      } else if (index > 0) {
        // Already empty — clear the previous digit and move focus.
        next[index - 1] = '';
        onChange(next.join('').slice(0, length));
        focusIndex(index - 1);
      }
    },
    [focusIndex, length, onChange, value],
  );

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: u(marginBottom, sx),
        columnGap: u(boxGap, sx),
      }}
    >
      {digits.map((digit, index) => (
        <View
          key={index}
          style={[
            authStyles.otpBox,
            fieldShadowStyle(),
            {
              width: u(boxSize, sx),
              height: u(boxSize, sx),
              borderRadius: u(boxRadius, sx),
              borderColor:
                focusedIndex === index || digit
                  ? FIGMA_COLORS.primary
                  : FIGMA_COLORS.border,
            },
          ]}
        >
          <TextInput
            ref={(ref) => {
              inputsRef.current[index] = ref;
            }}
            value={digit}
            onChangeText={(text) => updateDigit(index, text)}
            onKeyPress={(event) => handleKeyPress(index, event)}
            onFocus={() => setFocusedIndex(index)}
            keyboardType="number-pad"
            maxLength={length}
            // Disable `selectTextOnFocus` — combined with Android's
            // long-press cut/copy toolbar, it takes 3 taps to clear a
            // digit. With it off, one Backspace press clears the current
            // digit; a second Backspace on an empty box moves back and
            // clears the previous digit (see `handleKeyPress`).
            selectTextOnFocus={false}
            accessibilityLabel={`OTP digit ${index + 1}`}
            style={[
              authStyles.otpDigit,
              {
                fontSize: u(digitFontSize, sx),
                lineHeight: u(digitLineHeight, sx),
              },
            ]}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          />
        </View>
      ))}
    </View>
  );
}

export function OtpTimer({
  sx,
  seconds,
  marginTop = 15,
}: {
  sx: number;
  seconds: number;
  marginTop?: number;
}) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  const label = `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;

  return (
    <Text
      accessibilityRole="timer"
      accessibilityLabel={`Time remaining ${label}`}
      style={[
        authStyles.otpTimer,
        {
          marginTop: u(marginTop, sx),
          fontSize: u(14, sx),
          lineHeight: u(25, sx),
          textAlign: 'center',
        },
      ]}
      {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
    >
      {label}
    </Text>
  );
}

export function ResendCodeRow({
  sx,
  onPress,
  disabled = false,
  marginTop = 17,
}: {
  sx: number;
  onPress: () => void;
  disabled?: boolean;
  marginTop?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Resend Code"
      accessibilityState={{ disabled }}
      style={{
        marginTop: u(marginTop, sx),
        alignSelf: 'center',
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <Text
        style={{ fontSize: u(16, sx), lineHeight: u(20, sx), textAlign: 'center' }}
        {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
      >
        <Text style={authStyles.resendPrompt}>Didn&apos;t get the code </Text>
        <Text style={authStyles.resendAction}>Resend Code</Text>
      </Text>
    </Pressable>
  );
}

export const authStyles = StyleSheet.create({
  label: {
    ...FIGMA_TYPOGRAPHY.label,
  },
  input: {
    ...FIGMA_TYPOGRAPHY.input,
    color: FIGMA_COLORS.inputText,
    paddingVertical: Platform.OS === 'ios' ? 0 : 0,
  },
  inputPlaceholder: {
    ...FIGMA_TYPOGRAPHY.input,
    color: FIGMA_COLORS.placeholder,
    lineHeight: 20,
    // Placeholder strings in the Find app (e.g. "email", "enter
    // password") are already typed in the case the Figma designs
    // show — we do not want to mass-rewrite the placeholder to a
    // different case here. `textTransform: 'lowercase'` is therefore
    // intentionally NOT applied: the previous version forced
    // every placeholder into lowercase (rendering "EMAIL" instead of
    // the Figma-spec "email") and, more importantly, ALSO ran on the
    // *filled* input via `inputFilled` below, which silently forced
    // user-typed text to lowercase — breaking uppercase input on
    // every credential field (email, password, name, etc.).
    //
    // Placeholder text case is now controlled at the TextInput
    // level via the literal `placeholder` prop on each screen.
  },
  inputFilled: {
    ...FIGMA_TYPOGRAPHY.inputFilled,
    color: FIGMA_COLORS.inputText,
    lineHeight: 20,
    // Intentionally NO `textTransform` here. The previous version
    // set `textTransform: 'lowercase'` on this style, which silently
    // re-cased every character the user typed on every auth input
    // — so "John" became "john", "P@ssword1" became "p@ssword1",
    // and the user's input never matched what they typed. The
    // Figma designs call for the input text to render exactly as
    // typed (preserving case) — the case is normalised server-side
    // (email lowercased) or via `autoCapitalize` on the TextInput
    // (e.g. "words" for first/last name). The case policy lives on
    // the TextInput, not on the rendered text.
  },
  forgotLink: {
    ...FIGMA_TYPOGRAPHY.forgotLink,
    textAlign: 'right',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: FIGMA_COLORS.screenBg,
    borderWidth: 1,
    borderColor: FIGMA_COLORS.border,
  },
  primaryButton: {
    width: '100%',
    backgroundColor: FIGMA_COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  primaryGlow: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: FIGMA_COLORS.primary,
    opacity: 0.35,
  },
  primaryCtaText: {
    ...FIGMA_TYPOGRAPHY.primaryCta,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  orText: {
    ...FIGMA_TYPOGRAPHY.or,
  },
  googleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: FIGMA_COLORS.screenBg,
    borderWidth: 1,
    borderColor: FIGMA_COLORS.border,
    overflow: 'visible',
  },
  googleRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  googleLabel: {
    ...FIGMA_TYPOGRAPHY.google,
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  promptText: {
    ...FIGMA_TYPOGRAPHY.google,
    color: FIGMA_COLORS.linkPrompt,
  },
  promptAction: {
    fontFamily: FIGMA_FONT.semibold,
    fontSize: 16,
    color: FIGMA_COLORS.primary,
  },
  changeLink: {
    ...FIGMA_TYPOGRAPHY.changeLink,
  },
  otpBox: {
    backgroundColor: FIGMA_COLORS.screenBg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpDigit: {
    width: '100%',
    height: '100%',
    textAlign: 'center',
    fontFamily: FIGMA_FONT.medium,
    color: FIGMA_COLORS.title,
    padding: 0,
  },
  otpTimer: {
    ...FIGMA_TYPOGRAPHY.otpTimer,
  },
  resendPrompt: {
    ...FIGMA_TYPOGRAPHY.resendPrompt,
  },
  resendAction: {
    ...FIGMA_TYPOGRAPHY.resendAction,
  },
});
