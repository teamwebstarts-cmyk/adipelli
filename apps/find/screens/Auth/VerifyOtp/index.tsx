import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@adipeli/shared-types/src/navigation';

import Toast, { ToastType } from '../../../components/Toast';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { AUTH_CONTENT_LAYOUT, FIGMA_LAYOUT } from '../../../theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '../../../theme/fonts';
import { passwordResetService } from '../../../services';

import AuthLayout from '../AuthLayout';
import {
  authStyles,
  OtpInputRow,
  OtpTimer,
  PrimaryCta,
  ResendCodeRow,
} from '../authFigmaUi';
import { VERIFY_OTP_ASSETS, VERIFY_OTP_LAYOUT } from '../verifyOtpAssets';
import { getAuthErrorMessage } from '../authErrors';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'verify-otp'>;
type VerifyOtpRouteProp = RouteProp<RootStackParamList, 'verify-otp'>;

const OTP_LENGTH = 6;
const RESEND_SECONDS = 58;

export default function VerifyOtp() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<VerifyOtpRouteProp>();
  const { sx, u } = useFigmaScale();

  const email = route.params?.email?.trim().toLowerCase() ?? '';
  const [otp, setOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [isResending, setIsResending] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'info' });

  const L = VERIFY_OTP_LAYOUT;

  useEffect(() => {
    setSecondsLeft(RESEND_SECONDS);
    setOtp('');
  }, [email]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((current) => (current > 0 ? current - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [email]);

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

  const handleChangeEmail = useCallback(() => {
    navigation.navigate('forget-password');
  }, [navigation]);

  const handleVerify = useCallback(() => {
    if (otp.length !== OTP_LENGTH) {
      showFeedback('error', 'Please enter the complete 6-digit code');
      return;
    }
    if (!email) {
      showFeedback('error', 'Email is required');
      return;
    }
    navigation.navigate('create-new-password', { email, otp });
  }, [email, navigation, otp]);

  const handleResend = useCallback(async () => {
    if (secondsLeft > 0 || !email || isResending) return;
    setIsResending(true);
    try {
      await passwordResetService.sendOTP({ email, username: email });
      showFeedback('success', 'Verification code sent to your email');
      setOtp('');
      setSecondsLeft(RESEND_SECONDS);
    } catch (err: any) {
      showFeedback('error', getAuthErrorMessage(err));
    } finally {
      setIsResending(false);
    }
  }, [email, isResending, secondsLeft]);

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
        title="Verify OTP"
        subtitle="Please enter 6 digit code sent to your email."
        titleStyle={FIGMA_TYPOGRAPHY.forgotPasswordTitle}
        titleWidth={AUTH_CONTENT_LAYOUT.titleWidth}
        subtitleMaxWidth={L.subtitleMaxWidth}
        subtitleStyle={{ ...FIGMA_TYPOGRAPHY.subtitle, opacity: 0.7 }}
        subtitleInlineLink={{ label: 'Change', onPress: handleChangeEmail }}
        headerBg={VERIFY_OTP_ASSETS.headerBg}
        showCardDecorations
        showBackButton
        onBack={handleBack}
        backIconBg={
          <VERIFY_OTP_ASSETS.iconBackBg
            width={u(FIGMA_LAYOUT.backButtonSize)}
            height={u(FIGMA_LAYOUT.backButtonSize)}
            style={{ position: 'absolute' }}
          />
        }
        backIconArrow={
          <VERIFY_OTP_ASSETS.iconBackArrow
            width={u(FIGMA_LAYOUT.backArrowWidth)}
            height={u(FIGMA_LAYOUT.backArrowHeight)}
          />
        }
        mascot={{
          top: L.mascot.top,
          left: L.mascot.left,
          width: L.mascot.width,
          height: L.mascot.height,
          element: <VERIFY_OTP_ASSETS.mascotVerifyOtp width="100%" height="100%" />,
        }}
      >
        <Text
          style={[
            authStyles.label,
            {
              fontSize: u(16),
              lineHeight: u(22),
              marginBottom: u(L.labelToBoxesGap),
            },
          ]}
        >
          OTP
        </Text>

        <OtpInputRow
          sx={sx}
          value={otp}
          onChange={setOtp}
          length={OTP_LENGTH}
          boxSize={L.otp.boxSize}
          boxGap={L.otp.boxGap}
          boxRadius={L.otp.boxRadius}
          digitFontSize={L.otp.digitFontSize}
          digitLineHeight={L.otp.digitLineHeight}
          marginBottom={L.boxesToButtonGap}
        />

        <PrimaryCta
          sx={sx}
          label="Verify OTP"
          onPress={handleVerify}
          showGlow={false}
          marginTop={0}
        />

        <OtpTimer sx={sx} seconds={secondsLeft} marginTop={L.buttonToTimerGap} />

        <ResendCodeRow
          sx={sx}
          onPress={handleResend}
          disabled={secondsLeft > 0 || isResending}
          marginTop={L.timerToResendGap}
        />
      </AuthLayout>
    </View>
  );
}
