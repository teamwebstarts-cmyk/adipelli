import { useState } from 'react';
import { Platform, Text, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../../navigation/RootNavigator';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { FIGMA_TYPOGRAPHY } from '../../../theme/fonts';
import AuthLayout from '../AuthLayout';
import { AUTH_ASSETS } from '../authAssets';
import {
  AuthFieldRow,
  AuthPromptRow,
  authStyles,
  PrimaryCta,
} from '../authFigmaUi';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const FORGOT_PASSWORD_MASCOT = {
  top: 51.45,
  left: 286.21,
  width: 87.29,
  height: 90.28,
  overlay: AUTH_ASSETS.mascotQuestion,
  overlayStyle: { right: -4, bottom: 8, width: 42, height: 42 },
} as const;

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u } = useFigmaScale();
  const [email, setEmail] = useState('');

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle={'Enter your email and we will send\na reset code.'}
      titleStyle={FIGMA_TYPOGRAPHY.forgotPasswordTitle}
      titleTopFromCard={43}
      subtitleMaxWidth={268.569}
      headerIcon={AUTH_ASSETS.iconPadlockForgot}
      showBackButton
      onBack={() => navigation.goBack()}
      mascot={FORGOT_PASSWORD_MASCOT}
    >
      <Text style={[authStyles.label, { fontSize: u(16), marginBottom: u(10) }]}>
        Email Address
      </Text>
      <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconEmail}>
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

      <PrimaryCta sx={sx} label="Sign in" onPress={() => { }} />

      <AuthPromptRow
        sx={sx}
        prompt="Remember Password?"
        actionLabel="Sign In"
        onPress={() => navigation.navigate('SignIn')}
      />
    </AuthLayout>
  );
}
