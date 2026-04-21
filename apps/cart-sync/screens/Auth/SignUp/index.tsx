import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  StatusBar,
  Image,
  ActivityIndicator,
  Animated,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { userService, authService, session, pushNotificationService } from "../../../services";
import CartSyncLogo from "../../../components/CartSyncLogo";
import { styles } from "../styles";
import { AuthKeyboardAwareScrollView } from "../AuthKeyboardAwareScrollView";
import {
  AuthStaticDecoration,
  MINT_GRADIENT,
  MINT_GRADIENT_LOCATIONS,
  PRIMARY_CTA_GRADIENT,
  PRIMARY_CTA_LOCATIONS,
  AUTH_FOCUS,
  AUTH_ICON_MUTED,
} from "../authTheme";
import { UserRole, AuthType } from "@adipeli/shared-types/src/user";
import { useFeedback } from "../../../components/FeedbackSystem";
import { authenticateWithGoogle } from "../../../utils/googleAuth";
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast, { ToastType } from "../../../components/Toast";
import { useSession } from "../../../contexts/SessionContext";
import { ensureLocationEnabledAndPermissions } from "../../../utils/ensureLocationPermission";
import { getPushNotificationsEnabled } from "../../../services/pushNotification";

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type SignUpRouteProp = RouteProp<RootStackParamList, "sign-up">;

const OTP_LENGTH = 6;

