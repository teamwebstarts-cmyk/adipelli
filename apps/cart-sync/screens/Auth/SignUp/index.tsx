import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { userService, authService, session, pushNotificationService } from "../../../services";
import { styles } from "../styles";
import AuthLayout, { u } from "../AuthLayout";
import {
  AUTH_FIGMA,
  AuthFieldRow,
  EyeToggle,
  FIGMA_W,
  fieldShadow,
  figmaAuthStyles,
  formatOtpTimer,
  GoogleCta,
  OrDivider,
  PrimaryCta,
} from "../authFigmaUi";
import { AUTH_ASSETS } from "../authAssets";
import { UserRole, AuthType } from "@adipeli/shared-types/src/user";
import { useFeedback } from "../../../components/FeedbackSystem";
import { authenticateWithGoogle } from "../../../utils/googleAuth";
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast, { ToastType } from "../../../components/Toast";
import { useSession } from "../../../contexts/SessionContext";
import { ensureLocationEnabledAndPermissions } from "../../../utils/ensureLocationPermission";
import { getPushNotificationsEnabled } from "../../../services/pushNotification";
import { buildFullName, normalizeNamePart } from "../../../utils/personName";
import { getPasswordErrorMessage } from "../../../utils/passwordValidation";
import PasswordRequirements from "../../../components/PasswordRequirements";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const OTP_LENGTH = 6;

