import { useCallback, useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@adipeli/shared-types/src/navigation';

import Toast, { ToastType } from '../../../components/Toast';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { AUTH_CONTENT_LAYOUT, FIGMA_LAYOUT } from '../../../theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '../../../theme/fonts';
import { passwordResetService } from '../../../services';

import AuthLayout from '../AuthLayout';
import {
  AuthFieldRow,
  AuthPromptRow,
  authStyles,
  PrimaryCta,
} from '../authFigmaUi';
import { FORGOT_PASSWORD_ASSETS, FORGOT_PASSWORD_LAYOUT } from '../forgotPasswordAssets';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'forget-password'>;

const getErrorMessage = (error: any): string => {
  if (!error) return 'Something went wrong. Please try again.';
  const responseMessage = error?.response?.data?.message;
  if (responseMessage) return responseMessage;
  if (error?.message) return error.message;
  return 'Something went wrong. Please try again.';
};

const ForgotScreen = () => {
  const navigation = useNavigation<NavProp>();
  const { sx, u } = useFigmaScale();
  const [email, setEmail] = useState('');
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
      navigation.navigate('sign-in');
    }
  }, [navigation]);

  const handleSendCode = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      showFeedback('error', 'Please enter your email address');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      showFeedback('error', 'Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    try {
      await passwordResetService.sendOTP({
        email: normalizedEmail,
        username: normalizedEmail,
      });
      showFeedback('success', 'Verification code sent to your email');
      setTimeout(() => {
        navigation.navigate('verify-otp', { email: normalizedEmail });
      }, 500);
    } catch (e: any) {
      showFeedback('error', getErrorMessage(e));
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
            {
              fontSize: u(16),
              lineHeight: u(22),
              marginBottom: u(FORGOT_PASSWORD_LAYOUT.labelGap),
            },
          ]}
        >
          Email Address
        </Text>
        <AuthFieldRow
          sx={sx}
          iconElement={<FORGOT_PASSWORD_ASSETS.iconEmail width={u(22)} height={u(23)} />}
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
          onPress={handleSendCode}
          loading={isLoading}
        />

        <AuthPromptRow
          sx={sx}
          prompt="Remember Password?"
          actionLabel="Sign In"
          onPress={() => navigation.navigate('sign-in')}
        />
      </AuthLayout>
    </View>
  );
};

export default ForgotScreen;
