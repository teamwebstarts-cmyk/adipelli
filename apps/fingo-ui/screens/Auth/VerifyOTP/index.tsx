import { useCallback, useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { AuthStackParamList } from '@/navigation/types';
import { AUTH_CONTENT_LAYOUT, FIGMA_LAYOUT } from '@/theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '@/theme/fonts';
import { useFigmaScale } from '@/hooks/useFigmaScale';

import AuthLayout from '../AuthLayout';
import {
  authStyles,
  OtpInputRow,
  OtpTimer,
  PrimaryCta,
  ResendCodeRow,
} from '../authFigmaUi';
import { VERIFY_OTP_ASSETS, VERIFY_OTP_LAYOUT } from '../verifyOtpAssets';

type NavProp = NativeStackNavigationProp<AuthStackParamList>;

const OTP_LENGTH = 6;
const RESEND_SECONDS = 58;

export default function VerifyOTPScreen() {
  const navigation = useNavigation<NavProp>();
  const { sx, u } = useFigmaScale();
  const [otp, setOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  const L = VERIFY_OTP_LAYOUT;

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((current) => (current > 0 ? current - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('ForgotPassword');
    }
  }, [navigation]);

  const handleChangeEmail = useCallback(() => {
    navigation.navigate('ForgotPassword');
  }, [navigation]);

  const handleVerify = useCallback(() => {
    navigation.navigate('CreatePassword');
  }, [navigation]);

  const handleResend = useCallback(() => {
    if (secondsLeft > 0) {
      return;
    }
    setOtp('');
    setSecondsLeft(RESEND_SECONDS);
  }, [secondsLeft]);

  return (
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
        element: (
          <VERIFY_OTP_ASSETS.mascotVerifyOtp
            width="100%"
            height="100%"
          />
        ),
      }}
    >
      <Text
        style={[
          authStyles.label,
          {
            fontSize: u(16),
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
        disabled={secondsLeft > 0}
        marginTop={L.timerToResendGap}
      />
    </AuthLayout>
  );
}