const SignUp = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { setLoggedInFromLogin } = useSession();
  const [fNameFocused, setFNameFocused] = useState(false);
  const [lNameFocused, setLNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // OTP State
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [resendTimer, setResendTimer] = useState(0);
  const [isResending, setIsResending] = useState(false);
  
  // Toast State
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({
    visible: false,
    message: '',
    type: 'info',
  });
  const otpRefs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null)
  ];

  const navigation = useNavigation<NavProp>();
  const feedback = useFeedback();
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_W;

  useEffect(() => {
    if (step === 'otp') {
      setResendTimer(58);
    }
  }, [step]);

  // Resend timer effect
  useEffect(() => {
    if (step === 'otp' && resendTimer > 0) {
      const timer = setTimeout(() => {
        setResendTimer(resendTimer - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer, step]);

  // Helper function to extract user-friendly error messages
  const getErrorMessage = (error: any): string => {
    if (!error) return "Something went wrong. Please try again.";

    // Check for response data message first
    const responseMessage = error?.response?.data?.message;
    if (responseMessage) {
      return responseMessage;
    }

    // Check for direct message
    if (error?.message) {
      // Handle specific error types
      if (error.message.includes('404') || error.message.includes('Not Found')) {
        return "Unable to verify email. Please check your internet connection and try again.";
      }
      if (error.message.includes('Network Error') || error.message.includes('network')) {
        return "No internet connection. Please check your network and try again.";
      }
      if (error.message.includes('timeout')) {
        return "Request timed out. Please try again.";
      }
      return error.message;
    }

    // Handle status codes
    const status = error?.response?.status;
    if (status === 404) {
      return "Service temporarily unavailable. Please try again in a moment.";
    }
    if (status === 400) {
      return "Invalid request. Please check your information and try again.";
    }
    if (status === 401) {
      return "Session expired. Please try again.";
    }
    if (status === 403) {
      return "Access denied. Please contact support if this continues.";
    }
    if (status === 500) {
      return "Server error. Please try again in a moment.";
    }
    if (status >= 500) {
      return "Server is temporarily unavailable. Please try again later.";
    }

    return "Something went wrong. Please try again.";
  };

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setToast({
      visible: true,
      message,
      type: type === 'success' ? 'success' : 'error',
    });
  };
  
  const hideToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
  };

  const handleOtpChange = (value: string, index: number) => {
    const digitsOnly = value.replace(/\D/g, "");

    // Paste, SMS autofill, or multiple digits in one field — distribute across boxes
    if (digitsOnly.length > 1) {
      const next = Array.from({ length: OTP_LENGTH }, (_, i) => digitsOnly[i] ?? "");
      setOtp(next);
      const lastIdx = Math.min(Math.max(digitsOnly.length - 1, 0), OTP_LENGTH - 1);
      requestAnimationFrame(() => {
        otpRefs[lastIdx].current?.focus();
      });
      return;
    }

    if (value.length > 0 && digitsOnly.length === 0) {
      return;
    }

    setOtp((prev) => {
      const newOtp = [...prev];
      newOtp[index] = digitsOnly.slice(-1);
      return newOtp;
    });

    if (digitsOnly && index < OTP_LENGTH - 1) {
      requestAnimationFrame(() => {
        otpRefs[index + 1].current?.focus();
      });
    }
  };

  const handleResendCode = async () => {
    if (resendTimer > 0 || isResending) return;
    
    setIsResending(true);
    try {
      await userService.sendVerificationCode(email);
      setResendTimer(58);
      showFeedback('success', `New verification code sent to ${email}`);
    } catch (err: any) {
      const errorMsg = getErrorMessage(err);
      showFeedback('error', errorMsg);
    } finally {
      setIsResending(false);
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  const smsOtpProps =
    Platform.OS === "ios"
      ? { textContentType: "oneTimeCode" as const }
      : { autoComplete: "sms-otp" as const };

  const handleRegisterInitiate = async () => {
    try {
      const trimmedFirst = normalizeNamePart(firstName);
      const trimmedLast = normalizeNamePart(lastName);
      if (!trimmedFirst || !trimmedLast || !email || !password) {
        showFeedback('error', "Please fill in all fields");
        return;
      }

      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        showFeedback('error', "Please enter a valid email address");
        return;
      }

      const passwordValidationError = getPasswordErrorMessage(password);
      if (passwordValidationError) {
        setPasswordError(passwordValidationError);
        showFeedback('error', passwordValidationError);
        return;
      }
      setPasswordError("");

      setIsLoading(true);
      await userService.sendVerificationCode(email);
      setStep('otp');
      showFeedback('success', `Verification code sent to ${email}`);
    } catch (err: any) {
      const errorMsg = getErrorMessage(err);
      showFeedback('error', errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyAndRegister = async () => {
    const otpCode = otp.join("");
    if (otpCode.length !== 6) {
      showFeedback('error', "Please enter the complete 6-digit verification code");
      return;
    }

    setIsLoading(true);
    try {
      // Verify email with OTP
      try {
        await userService.verifyEmail(email, otpCode);
      } catch (verifyError: any) {
        const errorMsg = getErrorMessage(verifyError);
        console.error("Email verification error:", verifyError);
        
        // Check if it's an invalid/expired OTP
        if (errorMsg.toLowerCase().includes('invalid') || errorMsg.toLowerCase().includes('expired')) {
          showFeedback('error', "Invalid or expired verification code. Please request a new code.");
        } else {
          showFeedback('error', errorMsg);
        }
        setIsLoading(false);
        return;
      }

      const fullName = buildFullName(firstName, lastName);
      const userDetail = {
        role: UserRole.OWNER,
        name: fullName,
        email,
        auth: { password },
        emailVerified: true
      };

      const response = await userService.add(userDetail);
      console.log("response", response);

      showFeedback('success', `Account created successfully! Welcome ${fullName}!`);

      // Auto-login after registration
      try {
        const authResponse = await authService.authenticate(AuthType.local, {
          username: email,
          password: password
        });

        if (authResponse.authToken) {
          await session.start(authResponse.authToken);
          // Immediately mark session as logged-in so AuthContext can load user/store
          setLoggedInFromLogin();
          void ensureLocationEnabledAndPermissions({ showAlerts: true }).catch(() => {});
          if (authResponse.user?._id) {
            const notificationsEnabled = await getPushNotificationsEnabled();
            if (notificationsEnabled) {
              pushNotificationService.registerPushToken(authResponse.user._id).catch((err) =>
                console.warn("[SignUp] Push token registration failed:", err)
              );
            }
          }

          // Mark as logged in for the first time
          const hasLoggedInKey = `user_${authResponse.user._id}_has_logged_in`;
          await AsyncStorage.setItem(hasLoggedInKey, 'true');

          // Redirect directly to AppTabs for new users
          setTimeout(() => {
            navigation.reset({
              index: 0,
              routes: [{ name: "AppTabs" }],
            });
          }, 1000);
          return;
        }
      } catch (loginError) {
        console.error("Auto-login failed", loginError);
        const loginErrorMsg = getErrorMessage(loginError);
        showFeedback('error', `Account created but login failed: ${loginErrorMsg}. Please sign in manually.`);
        // Fallback to sign-in if auto-login fails
        setTimeout(() => {
          navigation.navigate("sign-in" as any);
        }, 2000);
      }

    } catch (err: any) {
      const errorMsg = getErrorMessage(err);
      console.error("Registration Error", err);

      // Handle specific error cases
      if (errorMsg.toLowerCase().includes("already registered") || 
          errorMsg.toLowerCase().includes("already exists") ||
          errorMsg.toLowerCase().includes("sign in instead")) {
        showFeedback('error', "This email is already registered. Please sign in instead.");
        setTimeout(() => {
          navigation.navigate("sign-in" as any);
        }, 2000);
      } else {
        showFeedback('error', errorMsg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      setIsLoading(true);

      // Authenticate with Google
      const googleUser = await authenticateWithGoogle();
      console.log("Google user info:", googleUser);

      // Try to create user with Google authType
      const userDetail = {
        role: UserRole.OWNER,
        name: normalizeNamePart(googleUser.name || "") || undefined,
        email: googleUser.email,
        auth: {
          googleId: googleUser.id, // Using Google ID as googleId
        },
      };

      // Clear any existing session before creating new user to avoid conflicts
      try {
        await session.end();
      } catch (sessionError: any) {
        // Ignore session errors - might not have an active session
        console.log("[GoogleSignUp] No existing session to clear or error clearing:", sessionError?.message);
      }

      try {
        const response = await userService.add(userDetail);
        console.log("Google signup response:", response);

        // If user creation is successful, we get authToken and user
        // The response structure from backend is { authToken, user }
        const authToken = (response as any).authToken || response.user?._id;
        const user = response.user || (response as any).user;
        
        if (authToken && user) {
          // Use force=true for new user signups to avoid any session conflicts
          await session.start(authToken, true);
          // Immediately mark session as logged-in so AuthContext can load user/store
          setLoggedInFromLogin();
          void ensureLocationEnabledAndPermissions({ showAlerts: true }).catch(() => {});
          
          const hasLoggedInKey = `user_${user._id}_has_logged_in`;
          const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));

          if (isFirstLogin) {
            await AsyncStorage.setItem(hasLoggedInKey, 'true');
          }

          showFeedback('success', `Welcome! Account created and signed in as ${user.name || googleUser.email}`);

          setTimeout(() => {
            try {
              navigation.reset({
                index: 0,
                routes: [{ name: "AppTabs" }],
              });
            } catch (navError: any) {
              // Silently handle navigation errors - don't show on UI
              console.log('[SignUp] Navigation error handled silently:', navError);
              // Try alternative navigation
              try {
                navigation.navigate("AppTabs" as any);
              } catch (altNavError: any) {
                console.log('[SignUp] Alternative navigation also failed:', altNavError);
              }
            }
          }, 200);
        } else {
          // If no authToken in response, navigate to sign in
          showFeedback('success', `Account Created! Welcome ${googleUser.name}! Please sign in to continue.`);
          setTimeout(() => {
            try {
              navigation.navigate("sign-in");
            } catch (navError: any) {
              // Silently handle navigation errors - don't show on UI
              console.log('[SignUp] Navigation error handled silently:', navError);
            }
          }, 1000);
        }
      } catch (createError: any) {
        // Check if error is due to user already existing
        const errorMessage = createError?.response?.data?.message || createError?.message || '';
        
        if (errorMessage.toLowerCase().includes('already exists') || 
            errorMessage.toLowerCase().includes('email') && 
            errorMessage.toLowerCase().includes('phone')) {
          showFeedback('error', "This email is already registered. Please sign in instead.");
          setTimeout(() => {
            try {
              navigation.navigate("sign-in");
            } catch (navError: any) {
              // Silently handle navigation errors - don't show on UI
              console.log('[SignUp] Navigation error handled silently:', navError);
            }
          }, 1500);
        } else {
          throw createError;
        }
      }
    } catch (err: any) {
      // Use console.log instead of console.error to avoid triggering LogBox in dev mode
      console.log('[SignUp] Google signup error:', err?.response?.data || err?.message);
      
      // Only show user-friendly error messages via toast, no system errors
      if (err?.message?.toLowerCase().includes('navigator') || err?.message?.toLowerCase().includes('payload')) {
        // Silently ignore navigation/payload errors - they're handled elsewhere
        console.log('[SignUp] Navigation/payload error ignored:', err.message);
      } else {
        const errorMessage = err?.message || "Google sign up failed";
        if (!errorMessage.includes("cancelled")) {
          showFeedback('error', `Google Sign Up Failed: ${errorMessage}`);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const verifySubtitle = "Please enter 6 digit code sent to your email.";

  return (
    <View style={[styles.container, { backgroundColor: "#ffffff" }]}>
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
        duration={toast.type === 'error' ? 4000 : 3000}
      />
      <View style={styles.flex1}>
        {step === "form" ? (
          <AuthLayout
            title="Sign Up"
            subtitle="Secure sign-up for a personalized experience."
            onBack={() => navigation.goBack()}
            titleFontSizePt={30}
            subtitleLineHeightPt={25}
            scrollBottomPad={56}
          >
            <Text style={[figmaAuthStyles.label, { marginBottom: u(8, sx) }]}>First Name</Text>
            <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconPerson} isActive={fNameFocused || !!firstName}>
              <TextInput
                value={firstName}
                onChangeText={setFirstName}
                onFocus={() => setFNameFocused(true)}
                onBlur={() => {
                  setFNameFocused(false);
                  setFirstName((v) => normalizeNamePart(v));
                }}
                placeholder="enter name"
                placeholderTextColor={AUTH_FIGMA.placeholder}
                style={figmaAuthStyles.input}
                autoCapitalize="words"
                {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
              />
            </AuthFieldRow>

            <Text style={[figmaAuthStyles.label, { marginTop: u(18, sx), marginBottom: u(8, sx) }]}>
              Last Name
            </Text>
            <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconPerson} isActive={lNameFocused || !!lastName}>
              <TextInput
                value={lastName}
                onChangeText={setLastName}
                onFocus={() => setLNameFocused(true)}
                onBlur={() => {
                  setLNameFocused(false);
                  setLastName((v) => normalizeNamePart(v));
                }}
                placeholder="enter name"
                placeholderTextColor={AUTH_FIGMA.placeholder}
                style={figmaAuthStyles.input}
                autoCapitalize="words"
                {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
              />
            </AuthFieldRow>

            <Text style={[figmaAuthStyles.label, { marginTop: u(18, sx), marginBottom: u(8, sx) }]}>
              Email Address
            </Text>
            <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconEnvelope} isActive={emailFocused || !!email} disableIconTint={true}>
              <TextInput
                value={email}
                onChangeText={setEmail}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="email"
                placeholderTextColor={AUTH_FIGMA.placeholder}
                style={[
                  figmaAuthStyles.input,
                  { color: email ? AUTH_FIGMA.inputText : AUTH_FIGMA.placeholder },
                ]}
                {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
              />
            </AuthFieldRow>

            <Text style={[figmaAuthStyles.label, { marginTop: u(18, sx), marginBottom: u(8, sx) }]}>
              Password
            </Text>
            <AuthFieldRow
              sx={sx}
              icon={AUTH_ASSETS.iconLock}
              isActive={passwordFocused || !!password}
              hasError={!!passwordError}
              suffix={<EyeToggle sx={sx} onPress={() => setShowPassword(!showPassword)} active={showPassword} />}
            >
              <TextInput
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (passwordError) setPasswordError("");
                }}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                placeholder="enter password"
                placeholderTextColor={AUTH_FIGMA.placeholder}
                secureTextEntry={!showPassword}
                style={figmaAuthStyles.input}
                {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
              />
            </AuthFieldRow>
            <PasswordRequirements
              password={password}
              errorMessage={passwordError || undefined}
              fontSize={u(12, sx)}
              marginTop={u(8, sx)}
            />

            <PrimaryCta
              sx={sx}
              label="SIGN UP"
              onPress={handleRegisterInitiate}
              loading={isLoading}
            />
            <OrDivider sx={sx} />
            <GoogleCta sx={sx} onPress={handleGoogleSignUp} disabled={isLoading} />

            <View style={[figmaAuthStyles.footerRow, { marginTop: u(28, sx) }]}>
              <Text style={figmaAuthStyles.footerMuted}>Already have an account?</Text>
              <Pressable onPress={() => navigation.navigate("sign-in" as any)}>
                <Text style={figmaAuthStyles.footerLink}>Sign In</Text>
              </Pressable>
            </View>
          </AuthLayout>
        ) : (
          <AuthLayout
            title="Verify OTP"
            subtitle={verifySubtitle}
            onBack={() => setStep("form")}
            titleFontSizePt={30}
            subtitleLineHeightPt={25}
            scrollBottomPad={72}
          >
            <Text style={[figmaAuthStyles.label, { marginBottom: u(10, sx) }]}>OTP</Text>
            <View style={[figmaAuthStyles.otpRow, { width: "100%", marginBottom: u(22, sx) }]}>
              {otp.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={otpRefs[index]}
                  value={digit}
                  onChangeText={(value) => handleOtpChange(value, index)}
                  onKeyPress={(e) => handleOtpKeyPress(e, index)}
                  keyboardType="number-pad"
                  maxLength={index === 0 ? 32 : 1}
                  selectTextOnFocus
                  autoFocus={index === 0}
                  style={[
                    figmaAuthStyles.otpBox,
                    fieldShadow(),
                    {
                      width: u(55, sx),
                      height: u(55, sx),
                      borderRadius: u(12, sx),
                      fontSize: u(20, sx),
                    },
                  ]}
                  {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
                  {...(index === 0 ? smsOtpProps : {})}
                />
              ))}
            </View>

            <PrimaryCta
              sx={sx}
              label="VERIFY"
              onPress={handleVerifyAndRegister}
              loading={isLoading}
            />

            <Text
              style={[figmaAuthStyles.timerText, { marginTop: u(16, sx), fontSize: u(14, sx) }]}
            >
              {formatOtpTimer(resendTimer)}
            </Text>

            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "center",
                marginTop: u(10, sx),
              }}
            >
              <Text style={[figmaAuthStyles.otpHintPlain, { fontSize: u(16, sx) }]}>
                Didn&apos;t get the code{" "}
              </Text>
              <Pressable
                onPress={handleResendCode}
                disabled={resendTimer > 0 || isResending}
              >
                {isResending ? (
                  <ActivityIndicator size="small" color={AUTH_FIGMA.link} />
                ) : (
                  <Text
                    style={[
                      figmaAuthStyles.otpLink,
                      { fontSize: u(16, sx), opacity: resendTimer > 0 ? 0.45 : 1 },
                    ]}
                  >
                    Resend Code
                  </Text>
                )}
              </Pressable>
            </View>

            <Pressable style={{ marginTop: u(12, sx), alignSelf: "center" }} onPress={() => setStep("form")}>
              <Text style={figmaAuthStyles.changeEmail}>Change Email Address</Text>
            </Pressable>
          </AuthLayout>
        )}
      </View>
    </View>
  );
};

export default SignUp;
