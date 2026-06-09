import { useCallback, useState } from 'react';
import { Platform, Text, TextInput } from 'react-native';
import { CommonActions, useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { AuthStackParamList, RootStackParamList } from '@/navigation/types';
import { FIGMA_LAYOUT } from '@/theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import AuthLayout from '../AuthLayout';
import {
  AuthFieldRow,
  AuthPromptRow,
  authStyles,
  EyeToggle,
  ForgotPasswordLink,
  GoogleCta,
  OrDivider,
  PrimaryCta,
} from '../authFigmaUi';
import { SIGN_IN_ASSETS, SIGN_IN_LAYOUT } from '../signInAssets';

type NavProp = CompositeNavigationProp<
  NativeStackNavigationProp<AuthStackParamList, 'SignIn'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const L = SIGN_IN_LAYOUT;

function FieldIcon({
  Icon,
  u,
  width = 21.27,
  height = 22.79,
}: {
  Icon: typeof SIGN_IN_ASSETS.iconEmail;
  u: (n: number) => number;
  width?: number;
  height?: number;
}) {
  return <Icon width={u(width)} height={u(height)} />;
}

export default function SignInScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u } = useFigmaScale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const goToHome = useCallback(() => {
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      }),
    );
  }, [navigation]);

  const mascot = L.mascot;

  return (
    <AuthLayout
      title="Sign In"
      subtitle="Enter your credentials to access your account"
      titleStyle={FIGMA_TYPOGRAPHY.forgotPasswordTitle}
      titleWidth={L.title.width}
      subtitleMaxWidth={L.subtitle.width}
      subtitleStyle={{ ...FIGMA_TYPOGRAPHY.subtitle, opacity: 0.7 }}
      headerBg={SIGN_IN_ASSETS.headerBg}
      showHeaderDeco={false}
      showBackButton
      onBack={handleBack}
      backIconBg={
        <SIGN_IN_ASSETS.iconBackBg
          width={u(FIGMA_LAYOUT.backButtonSize)}
          height={u(FIGMA_LAYOUT.backButtonSize)}
          style={{ position: 'absolute' }}
        />
      }
      backIconArrow={
        <SIGN_IN_ASSETS.iconBackArrow
          width={u(FIGMA_LAYOUT.backArrowWidth)}
          height={u(FIGMA_LAYOUT.backArrowHeight)}
        />
      }
    >
      <Text
        style={[
          authStyles.label,
          { fontSize: u(16), marginBottom: u(L.labelToFieldGap) },
        ]}
      >
        Email Address
      </Text>
      <AuthFieldRow
        sx={sx}
        iconInsetLeft={L.fieldIconInsetLeft}
        iconElement={<FieldIcon Icon={SIGN_IN_ASSETS.iconEmail} u={u} />}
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
            {
              fontSize: u(L.emailInput.fontSize),
              lineHeight: u(L.emailInput.lineHeight),
            },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Text
        style={[
          authStyles.label,
          {
            fontSize: u(16),
            marginTop: u(L.emailFieldToPasswordLabelGap),
            marginBottom: u(L.labelToFieldGap),
          },
        ]}
      >
        Password
      </Text>
      <AuthFieldRow
        sx={sx}
        iconInsetLeft={L.fieldIconInsetLeft}
        iconElement={<FieldIcon Icon={SIGN_IN_ASSETS.iconLock} u={u} width={21.32} height={25.89} />}
        suffix={
          <EyeToggle
            sx={sx}
            visible={showPassword}
            iconElement={
              <SIGN_IN_ASSETS.iconEye width={u(24)} height={u(24)} />
            }
            iconElementOff={
              <SIGN_IN_ASSETS.iconEyeOff width={u(24)} height={u(24)} />
            }
            onPress={() => setShowPassword((v) => !v)}
          />
        }
      >
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="enter password"
          placeholderTextColor="#c7c7c7"
          secureTextEntry={!showPassword}
          style={[
            password ? authStyles.inputFilled : authStyles.inputPlaceholder,
            {
              fontSize: u(L.passwordPlaceholder.fontSize),
              lineHeight: u(L.passwordPlaceholder.lineHeight),
            },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <ForgotPasswordLink
        sx={sx}
        marginTop={L.passwordFieldToForgotGap}
        onPress={() => navigation.navigate('ForgotPassword')}
      />

      <PrimaryCta
        sx={sx}
        label="Sign in"
        onPress={goToHome}
        showGlow={false}
        marginTop={L.forgotToSignInGap}
      />

      <OrDivider
        sx={sx}
        dividerSource={SIGN_IN_ASSETS.lineOrDivider}
        marginTop={L.signInToOrGap}
        marginBottom={L.orToGoogleGap}
      />
      <GoogleCta
        sx={sx}
        onPress={goToHome}
        marginTop={0}
        iconElement={
          <SIGN_IN_ASSETS.iconGoogle
            width={u(19)}
            height={u(19)}
            style={{ marginRight: u(10) }}
          />
        }
      />
      <AuthPromptRow
        sx={sx}
        prompt="Don't have an account?"
        actionLabel="Sign Up"
        onPress={() => navigation.navigate('SignUp')}
      />
    </AuthLayout>
  );
}
