import { useCallback, useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '@adipeli/shared-types/src/navigation';
import { AuthType, UserRole } from '@adipeli/shared-types/src/user';

import CustomAlert from '../../../components/CustomAlert';
import Toast, { ToastType } from '../../../components/Toast';
import { useFigmaScale } from '../../../hooks/useFigmaScale';
import { FIGMA_LAYOUT } from '../../../theme/figmaTheme';
import { FIGMA_TYPOGRAPHY } from '../../../theme/fonts';
import { authService, session } from '../../../services';
import { MOCK_ENABLED, MOCK_LOGIN_HINT } from '../../../mock/config';
import { authenticateWithGoogle } from '../../../utils/googleAuth';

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
import { SessionConflictSheet } from '../SessionConflictSheet';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'sign-in'>;

const isSessionConflict = (err: unknown) => {
  const e = err as { response?: { status?: number; data?: { code?: string } } };
  return e?.response?.status === 409 && e?.response?.data?.code === 'SESSION_CONFLICT';
};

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

const SignIn = () => {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { sx, u, screenWidth } = useFigmaScale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  // Per-CTA loading — each button shows its own spinner. Tapping "Sign in"
  // must not also spin "Continue with Google", and vice versa.
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: '', type: 'info' });

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info' | 'confirm';
    onConfirm?: () => void;
  }>({ visible: false, title: '', message: '', type: 'info' });

  const [sessionConflict, setSessionConflict] = useState<{
    visible: boolean;
    authToken: string | null;
    user: { _id?: string; name?: string; email?: string; onboardingCompleted?: boolean } | null;
    loading: boolean;
  }>({ visible: false, authToken: null, user: null, loading: false });

  const hideToast = () => setToast((prev) => ({ ...prev, visible: false }));

  const showFeedback = (message: string) => {
    setToast({ visible: true, message, type: 'error' });
  };

  const showAlert = (
    title: string,
    message: string,
    type: 'success' | 'error' | 'warning' | 'info' | 'confirm' = 'info',
    onConfirm?: () => void,
  ) => {
    setAlertConfig({ visible: true, title, message, type, onConfirm });
  };

  const hideAlert = () => setAlertConfig((prev) => ({ ...prev, visible: false }));

  const navigateAfterLogin = useCallback(
    (user: { onboardingCompleted?: boolean }) => {
      if (user.onboardingCompleted) {
        // Returning user: skip the onboarding permissions intro (the
        // custom "Let Fyngo access your device" screen has been
        // removed). We go straight to AppTabs. Location, camera, and
        // photo-library permissions are requested on demand by the
        // individual screens that need them, using the default OS
        // dialog — never pre-emptively, never on a schedule.
        navigation.reset({
          index: 0,
          routes: [{ name: 'AppTabs' }],
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: 'AgeVerification' }],
        });
      }
    },
    [navigation],
  );

  const completeLogin = useCallback(
    async (
      authToken: string,
      user: { _id?: string; name?: string; email?: string; onboardingCompleted?: boolean },
    ) => {
      // ponytail: valid credentials on this device replace any stale server session
      await session.start(authToken, true);

      if (user?._id) {
        const hasLoggedInKey = `user_${user._id}_has_logged_in`;
        if (!(await AsyncStorage.getItem(hasLoggedInKey))) {
          await AsyncStorage.setItem(hasLoggedInKey, 'true');
        }
      }

      navigateAfterLogin(user);
    },
    [navigateAfterLogin],
  );

  const dismissSessionConflict = () => {
    setSessionConflict({ visible: false, authToken: null, user: null, loading: false });
    setIsEmailLoading(false);
    setIsGoogleLoading(false);
  };

  const retrySessionConflict = async () => {
    const { authToken, user } = sessionConflict;
    if (!authToken || !user) return;
    try {
      setSessionConflict((prev) => ({ ...prev, loading: true }));
      await completeLogin(authToken, user);
      dismissSessionConflict();
    } catch (forceErr: any) {
      showFeedback(forceErr?.message || 'Unable to sign in. Please try again.');
      setSessionConflict((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleSubmit = async () => {
    let authToken: string | null = null;
    let user: any = null;

    try {
      if (!email || !password) {
        showFeedback('Please fill all fields');
        return;
      }

      setIsEmailLoading(true);

      const inputParams = {
        username: email.trim().toLowerCase(),
        password,
      };

      const authResponse = await authService.authenticate(AuthType.local, inputParams);
      authToken = authResponse.authToken;
      user = authResponse.user;

      if (user.role !== UserRole.CUSTOMER) {
        showFeedback('Access Denied: Only customers can log in to this application.');
        return;
      }

      if (!authToken) {
        throw new Error('Failed to get authToken');
      }

      await completeLogin(authToken, user);
    } catch (err: any) {
      const status = err?.response?.status;

      if (isSessionConflict(err) && authToken && user) {
        setSessionConflict({ visible: true, authToken, user, loading: false });
        return;
      }

      const errorMessage = err?.response?.data?.message ?? '';
      const isAuthError =
        status === 401 ||
        status === 403 ||
        /invalid|incorrect|wrong|password|email|credentials|authentication|username/i.test(errorMessage);

      const userMessage = isAuthError
        ? 'Invalid email or password. Please check and try again.'
        : errorMessage && !/request failed|status code|network error/i.test(errorMessage)
          ? errorMessage
          : 'Unable to sign in. Please check your connection and try again.';

      showFeedback(userMessage);
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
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
        showFeedback('Access Denied: Only customers can log in to this application.');
        return;
      }

      await completeLogin(authToken, user);
    } catch (err: any) {
      const status = err?.response?.status;

      if (isSessionConflict(err) && authToken && user) {
        setSessionConflict({ visible: true, authToken, user, loading: false });
        return;
      }

      const errorCode = err?.response?.data?.code;
      const errorMessage = err?.response?.data?.message || err?.message || 'Google sign in failed';

      if (String(errorMessage).toLowerCase().includes('cancelled')) {
        return;
      }

      if (errorCode === 'LINK_REQUIRED') {
        showAlert(
          'Link Google Account',
          'This email already has a password account. Sign in with password first, then link Google from settings.',
          'info',
        );
        return;
      }

      showFeedback(errorMessage);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleBack = useCallback(() => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Onboarding', params: { initialSlide: 3 } }],
    });
  }, [navigation]);

  return (
    <View style={{ flex: 1 }}>
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
        duration={4000}
      />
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
        {/*
          Demo-build hint. Only in mock mode, so the production sign-in screen
          is completely unchanged. Tapping it fills the form so testing is one
          tap instead of typing.
        */}
        {MOCK_ENABLED ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fill demo credentials"
            onPress={() => {
              setEmail(MOCK_LOGIN_HINT.identifier);
              setPassword(MOCK_LOGIN_HINT.password);
            }}
            style={{
              alignSelf: 'flex-start',
              backgroundColor: '#FFF1E8',
              borderWidth: 1,
              borderColor: '#FFD9C2',
              borderRadius: u(10),
              paddingHorizontal: u(12),
              paddingVertical: u(8),
              marginBottom: u(16),
            }}
          >
            <Text
              style={{
                fontFamily: FIGMA_TYPOGRAPHY.subtitle.fontFamily,
                fontSize: u(12),
                lineHeight: u(17),
                color: '#B5450B',
              }}
            >
              Demo: {MOCK_LOGIN_HINT.identifier} / {MOCK_LOGIN_HINT.password}
              {'\n'}
              Tap to fill — any email, phone or ID + any password also works.
            </Text>
          </Pressable>
        ) : null}

        <Text
          style={[
            authStyles.label,
            {
              fontSize: u(16),
              lineHeight: u(22),
              marginBottom: u(L.labelToFieldGap),
            },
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
              lineHeight: u(22),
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
              iconElement={<SIGN_IN_ASSETS.iconEye width={u(24)} height={u(24)} />}
              iconElementOff={<SIGN_IN_ASSETS.iconEyeOff width={u(24)} height={u(24)} />}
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
          onPress={() => navigation.navigate('forget-password')}
        />

        <PrimaryCta
          sx={sx}
          label="Sign in"
          onPress={handleSubmit}
          loading={isEmailLoading}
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
          onPress={handleGoogleSignIn}
          loading={isGoogleLoading}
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
          onPress={() => navigation.navigate('sign-up')}
        />
      </AuthLayout>

      <CustomAlert
        visible={alertConfig.visible && alertConfig.type !== 'success'}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={hideAlert}
        onConfirm={alertConfig.onConfirm}
      />

      <SessionConflictSheet
        u={u}
        sx={sx}
        screenWidth={screenWidth}
        bottomInset={insets.bottom}
        visible={sessionConflict.visible}
        onCancel={dismissSessionConflict}
        onConfirm={retrySessionConflict}
        confirming={sessionConflict.loading}
      />
    </View>
  );
};

export default SignIn;
