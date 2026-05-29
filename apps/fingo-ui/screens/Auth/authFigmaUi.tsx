import React from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { FIGMA_COLORS, FIGMA_RADII, FIGMA_SHADOWS } from '../../theme/figmaTheme';
import { FIGMA_FONT_WEIGHT, FIGMA_TYPOGRAPHY } from '../../theme/fonts';
import { u } from '../../utils/figmaScale';
import { AUTH_ASSETS } from './authAssets';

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

export function AuthFieldRow({
  sx,
  icon,
  suffix,
  children,
  heightPt = 60,
}: {
  sx: number;
  icon: number;
  suffix?: React.ReactNode;
  children: React.ReactNode;
  heightPt?: number;
}) {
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
      <Image
        source={icon}
        style={{
          width: u(22, sx),
          height: u(23, sx),
          marginLeft: u(20, sx),
        }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <View style={{ flex: 1, marginLeft: u(14, sx), justifyContent: 'center' }}>{children}</View>
      {suffix}
    </View>
  );
}

export function EyeToggle({
  sx,
  onPress,
}: {
  sx: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Toggle password visibility"
      style={{ marginRight: u(20, sx) }}
    >
      <Image
        source={AUTH_ASSETS.iconEye}
        style={{ width: u(24, sx), height: u(24, sx) }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
    </Pressable>
  );
}

export function PrimaryCta({
  sx,
  label,
  onPress,
  loading,
}: {
  sx: number;
  label: string;
  onPress: () => void;
  loading?: boolean;
}) {
  return (
    <View style={{ width: '100%', marginTop: u(18, sx) }}>
      <View style={{ width: '100%', height: u(60, sx) }}>
        <View
          style={[
            authStyles.primaryGlow,
            FIGMA_SHADOWS.primaryButtonGlow,
            {
              width: u(335.29, sx),
              height: u(14.5, sx),
              borderRadius: u(12, sx),
              bottom: u(-6, sx),
            },
          ]}
        />
        <Pressable
          onPress={onPress}
          disabled={loading}
          style={[
            authStyles.primaryButton,
            {
              height: u(60, sx),
              borderRadius: u(FIGMA_RADII.primaryButton, sx),
              opacity: loading ? 0.65 : 1,
            },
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
                },
              ]}
            >
              {label}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

export function OrDivider({ sx }: { sx: number }) {
  return (
    <View style={[authStyles.orRow, { marginTop: u(21, sx), marginBottom: u(24, sx) }]}>
      <Image
        source={AUTH_ASSETS.lineOrDivider}
        style={{ flex: 1, height: u(1, sx), maxHeight: 1 }}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
      />
      <Text style={[authStyles.orText, { marginHorizontal: u(14, sx), fontSize: u(16, sx) }]}>OR</Text>
      <Image
        source={AUTH_ASSETS.lineOrDivider}
        style={{ flex: 1, height: u(1, sx), maxHeight: 1 }}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

export function GoogleCta({
  sx,
  onPress,
  loading,
}: {
  sx: number;
  onPress: () => void;
  loading?: boolean;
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
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={FIGMA_COLORS.primary} />
      ) : (
        <>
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
          <Text style={[authStyles.googleLabel, { fontSize: u(16, sx) }]}>Continue with Google</Text>
        </>
      )}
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
      <Pressable onPress={onPress} accessibilityRole="button">
        <Text style={[authStyles.promptAction, { fontSize: u(16, sx) }]}>{actionLabel}</Text>
      </Pressable>
    </View>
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
    textTransform: 'lowercase',
  },
  inputFilled: {
    ...FIGMA_TYPOGRAPHY.inputFilled,
    color: FIGMA_COLORS.inputText,
    textTransform: 'lowercase',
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
    fontFamily: FIGMA_TYPOGRAPHY.forgotLink.fontFamily,
    fontWeight: FIGMA_FONT_WEIGHT.semibold,
    fontSize: 16,
    color: FIGMA_COLORS.primary,
  },
});
