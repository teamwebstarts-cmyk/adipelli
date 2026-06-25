import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Text, TextInput, View, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList } from '@adipeli/shared-types/src/navigation';
import { AuthType, UserRole } from '@adipeli/shared-types/src/user';

import Toast, { ToastType } from '../../../components/Toast';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { AUTH_CONTENT_LAYOUT, FIGMA_LAYOUT } from '../../../theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '../../../theme/fonts';
import { userService, authService, session, pushNotificationService } from '../../../services';
import { requestPostAuthPermissions } from '../../../utils/postAuthPermissions';
import { authenticateWithGoogle } from '../../../utils/googleAuth';

import AuthLayout from '../AuthLayout';
import {
  AuthFieldRow,
  AuthPromptRow,
  authStyles,
  EyeToggle,
  GoogleCta,
  OrDivider,
  OtpInputRow,
  OtpTimer,
  PrimaryCta,
  ResendCodeRow,
} from '../authFigmaUi';
import { SIGN_UP_ASSETS, SIGN_UP_LAYOUT } from '../signUpAssets';
import { VERIFY_OTP_ASSETS, VERIFY_OTP_LAYOUT } from '../verifyOtpAssets';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'sign-up'>;

const OTP_LENGTH = 6;
const RESEND_SECONDS = 58;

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

const getErrorMessage = (error: any): string => {
  if (!error) return 'Something went wrong. Please try again.';
  const responseMessage = error?.response?.data?.message;
  if (responseMessage) return responseMessage;
  if (error?.message) {
    if (error.message.includes('Network Error') || error.message.includes('network')) {
      return 'No internet connection. Please check your network and try again.';
    }
    return error.message;
  }
  return 'Something went wrong. Please try again.';
};

