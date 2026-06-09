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
  EyeToggle,
  GoogleCta,
  OrDivider,
  PrimaryCta,
} from '../authFigmaUi';
import { SIGN_UP_ASSETS, SIGN_UP_LAYOUT } from '../signUpAssets';

type NavProp = NativeStackNavigationProp<AuthStackParamList>;

function FieldIcon({
  Icon,
  u,
  width = 22,
  height = 23,
}: {
  Icon: typeof SIGN_UP_ASSETS.iconName;
  u: (n: number) => number;
  width?: number;
  height?: number;
}) {
  return <Icon width={u(width)} height={u(height)} />;
}

export default function SignUpScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u } = useFigmaScale();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('SignIn');
    }
  }, [navigation]);

  return (
    <AuthLayout
      title="Sign Up"
      subtitle="Secure sign-up for a personalized experience."
      titleStyle={FIGMA_TYPOGRAPHY.forgotPasswordTitle}
      titleWidth={AUTH_CONTENT_LAYOUT.titleWidth}
      subtitleStyle={{ ...FIGMA_TYPOGRAPHY.subtitle, opacity: 0.7 }}
      subtitleMaxWidth={SIGN_UP_LAYOUT.subtitleMaxWidth}
      headerBg={SIGN_UP_ASSETS.headerBg}
      showMascot={true}
      showBackButton
      onBack={handleBack}
      backIconBg={
        <SIGN_UP_ASSETS.iconBackBg
          width={u(FIGMA_LAYOUT.backButtonSize)}
          height={u(FIGMA_LAYOUT.backButtonSize)}
          style={{ position: 'absolute' }}
        />
      }
      backIconArrow={
        <SIGN_UP_ASSETS.iconBackArrow
          width={u(FIGMA_LAYOUT.backArrowWidth)}
          height={u(FIGMA_LAYOUT.backArrowHeight)}
        />
      }
    >
      <Text
        style={[
          authStyles.label,
          { fontSize: u(16), marginBottom: u(SIGN_UP_LAYOUT.labelGap) },
        ]}
      >
        First Name
      </Text>
      <AuthFieldRow
        sx={sx}
        iconElement={<FieldIcon Icon={SIGN_UP_ASSETS.iconName} u={u} width={22} height={25} />}
      >
        <TextInput
          value={firstName}
          onChangeText={setFirstName}
          placeholder="enter name"
          placeholderTextColor="#c7c7c7"
          autoCapitalize="words"
          autoCorrect={false}
          style={[
            firstName ? authStyles.inputFilled : authStyles.inputPlaceholder,
            { fontSize: u(16) },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Text
        style={[
          authStyles.label,
          {
            fontSize: u(16),
            marginTop: u(SIGN_UP_LAYOUT.fieldGap),
            marginBottom: u(SIGN_UP_LAYOUT.labelGap),
          },
        ]}
      >
        Last Name
      </Text>
      <AuthFieldRow
        sx={sx}
        iconElement={<FieldIcon Icon={SIGN_UP_ASSETS.iconName} u={u} width={22} height={25} />}
      >
        <TextInput
          value={lastName}
          onChangeText={setLastName}
          placeholder="enter last name"
          placeholderTextColor="#c7c7c7"
          autoCapitalize="words"
          autoCorrect={false}
          style={[
            lastName ? authStyles.inputFilled : authStyles.inputPlaceholder,
            { fontSize: u(16) },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <Text
        style={[
          authStyles.label,
          {
            fontSize: u(16),
            marginTop: u(SIGN_UP_LAYOUT.fieldGap),
            marginBottom: u(SIGN_UP_LAYOUT.labelGap),
          },
        ]}
      >
        Email Address
      </Text>
      <AuthFieldRow
        sx={sx}
        iconElement={<FieldIcon Icon={SIGN_UP_ASSETS.iconEmail} u={u} />}
      >
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="enter email"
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

      <Text
        style={[
          authStyles.label,
          {
            fontSize: u(16),
            marginTop: u(SIGN_UP_LAYOUT.fieldGap),
            marginBottom: u(SIGN_UP_LAYOUT.labelGap),
          },
        ]}
      >
        Password
      </Text>
      <AuthFieldRow
        sx={sx}
        iconElement={<FieldIcon Icon={SIGN_UP_ASSETS.iconLock} u={u} width={21} height={26} />}
        suffix={
          <EyeToggle
            sx={sx}
            visible={showPassword}
            onPress={() => setShowPassword((v) => !v)}
            iconElement={
              <SIGN_UP_ASSETS.iconEye width={u(24)} height={u(24)} />
            }
            iconElementOff={
              <SIGN_UP_ASSETS.iconEyeOff width={u(24)} height={u(24)} />
            }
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
            { fontSize: u(16) },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <PrimaryCta sx={sx} label="Sign up" onPress={() => { }} />

      <OrDivider sx={sx} dividerSource={SIGN_UP_ASSETS.lineOrDivider} />
      <GoogleCta
        sx={sx}
        onPress={() => { }}
        iconElement={
          <SIGN_UP_ASSETS.iconGoogle
            width={u(19)}
            height={u(19)}
            style={{ marginRight: u(10) }}
          />
        }
      />

      <AuthPromptRow
        sx={sx}
        prompt="Already have an account?"
        actionLabel="Sign In"
        onPress={() => navigation.navigate('SignIn')}
      />
    </AuthLayout>
  );
}
