import { useCallback, useState } from 'react';
import { Platform, Text, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { AuthStackParamList } from '@/navigation/types';
import { AUTH_CONTENT_LAYOUT, FIGMA_LAYOUT } from '@/theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import AuthLayout from '../AuthLayout';
import {
  AuthFieldRow,
  AuthPromptRow,
  authStyles,
  PrimaryCta,
} from '../authFigmaUi';
import {
  FORGOT_PASSWORD_ASSETS,
  FORGOT_PASSWORD_LAYOUT,
} from '../forgotPasswordAssets';

type NavProp = NativeStackNavigationProp<AuthStackParamList>;

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u } = useFigmaScale();
  const [email, setEmail] = useState('');

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('SignIn');
    }
  }, [navigation]);

  const mascotLayout = FORGOT_PASSWORD_LAYOUT.mascot;

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your email and we will send a reset code."
      titleStyle={FIGMA_TYPOGRAPHY.forgotPasswordTitle}
      titleWidth={AUTH_CONTENT_LAYOUT.titleWidth}
      subtitleMaxWidth={FORGOT_PASSWORD_LAYOUT.subtitleMaxWidth}
      subtitleStyle={{ ...FIGMA_TYPOGRAPHY.subtitle, opacity: 0.7 }}
      headerBg={FORGOT_PASSWORD_ASSETS.headerBg}
      showCardDecorations
      showBackButton
      onBack={handleBack}
      backIconBg={
        <FORGOT_PASSWORD_ASSETS.iconBackBg
          width={u(FIGMA_LAYOUT.backButtonSize)}
          height={u(FIGMA_LAYOUT.backButtonSize)}
          style={{ position: 'absolute' }}
        />
      }
      backIconArrow={
        <FORGOT_PASSWORD_ASSETS.iconBackArrow
          width={u(FIGMA_LAYOUT.backArrowWidth)}
          height={u(FIGMA_LAYOUT.backArrowHeight)}
        />
      }
    >
      <Text
        style={[
          authStyles.label,
          { fontSize: u(16), marginBottom: u(FORGOT_PASSWORD_LAYOUT.labelGap) },
        ]}
      >
        Email Address
      </Text>
      <AuthFieldRow
        sx={sx}
        iconElement={
          <FORGOT_PASSWORD_ASSETS.iconEmail width={u(22)} height={u(23)} />
        }
      >
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="email"
          placeholderTextColor="#c7c7c7"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            email ? authStyles.inputFilled : authStyles.inputPlaceholder,
            { fontSize: u(16) },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <PrimaryCta
        sx={sx}
        label="Sign in"
        marginTop={FORGOT_PASSWORD_LAYOUT.primaryCtaMarginTop}
        onPress={() => navigation.navigate('VerifyOTP')}
      />

      <AuthPromptRow
        sx={sx}
        prompt="Remember Password?"
        actionLabel="Sign In"
        onPress={() => navigation.navigate('SignIn')}
      />
    </AuthLayout>
  );
}
