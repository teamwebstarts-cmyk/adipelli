import React from 'react';
import {
  ActivityIndicator,
  Image,
  ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AUTH_ASSETS } from './authAssets';
import { u } from './AuthLayout';

export const FIGMA_W = 428;

export const AUTH_FIGMA = {
  label: '#282727',
  placeholder: '#c7c7c7',
  inputText: 'rgba(0,0,0,0.8)',
  link: '#083b30',
  footerMuted: '#1c1b1f',
  otpMuted: '#3e4958',
};

const CTA_BG = require('../../assets/images/cta-bg.png');

export function fieldShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 4,
  };
}

export function formatOtpTimer(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AuthFieldRow(props: {
  sx: number;
  icon: ImageSourcePropType;
  suffix?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { sx, icon, suffix, children } = props;
  return (
    <View
      style={[
        figmaAuthStyles.fieldRow,
        fieldShadow(),
        {
          height: u(55, sx),
          borderRadius: u(10, sx),
          paddingRight: suffix ? u(12, sx) : u(14, sx),
        },
      ]}
    >
      <Image
        source={icon}
        style={{
          width: u(24, sx),
          height: u(24, sx),
          marginLeft: u(15, sx),
        }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <View style={{ flex: 1, marginLeft: u(10, sx), justifyContent: 'center' }}>
        {children}
      </View>
      {suffix}
    </View>
  );
}

export function OrDivider({ sx }: { sx: number }) {
  return (
    <View style={[figmaAuthStyles.orRow, { marginVertical: u(18, sx) }]}>
      <Image
        source={AUTH_ASSETS.lineOrDivider}
        style={{ flex: 1, height: u(2, sx), maxHeight: 2 }}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
      />
      <Text style={[figmaAuthStyles.orText, { marginHorizontal: u(14, sx) }]}>OR</Text>
      <Image
        source={AUTH_ASSETS.lineOrDivider}
        style={{ flex: 1, height: u(2, sx), maxHeight: 2 }}
        resizeMode="stretch"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

export function PrimaryCta({
  sx,
  label,
  onPress,
  loading,
  disabled,
}: {
  sx: number;
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const dim = !!(loading || disabled);
  return (
    <View style={{ marginTop: u(22, sx), width: '100%' }}>
      <Pressable
        onPress={onPress}
        disabled={dim}
        style={{
          height: u(55, sx),
          borderRadius: u(10, sx),
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: dim ? 0.65 : 1,
        }}
      >
        <Image
          source={CTA_BG}
          style={StyleSheet.absoluteFillObject}
          resizeMode="stretch"
          accessibilityIgnoresInvertColors
        />
        {loading ? (
          <ActivityIndicator color="#ffffff" style={{ zIndex: 1 }} />
        ) : (
          <Text
            style={[
              figmaAuthStyles.primaryCtaText,
              {
                fontSize: u(16, sx),
                letterSpacing: 1,
                zIndex: 1,
              },
            ]}
          >
            {label}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

export function GoogleCta({
  sx,
  onPress,
  loading,
  disabled,
}: {
  sx: number;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const dim = !!(loading || disabled);
  return (
    <Pressable
      onPress={onPress}
      disabled={dim}
      style={[
        figmaAuthStyles.googleRow,
        fieldShadow(),
        {
          marginTop: u(4, sx),
          height: u(55, sx),
          borderRadius: u(10, sx),
          opacity: dim ? 0.65 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={AUTH_FIGMA.link} />
      ) : (
        <>
          <Image
            source={AUTH_ASSETS.iconGoogle}
            style={{ width: u(24, sx), height: u(24, sx), marginRight: u(10, sx) }}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
          <Text style={[figmaAuthStyles.googleLabel, { fontSize: u(16, sx) }]}>
            Continue with Google
          </Text>
        </>
      )}
    </Pressable>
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

export const figmaAuthStyles = StyleSheet.create({
  label: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: AUTH_FIGMA.label,
    letterSpacing: 0.16,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dddddd',
  },
  input: {
    flex: 1,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontSize: 16,
    color: AUTH_FIGMA.inputText,
    fontFamily: 'Parkinsans_400Regular',
  },
  forgotLink: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: AUTH_FIGMA.link,
    textDecorationLine: 'underline',
  },
  primaryCtaText: {
    color: '#ffffff',
    fontFamily: 'Parkinsans_500Medium',
    textTransform: 'uppercase',
    lineHeight: 23,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  orText: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: '#000000',
    textTransform: 'capitalize',
  },
  googleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dddddd',
  },
  googleLabel: {
    fontFamily: 'Parkinsans_400Regular',
    color: '#242424',
    textTransform: 'capitalize',
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    width: '100%',
    gap: 4,
  },
  footerMuted: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: AUTH_FIGMA.footerMuted,
  },
  footerLink: {
    fontFamily: 'Parkinsans_600SemiBold',
    fontSize: 16,
    color: AUTH_FIGMA.link,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  otpHintPlain: {
    fontFamily: 'Parkinsans_400Regular',
    color: AUTH_FIGMA.footerMuted,
  },
  otpBox: {
    textAlign: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dddddd',
    fontFamily: 'Parkinsans_500Medium',
    color: AUTH_FIGMA.inputText,
  },
  timerText: {
    alignSelf: 'center',
    fontFamily: 'Parkinsans_400Regular',
    color: AUTH_FIGMA.otpMuted,
  },
  otpLink: {
    fontFamily: 'Parkinsans_500Medium',
    color: AUTH_FIGMA.link,
    textDecorationLine: 'underline',
  },
  changeEmail: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 16,
    color: AUTH_FIGMA.link,
    textDecorationLine: 'underline',
  },
});
