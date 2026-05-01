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
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { userService, authService, session, pushNotificationService, referralService } from "../../../services";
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast, { ToastType } from "../../../components/Toast";
import FindLogo from "../../../components/FindLogo";
import { ensureLocationEnabledAndPermissions } from "../../../utils/ensureLocationPermission";
import { authenticateWithGoogle } from "../../../utils/googleAuth";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const OTP_LENGTH = 6;

const SignUp = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [firstNameFocused, setFirstNameFocused] = useState(false);
  const [lastNameFocused, setLastNameFocused] = useState(false);
  const [referralFocused, setReferralFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [contactValue, setContactValue] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [resendTimer, setResendTimer] = useState(0);
  const [isResending, setIsResending] = useState(false);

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
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  useEffect(() => {
    if (step === 'otp') {
      iconScale.setValue(0);
      Animated.spring(iconScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();
      setResendTimer(60);
    }
  }, [step]);

  useEffect(() => {
    if (step === 'otp' && resendTimer > 0) {
      const timer = setTimeout(() => {
        setResendTimer(resendTimer - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer, step]);

  const getErrorMessage = (error: any): string => {
    if (!error) return "Something went wrong. Please try again.";
    const responseMessage = error?.response?.data?.message;
    if (responseMessage) return responseMessage;
    if (error?.message) {
      if (error.message.includes('404') || error.message.includes('Not Found')) {
        return "Unable to verify email. Please check your internet connection and try again.";
      }
      if (error.message.includes('Network Error') || error.message.includes('network')) {
        return "No internet connection. Please check your network and try again.";
      }
      if (error.message.includes('timeout')) return "Request timed out. Please try again.";
      return error.message;
    }
    const status = error?.response?.status;
    if (status === 404) return "Service temporarily unavailable. Please try again in a moment.";
    if (status === 400) return "Invalid request. Please check your information and try again.";
    if (status === 401) return "Session expired. Please try again.";
    if (status === 403) return "Access denied. Please contact support if this continues.";
    if (status === 500) return "Server error. Please try again in a moment.";
    if (status >= 500) return "Server is temporarily unavailable. Please try again later.";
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
      await userService.sendVerificationCode(contactValue);
      showFeedback('success', 'New verification code sent to your email');
      setResendTimer(60);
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
      : { autoComplete: "one-time-code" as const };

  const handleRegisterInitiate = async () => {
    try {
      if (!firstName || !lastName || !email || !password) {
        showFeedback('error', "Please fill in all fields");
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        showFeedback('error', "Please enter a valid email address");
        return;
      }

      if (password.length < 6) {
        showFeedback('error', "Password must be at least 6 characters long");
        return;
      }

      setIsLoading(true);
      const normalizedEmail = email.trim().toLowerCase();
      setContactValue(normalizedEmail);

      await userService.sendVerificationCode(normalizedEmail);
      showFeedback('success', 'Verification code sent to your email');
      setStep('otp');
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
      try {
        await userService.verifyEmail(contactValue, otpCode);
      } catch (verifyError: any) {
        const errorMsg = getErrorMessage(verifyError);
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
        role: UserRole.CUSTOMER,
        name: fullName,
        email: contactValue,
        auth: { password },
        emailVerified: true,
      };

      const trimmedReferralCode = referralCode?.trim()?.toUpperCase() || undefined;
      const response = await userService.add(userDetail, trimmedReferralCode);
      console.log("response", response);

      if (response.referral) {
        console.log("[SignUp] Referral result from backend:", response.referral);
        if (response.referral.success) {
          showFeedback('success', `Account created! You'll get $5 when you scan your first receipt!`);
        } else {
          showFeedback('success', `Account created successfully! Welcome ${fullName}!`);
          console.warn("[SignUp] Referral not applied:", response.referral.message);
        }
      } else {
        showFeedback('success', `Account created successfully! Welcome ${fullName}!`);
      }

      try {
        const authResponse = await authService.authenticate(AuthType.local, {
          username: contactValue,
          password: password
        });

        if (authResponse.authToken) {
          await session.start(authResponse.authToken);

          void ensureLocationEnabledAndPermissions({ showAlerts: true }).catch(() => { });
          if (authResponse.user?._id) {
            pushNotificationService.registerPushToken(authResponse.user._id).catch((err) =>
              console.warn("[SignUp] Push token registration failed:", err)
            );
          }

          const hasLoggedInKey = `user_${authResponse.user._id}_has_logged_in`;
          await AsyncStorage.setItem(hasLoggedInKey, 'true');

          setTimeout(() => {
            navigation.reset({
              index: 0,
              routes: [{ name: "AgeVerification" }],
            });
          }, 1000);
          return;
        }
      } catch (loginError) {
        console.error("Auto-login failed", loginError);
        const loginErrorMsg = getErrorMessage(loginError);
        showFeedback('error', `Account created but login failed: ${loginErrorMsg}. Please sign in manually.`);
        setTimeout(() => {
          navigation.navigate("sign-in" as any);
        }, 2000);
      }

    } catch (err: any) {
      const errorMsg = getErrorMessage(err);
      console.error("Registration Error", err);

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
      const googleUser = await authenticateWithGoogle();
      if (!googleUser.idToken) {
        throw new Error("No ID token received from Google");
      }

      const authResponse = await authService.authenticate(AuthType.google, {
        idToken: googleUser.idToken,
        clientApp: "find",
      });

      const authToken = authResponse.authToken;
      const user = authResponse.user;
      if (!authToken || !user) {
        throw new Error("Authentication failed");
      }

      if (user.role !== UserRole.CUSTOMER) {
        showFeedback('error', 'Access Denied: Only customers can use this app.');
        return;
      }

      if (__DEV__) {
        await session.start(authToken, true);
      } else {
        await session.start(authToken);
      }

      void ensureLocationEnabledAndPermissions({ showAlerts: true }).catch(() => { });
      if (user?._id) {
        pushNotificationService.registerPushToken(user._id).catch((err) =>
          console.warn("[SignUp] Push token registration failed:", err)
        );
      }

      const hasLoggedInKey = `user_${user._id}_has_logged_in`;
      await AsyncStorage.setItem(hasLoggedInKey, 'true');

      if (user.onboardingCompleted) {
        navigation.reset({
          index: 0,
          routes: [{ name: "AppTabs", params: { screen: "home" } }],
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: "AgeVerification" }],
        });
      }
    } catch (err: any) {
      const errorCode = err?.response?.data?.code;
      const message = err?.response?.data?.message || err?.message || "Google sign up failed";
      if (String(message).toLowerCase().includes('cancelled')) return;
      if (errorCode === 'LINK_REQUIRED') {
        showFeedback('error', 'This email already has a password account. Sign in with password first, then link Google in settings.');
        return;
      }
      showFeedback('error', message);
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
            <TouchableOpacity
              onPress={() => (step === 'otp' ? setStep('form') : navigation.goBack())}
              style={[styles.backButtonHeader, { top: Math.max(48, insets.top + 4) }]}
              activeOpacity={0.85}
            >
              <Ionicons name="arrow-back" size={22} color={AUTH_FOCUS} />
            </TouchableOpacity>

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
                      <Text style={styles.emailHighlight} numberOfLines={1}>
                        {contactValue}
                      </Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.logoMark}>
                      <FindLogo findSize={72} tagSize={13} />
                    </View>
                    <Text style={styles.headerTitle}>Create Account</Text>
                    <Text style={styles.headerSubtitle}>Join us today</Text>
                  </>
                )}
              </View>

              <View style={styles.formContainer}>
                <View style={styles.formCard}>
                  {step === 'form' ? (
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

                      <View
                        style={[styles.inputWrapper, referralFocused && styles.inputFocused, { marginBottom: 8 }]}
                      >
                        <View style={styles.inputIconContainer}>
                          <Ionicons
                            name="gift-outline"
                            size={20}
                            color={referralFocused ? AUTH_FOCUS : AUTH_ICON_MUTED}
                          />
                        </View>
                        <TextInput
                          style={styles.input}
                          placeholder="Referral Code (Optional)"
                          placeholderTextColor={AUTH_ICON_MUTED}
                          value={referralCode}
                          onChangeText={(text) => setReferralCode(text.toUpperCase())}
                          onFocus={() => setReferralFocused(true)}
                          onBlur={() => setReferralFocused(false)}
                          autoCapitalize="characters"
                          autoCorrect={false}
                        />
                        {referralCode.length > 0 && (
                          <View style={styles.referralBadge}>
                            <Text style={styles.referralBadgeText}>+$5</Text>
                          </View>
                        )}
                      </View>
                      {referralCode.length > 0 && (
                        <View style={styles.referralHint}>
                          <Ionicons name="information-circle" size={14} color="#16A34A" />
                          <Text style={styles.referralHintText}>
                            You'll get $5 after your first receipt scan!
                          </Text>
                        </View>
                      )}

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
                        activeOpacity={0.9}
                        disabled={isLoading}
                        onPress={handleGoogleSignUp}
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
                            <View style={[styles.otpInputContainer, digit ? styles.otpInputContainerFilled : undefined]}>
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
                          <Text style={styles.changeEmailText}> Change email address</Text>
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