const SignUp = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [firstNameFocused, setFirstNameFocused] = useState(false);
  const [lastNameFocused, setLastNameFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { setLoggedInFromLogin } = useSession();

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

  // Animation refs for OTP inputs
  const otpAnimations = [
    useRef(new Animated.Value(1)).current,
    useRef(new Animated.Value(1)).current,
    useRef(new Animated.Value(1)).current,
    useRef(new Animated.Value(1)).current,
    useRef(new Animated.Value(1)).current,
    useRef(new Animated.Value(1)).current,
  ];
  const iconScale = useRef(new Animated.Value(0)).current;

  const navigation = useNavigation<NavProp>();
  const route = useRoute<SignUpRouteProp>();
  const feedback = useFeedback();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  // Animate icon when OTP step is shown
  useEffect(() => {
    if (step === 'otp') {
      iconScale.setValue(0);
      Animated.spring(iconScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();
      setResendTimer(60); // Start timer when OTP screen is shown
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

  const runOtpCellPulse = (index: number) => {
    Animated.sequence([
      Animated.spring(otpAnimations[index], {
        toValue: 1.1,
        tension: 300,
        friction: 10,
        useNativeDriver: true,
      }),
      Animated.spring(otpAnimations[index], {
        toValue: 1,
        tension: 300,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleOtpChange = (value: string, index: number) => {
    const digitsOnly = value.replace(/\D/g, "");

    // Paste, SMS autofill, or multiple digits in one field — distribute across boxes
    if (digitsOnly.length > 1) {
      const next = Array.from({ length: OTP_LENGTH }, (_, i) => digitsOnly[i] ?? "");
      setOtp(next);
      for (let i = 0; i < Math.min(digitsOnly.length, OTP_LENGTH); i++) {
        runOtpCellPulse(i);
      }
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

    if (digitsOnly) {
      runOtpCellPulse(index);
    }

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
      setResendTimer(60);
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
      if (!firstName || !lastName || !email || !password) {
        showFeedback('error', "Please fill in all fields");
        return;
      }

      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        showFeedback('error', "Please enter a valid email address");
        return;
      }

      // Basic password validation
      if (password.length < 6) {
        showFeedback('error', "Password must be at least 6 characters long");
        return;
      }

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

      const fullName = `${firstName} ${lastName}`.trim();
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
              routes: [{ name: "AppTabs", params: { screen: "home" } }],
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
        name: googleUser.name,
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
                routes: [{ name: "AppTabs", params: { screen: "home" } }],
              });
            } catch (navError: any) {
              // Silently handle navigation errors - don't show on UI
              console.log('[SignUp] Navigation error handled silently:', navError);
              // Try alternative navigation
              try {
                navigation.navigate("AppTabs", { screen: "home" } as any);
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

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#E8F8F0" />
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
        duration={toast.type === 'error' ? 4000 : 3000}
      />
      <View style={styles.flex1}>
        <AuthKeyboardAwareScrollView>
          <LinearGradient
            colors={[...MINT_GRADIENT]}
            locations={[...MINT_GRADIENT_LOCATIONS]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.gradientFill,
              {
                minHeight: windowHeight,
                paddingTop: Math.max(44, insets.top + 8),
                paddingBottom: Math.max(12, insets.bottom + 8),
              },
            ]}
          >
            <AuthStaticDecoration />
            <View style={styles.screenInner}>
              <View style={styles.headerContent}>
                {step === 'otp' ? (
                  <>
                    <Animated.View
                      style={[
                        styles.logoCircle,
                        {
                          transform: [{ scale: iconScale }],
                          marginBottom: 16,
                        },
                      ]}
                    >
                      <View style={styles.logoInner}>
                        <LinearGradient
                          colors={["#FFFFFF", "#dcfce7"]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.iconGradient}
                        >
                          <View style={styles.iconBackground}>
                            <Ionicons name="mail" size={40} color={AUTH_FOCUS} />
                          </View>
                        </LinearGradient>
                      </View>
                    </Animated.View>
                    <Text style={styles.headerTitle}>Email Verification</Text>
                    <Text style={styles.headerSubtitle}>
                      We've sent a verification code to
                    </Text>
                    <View style={styles.emailContainer}>
                      <Ionicons name="mail-outline" size={18} color={AUTH_FOCUS} />
                      <Text style={styles.emailHighlight}>{email}</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.logoMark}>
                      <CartSyncLogo iconSize={72} titleSize={48} tagSize={13} />
                    </View>
                    <Text style={styles.headerTitle}>Create Account</Text>
                    <Text style={styles.headerSubtitle}>Join us today</Text>
                  </>
                )}
              </View>

              <View style={styles.formContainer}>
                <View style={styles.formCard}>
              {step === 'form' ? (
                // Registration Form
                <View>
                  <View
                    style={[styles.inputWrapper, firstNameFocused && styles.inputFocused]}
                  >
                    <View style={styles.inputIconContainer}>
                      <Ionicons
                        name="person-outline"
                        size={20}
                        color={firstNameFocused ? AUTH_FOCUS : AUTH_ICON_MUTED}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="First Name"
                      placeholderTextColor={AUTH_ICON_MUTED}
                      value={firstName}
                      onChangeText={setFirstName}
                      onFocus={() => setFirstNameFocused(true)}
                      onBlur={() => setFirstNameFocused(false)}
                      autoCapitalize="words"
                    />
                  </View>

                  <View
                    style={[styles.inputWrapper, lastNameFocused && styles.inputFocused]}
                  >
                    <View style={styles.inputIconContainer}>
                      <Ionicons
                        name="person-outline"
                        size={20}
                        color={lastNameFocused ? AUTH_FOCUS : AUTH_ICON_MUTED}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Last Name"
                      placeholderTextColor={AUTH_ICON_MUTED}
                      value={lastName}
                      onChangeText={setLastName}
                      onFocus={() => setLastNameFocused(true)}
                      onBlur={() => setLastNameFocused(false)}
                      autoCapitalize="words"
                    />
                  </View>

                  <View
                    style={[styles.inputWrapper, emailFocused && styles.inputFocused]}
                  >
                    <View style={styles.inputIconContainer}>
                      <Ionicons
                        name="mail-outline"
                        size={20}
                        color={emailFocused ? AUTH_FOCUS : AUTH_ICON_MUTED}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Email"
                      placeholderTextColor={AUTH_ICON_MUTED}
                      value={email}
                      onChangeText={setEmail}
                      onFocus={() => setEmailFocused(true)}
                      onBlur={() => setEmailFocused(false)}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>

                  <View
                    style={[
                      styles.inputWrapper,
                      passwordFocused && styles.inputFocused,
                    ]}
                  >
                    <View style={styles.inputIconContainer}>
                      <Ionicons
                        name="lock-closed-outline"
                        size={20}
                        color={passwordFocused ? AUTH_FOCUS : AUTH_ICON_MUTED}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Password"
                      placeholderTextColor={AUTH_ICON_MUTED}
                      value={password}
                      onChangeText={setPassword}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
                      secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      style={styles.eyeIcon}
                    >
                      <Ionicons
                        name={showPassword ? "eye-outline" : "eye-off-outline"}
                        size={20}
                        color={AUTH_ICON_MUTED}
                      />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, isLoading && styles.buttonDisabled]}
                    onPress={handleRegisterInitiate}
                    activeOpacity={0.9}
                    disabled={isLoading}
                  >
                    <LinearGradient
                      colors={[...PRIMARY_CTA_GRADIENT]}
                      locations={[...PRIMARY_CTA_LOCATIONS]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.gradientButton}
                    >
                      {isLoading ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.primaryButtonText}>Create Account</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
    
                  <View style={styles.divider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>OR</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <TouchableOpacity 
                    style={[styles.googleButton, isLoading && styles.buttonDisabled]} 
                    onPress={handleGoogleSignUp}
                    activeOpacity={0.9}
                    disabled={isLoading}
                  >
                    <Image
                      source={{
                        uri: "https://cdn-icons-png.flaticon.com/512/300/300221.png",
                      }}
                      style={styles.googleLogo}
                    />
                    <Text style={styles.googleButtonText}>Continue with Google</Text>
                  </TouchableOpacity>

                  <View style={styles.footer}>
                    <Text style={styles.footerText}>Already have an account? </Text>
                    <TouchableOpacity onPress={() => navigation.navigate("sign-in" as any)}>
                      <Text style={styles.linkText}>Sign In</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                // OTP Form
                <View style={styles.otpFormContainer}>
                  <View style={styles.otpHeader}>
                    <View style={styles.otpTitleContainer}>
                      <View style={styles.otpTitleIcon}>
                        <Ionicons name="shield-checkmark" size={24} color={AUTH_FOCUS} />
                      </View>
                      <Text style={styles.otpTitle}>Enter Verification Code</Text>
                    </View>
                    <Text style={styles.otpDescription}>
                      Enter the 6-digit code from your email. You can paste the full code into the first box.
                    </Text>
                  </View>

                  <View style={styles.otpContainer}>
                    {otp.map((digit, index) => (
                      <Animated.View
                        key={index}
                        style={[
                          styles.otpInputWrapper,
                          {
                            transform: [{ scale: otpAnimations[index] }],
                          },
                        ]}
                      >
                        <View style={[styles.otpInputContainer, digit && styles.otpInputContainerFilled]}>
                          <TextInput
                            ref={otpRefs[index]}
                            style={styles.otpInput}
                            value={digit}
                            onChangeText={(value) => handleOtpChange(value, index)}
                            onKeyPress={(e) => handleOtpKeyPress(e, index)}
                            keyboardType="number-pad"
                            maxLength={index === 0 ? 32 : 1}
                            selectTextOnFocus
                            autoFocus={index === 0 && step === "otp"}
                            {...(index === 0 ? smsOtpProps : {})}
                          />
                        </View>
                      </Animated.View>
                    ))}
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, styles.verifyButton, isLoading && styles.buttonDisabled]}
                    onPress={handleVerifyAndRegister}
                    activeOpacity={0.85}
                    disabled={isLoading}
                  >
                    <LinearGradient
                      colors={[...PRIMARY_CTA_GRADIENT]}
                      locations={[...PRIMARY_CTA_LOCATIONS]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.gradientButton}
                    >
                      {isLoading ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Ionicons name="checkmark-circle" size={22} color="#FFFFFF" style={styles.buttonIcon} />
                          <Text style={styles.primaryButtonText}>Verify & Complete</Text>
                        </>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>

                  <View style={styles.resendSection}>
                    <View style={styles.resendContainer}>
                      <Ionicons name="mail-outline" size={16} color="#64748b" />
                      <Text style={styles.footerText}>Didn't receive the code? </Text>
                      {resendTimer > 0 ? (
                        <View style={styles.timerContainer}>
                          <Ionicons name="time-outline" size={16} color="#64748b" />
                          <Text style={styles.timerText}>Resend in {resendTimer}s</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          onPress={handleResendCode}
                          disabled={isResending}
                          activeOpacity={0.7}
                        >
                          {isResending ? (
                            <ActivityIndicator size="small" color={AUTH_FOCUS} />
                          ) : (
                            <View style={styles.resendButton}>
                              <Ionicons name="refresh" size={16} color={AUTH_FOCUS} />
                              <Text style={styles.resendLinkText}> Resend Code</Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      )}
                    </View>

                    <TouchableOpacity
                      style={styles.changeEmailButton}
                      onPress={() => setStep('form')}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="pencil-outline" size={16} color="#64748B" />
                      <Text style={styles.changeEmailText}> Change Email Address</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
                </View>
              </View>
            </View>
          </LinearGradient>
        </AuthKeyboardAwareScrollView>
      </View>
    </View>
  );
};

export default SignUp;