const SignUp = () => {
  const navigation = useNavigation<NavProp>();
  const { sx, u } = useFigmaScale();
  const mountedRef = useRef(true);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, []);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  // Per-CTA loading — each button shows its own spinner. Tapping "Sign up"
  // must not also spin "Continue with Google", and the OTP "Verify" CTA
  // must not spin while the user is still on the form step.
  const [isRegisterLoading, setIsRegisterLoading] = useState(false);
  const [isVerifyLoading, setIsVerifyLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [contactValue, setContactValue] = useState('');
  const [otp, setOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [isResending, setIsResending] = useState(false);

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'info' });

  const otpLayout = VERIFY_OTP_LAYOUT;

  useEffect(() => {
    if (step !== 'otp') return;
    setSecondsLeft(RESEND_SECONDS);
    const timer = setInterval(() => {
      setSecondsLeft((current) => (current > 0 ? current - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setToast({
      visible: true,
      message,
      type: type === 'success' ? 'success' : 'error',
    });
  };

  const hideToast = () => setToast((prev) => ({ ...prev, visible: false }));

  const finishAuthSession = useCallback(
    async (
      authToken: string,
      user: { _id?: string; onboardingCompleted?: boolean },
      force = false,
    ) => {
      await session.start(authToken, force);

      void requestPostAuthPermissions().catch(() => { });

      if (user?._id) {
        pushNotificationService.registerPushTokenWithRetry(user._id).catch((err) =>
          console.warn('[SignUp] Push token registration failed:', err),
        );
        const hasLoggedInKey = `user_${user._id}_has_logged_in`;
        await AsyncStorage.setItem(hasLoggedInKey, 'true');
      }
    },
    [],
  );

  const navigateAfterSignUp = useCallback(
    (user: { onboardingCompleted?: boolean }) => {
      navTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        if (user.onboardingCompleted) {
          navigation.reset({ index: 0, routes: [{ name: 'AppTabs' }] });
        } else {
          navigation.reset({ index: 0, routes: [{ name: 'AgeVerification' }] });
        }
      }, 1000);
    },
    [navigation],
  );

  const handleSessionConflict = useCallback(
    (
      authToken: string,
      user: { _id?: string; onboardingCompleted?: boolean },
      onDone: () => void,
    ) => {
      Alert.alert(
        'Session Conflict',
        'An active session already exists for this account. Continue here and sign out other devices?',
        [
          { text: 'Cancel', style: 'cancel', onPress: onDone },
          {
            text: 'Continue Here',
            onPress: async () => {
              try {
                await finishAuthSession(authToken, user, true);
                navigateAfterSignUp(user);
              } catch (forceErr: any) {
                showFeedback('error', getErrorMessage(forceErr));
              } finally {
                onDone();
              }
            },
          },
        ],
      );
    },
    [finishAuthSession, navigateAfterSignUp],
  );

  const handleBack = useCallback(() => {
    if (step === 'otp') {
      setStep('form');
      setOtp('');
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('sign-in');
    }
  }, [navigation, step]);

  const handleRegisterInitiate = async () => {
    try {
      if (!firstName || !lastName || !email || !password) {
        showFeedback('error', 'Please fill in all fields');
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        showFeedback('error', 'Please enter a valid email address');
        return;
      }

      if (password.length < 6) {
        showFeedback('error', 'Password must be at least 6 characters long');
        return;
      }

      setIsRegisterLoading(true);
      const normalizedEmail = email.trim().toLowerCase();
      setContactValue(normalizedEmail);

      await userService.sendVerificationCode(normalizedEmail);
      showFeedback('success', 'Verification code sent to your email');
      setStep('otp');
    } catch (err: any) {
      showFeedback('error', getErrorMessage(err));
    } finally {
      setIsRegisterLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (secondsLeft > 0 || isResending) return;
    setIsResending(true);
    try {
      await userService.sendVerificationCode(contactValue);
      showFeedback('success', 'New verification code sent to your email');
      setOtp('');
      setSecondsLeft(RESEND_SECONDS);
    } catch (err: any) {
      showFeedback('error', getErrorMessage(err));
    } finally {
      setIsResending(false);
    }
  };

  const handleVerifyAndRegister = async () => {
    if (otp.length !== OTP_LENGTH) {
      showFeedback('error', 'Please enter the complete 6-digit verification code');
      return;
    }

    setIsVerifyLoading(true);
    try {
      try {
        await userService.verifyEmail(contactValue, otp);
      } catch (verifyError: any) {
        const errorMsg = getErrorMessage(verifyError);
        if (errorMsg.toLowerCase().includes('invalid') || errorMsg.toLowerCase().includes('expired')) {
          showFeedback('error', 'Invalid or expired verification code. Please request a new code.');
        } else {
          showFeedback('error', errorMsg);
        }
        return;
      }

      const fullName = `${firstName} ${lastName}`.trim();
      const userDetail = {
        role: UserRole.CUSTOMER,
        name: fullName,
        email: contactValue,
        auth: { password },
        emailVerified: true,
      };

      const trimmedReferralCode = referralCode?.trim()?.toUpperCase() || undefined;
      const response = await userService.add(userDetail, trimmedReferralCode);

      if (response.referral?.success) {
        showFeedback('success', "Account created! You'll get $5 when you scan your first receipt!");
      } else {
        showFeedback('success', `Account created successfully! Welcome ${fullName}!`);
      }

      try {
        const authResponse = await authService.authenticate(AuthType.local, {
          username: contactValue,
          password,
        });

        if (authResponse.authToken && authResponse.user) {
          try {
            await finishAuthSession(authResponse.authToken, authResponse.user);
            navigateAfterSignUp(authResponse.user);
          } catch (loginError: any) {
            const status = loginError?.response?.status;
            if (status === 409 && loginError.response?.data?.code === 'SESSION_CONFLICT') {
              handleSessionConflict(
                authResponse.authToken,
                authResponse.user,
                () => setIsVerifyLoading(false),
              );
              return;
            }
            const loginErrorMsg = getErrorMessage(loginError);
            showFeedback('error', `Account created but login failed: ${loginErrorMsg}. Please sign in manually.`);
            navTimerRef.current = setTimeout(() => {
              if (!mountedRef.current) return;
              navigation.navigate('sign-in');
            }, 2000);
          }
          return;
        }
      } catch (loginError) {
        const loginErrorMsg = getErrorMessage(loginError);
        showFeedback('error', `Account created but login failed: ${loginErrorMsg}. Please sign in manually.`);
        navTimerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          navigation.navigate('sign-in');
        }, 2000);
      }
    } catch (err: any) {
      const errorMsg = getErrorMessage(err);

      if (
        errorMsg.toLowerCase().includes('already registered') ||
        errorMsg.toLowerCase().includes('already exists') ||
        errorMsg.toLowerCase().includes('sign in instead')
      ) {
        showFeedback('error', 'This email is already registered. Please sign in instead.');
        navTimerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          navigation.navigate('sign-in');
        }, 2000);
      } else {
        showFeedback('error', errorMsg);
      }
    } finally {
      setIsVerifyLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    let authToken: string | null = null;
    let user: any = null;

    try {
      setIsGoogleLoading(true);
      const googleUser = await authenticateWithGoogle();
      if (!googleUser.idToken) {
        throw new Error('No ID token received from Google');
      }

      const authResponse = await authService.authenticate(AuthType.google, {
        idToken: googleUser.idToken,
        clientApp: 'find',
      });

      authToken = authResponse.authToken;
      user = authResponse.user;
      if (!authToken || !user) {
        throw new Error('Authentication failed');
      }

      if (user.role !== UserRole.CUSTOMER) {
        showFeedback('error', 'Access Denied: Only customers can use this app.');
        return;
      }

      await finishAuthSession(authToken, user);
      navigateAfterSignUp(user);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 409 && err.response?.data?.code === 'SESSION_CONFLICT' && authToken && user) {
        handleSessionConflict(authToken, user, () => setIsGoogleLoading(false));
        return;
      }

      const errorCode = err?.response?.data?.code;
      const message = err?.response?.data?.message || err?.message || 'Google sign up failed';
      if (String(message).toLowerCase().includes('cancelled')) return;
      if (errorCode === 'LINK_REQUIRED') {
        showFeedback(
          'error',
          'This email already has a password account. Sign in with password first, then link Google in settings.',
        );
        return;
      }
      showFeedback('error', message);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  if (step === 'otp') {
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
          subtitle={`Please enter 6 digit code sent to ${contactValue}.`}
          titleStyle={FIGMA_TYPOGRAPHY.forgotPasswordTitle}
          titleWidth={AUTH_CONTENT_LAYOUT.titleWidth}
          subtitleMaxWidth={otpLayout.subtitleMaxWidth}
          subtitleStyle={{ ...FIGMA_TYPOGRAPHY.subtitle, opacity: 0.7 }}
          subtitleInlineLink={{ label: 'Change', onPress: () => setStep('form') }}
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
            top: otpLayout.mascot.top,
            left: otpLayout.mascot.left,
            width: otpLayout.mascot.width,
            height: otpLayout.mascot.height,
            element: <VERIFY_OTP_ASSETS.mascotVerifyOtp width="100%" height="100%" />,
          }}
        >
          <Text
            style={[
              authStyles.label,
              {
                fontSize: u(16),
                lineHeight: u(22),
                marginBottom: u(otpLayout.labelToBoxesGap),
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
            boxSize={otpLayout.otp.boxSize}
            boxGap={otpLayout.otp.boxGap}
            boxRadius={otpLayout.otp.boxRadius}
            digitFontSize={otpLayout.otp.digitFontSize}
            digitLineHeight={otpLayout.otp.digitLineHeight}
            marginBottom={otpLayout.boxesToButtonGap}
          />

          <PrimaryCta
            sx={sx}
            label="Verify OTP"
            onPress={handleVerifyAndRegister}
            loading={isVerifyLoading}
            showGlow={false}
            marginTop={0}
          />

          <OtpTimer sx={sx} seconds={secondsLeft} marginTop={otpLayout.buttonToTimerGap} />

          <ResendCodeRow
            sx={sx}
            onPress={handleResendCode}
            disabled={secondsLeft > 0 || isResending}
            marginTop={otpLayout.timerToResendGap}
          />
        </AuthLayout>
      </View>
    );
  }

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
        title="Sign Up"
        subtitle="Secure sign-up for a personalized experience."
        titleStyle={FIGMA_TYPOGRAPHY.forgotPasswordTitle}
        titleWidth={AUTH_CONTENT_LAYOUT.titleWidth}
        subtitleStyle={{ ...FIGMA_TYPOGRAPHY.subtitle, opacity: 0.7 }}
        subtitleMaxWidth={SIGN_UP_LAYOUT.subtitleMaxWidth}
        headerBg={SIGN_UP_ASSETS.headerBg}
        showMascot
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
              lineHeight: u(22),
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
              lineHeight: u(22),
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
              lineHeight: u(22),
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

        <Text
          style={[
            authStyles.label,
            {
              fontSize: u(16),
              lineHeight: u(22),
              marginTop: u(SIGN_UP_LAYOUT.fieldGap),
              marginBottom: u(SIGN_UP_LAYOUT.labelGap),
              paddingRight: u(12),
            },
          ]}
        >
          Referral Code (Optional)
        </Text>
        <AuthFieldRow sx={sx} iconElement={<FieldIcon Icon={SIGN_UP_ASSETS.iconName} u={u} width={22} height={25} />}>
          <TextInput
            value={referralCode}
            onChangeText={(text) => setReferralCode(text.toUpperCase())}
            placeholder="enter code"
            placeholderTextColor="#c7c7c7"
            autoCapitalize="characters"
            autoCorrect={false}
            style={[
              referralCode ? authStyles.inputFilled : authStyles.inputPlaceholder,
              { fontSize: u(16) },
            ]}
            {...(Platform.OS === 'android' ? { includeFontPadding: false } : {})}
          />
        </AuthFieldRow>

        <PrimaryCta sx={sx} label="Sign up" onPress={handleRegisterInitiate} loading={isRegisterLoading} />

        <OrDivider sx={sx} dividerSource={SIGN_UP_ASSETS.lineOrDivider} />
        <GoogleCta
          sx={sx}
          onPress={handleGoogleSignUp}
          loading={isGoogleLoading}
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
          onPress={() => navigation.navigate('sign-in')}
        />
      </AuthLayout>
    </View>
  );
};

export default SignUp;
