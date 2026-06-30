import { useCallback, useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@adipeli/shared-types/src/navigation';

import Toast, { ToastType } from '../../../components/Toast';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { FIGMA_LAYOUT, FIGMA_COLORS } from '../../../theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '../../../theme/fonts';
import { passwordResetService } from '../../../services';

import AuthLayout from '../AuthLayout';
import {
  AuthFieldRow,
  authStyles,
  EyeToggle,
  PrimaryCta,
} from '../authFigmaUi';
import { SIGN_UP_ASSETS, SIGN_UP_LAYOUT } from '../signUpAssets';
import { getAuthErrorMessage } from '../authErrors';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'create-new-password'>;
type CreateNewPasswordRouteProp = RouteProp<RootStackParamList, 'create-new-password'>;

export default function CreateNewPassword() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<CreateNewPasswordRouteProp>();
  const { sx, u } = useFigmaScale();

  const email = route.params?.email?.trim().toLowerCase() ?? '';
  const otp = route.params?.otp ?? '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'info' });

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setToast({ visible: true, message, type: type === 'success' ? 'success' : 'error' });
  };

  const hideToast = () => setToast((prev) => ({ ...prev, visible: false }));

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('forget-password');
    }
  }, [navigation]);

  const handleResetPassword = async () => {
    if (!password || password.length < 6) {
      showFeedback('error', 'Password must be at least 6 characters long');
      return;
    }
    if (!/[A-Z]/.test(password)) {
      showFeedback('error', 'Password must contain at least one uppercase letter');
      return;
    }
    if (password !== confirmPassword) {
      showFeedback('error', 'Passwords do not match');
      return;
    }
    if (!email || !otp || otp.length !== 6) {
      showFeedback('error', 'Invalid reset session. Start over from forgot password.');
      return;
    }

    setIsLoading(true);
    try {
      await passwordResetService.resetPassword({
        email,
        username: email,
        otp,
        newPassword: password,
      });
      navigation.navigate('password-changed-success');
    } catch (err: any) {
      showFeedback('error', getAuthErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
        duration={toast.type === 'error' ? 4000 : 3000}
      />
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
        <Text
          style={[
            authStyles.label,
            {
              fontSize: u(16),
              lineHeight: u(22),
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
              iconElement={<SIGN_UP_ASSETS.iconEye width={u(24)} height={u(24)} />}
              iconElementOff={<SIGN_UP_ASSETS.iconEyeOff width={u(24)} height={u(24)} />}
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
        {password.length > 0 && (
          <View style={{ marginTop: u(4), paddingHorizontal: u(4), gap: u(2) }}>
            {password.length < 6 && (
              <Text style={{ fontSize: u(12), color: FIGMA_COLORS.primary }}>
                • Min 6 characters
              </Text>
            )}
            {!/[A-Z]/.test(password) && (
              <Text style={{ fontSize: u(12), color: FIGMA_COLORS.primary }}>
                • At least 1 uppercase letter
              </Text>
            )}
          </View>
        )}

        <Text
          style={[
            authStyles.label,
            {
              fontSize: u(16),
              lineHeight: u(22),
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
              iconElement={<SIGN_UP_ASSETS.iconEye width={u(24)} height={u(24)} />}
              iconElementOff={<SIGN_UP_ASSETS.iconEyeOff width={u(24)} height={u(24)} />}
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
          loading={isLoading}
        />
      </AuthLayout>
    </View>
  );
}
