import { useCallback, useState } from 'react';
import { Platform, Text, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { AuthStackParamList } from '@/navigation/types';
import { FIGMA_LAYOUT } from '@/theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import AuthLayout from '../AuthLayout';
import {
  AuthFieldRow,
  authStyles,
  EyeToggle,
  PrimaryCta,
} from '../authFigmaUi';
import { SIGN_UP_ASSETS, SIGN_UP_LAYOUT } from '../signUpAssets';

type NavProp = NativeStackNavigationProp<AuthStackParamList>;

export default function CreatePasswordScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u } = useFigmaScale();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('ForgotPassword');
    }
  }, [navigation]);

  const handleResetPassword = useCallback(() => {
    // Navigate to Reset Success screen
    navigation.navigate('PasswordResetSuccess');
  }, [navigation]);

  return (
    <AuthLayout
      title="Create New Password"
      subtitle={'Enter a new password to secure\nyour account.'}
      titleStyle={FIGMA_TYPOGRAPHY.forgotPasswordTitle}
      showMascot={false}
      subtitleMaxWidth={320}
      subtitleStyle={{ ...FIGMA_TYPOGRAPHY.subtitle, opacity: 0.7 }}
      headerBg={SIGN_UP_ASSETS.headerBg}
      showCardDecorations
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
      {/* First Password Field */}
      <Text
        style={[
          authStyles.label,
          {
            fontSize: u(16),
            marginBottom: u(SIGN_UP_LAYOUT.labelGap),
          },
        ]}
      >
        Password
      </Text>
      <AuthFieldRow
        sx={sx}
        iconElement={<SIGN_UP_ASSETS.iconLock width={u(21)} height={u(26)} />}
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

      {/* Confirm Password Field */}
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
        Confirm Password
      </Text>
      <AuthFieldRow
        sx={sx}
        iconElement={<SIGN_UP_ASSETS.iconLock width={u(21)} height={u(26)} />}
        suffix={
          <EyeToggle
            sx={sx}
            visible={showConfirmPassword}
            onPress={() => setShowConfirmPassword((v) => !v)}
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
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="enter password"
          placeholderTextColor="#c7c7c7"
          secureTextEntry={!showConfirmPassword}
          style={[
            confirmPassword ? authStyles.inputFilled : authStyles.inputPlaceholder,
            { fontSize: u(16) },
          ]}
          {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
        />
      </AuthFieldRow>

      <PrimaryCta
        sx={sx}
        label="RESET PASSWORD"
        marginTop={32}
        showGlow={false}
        onPress={handleResetPassword}
      />
    </AuthLayout>
  );
}
