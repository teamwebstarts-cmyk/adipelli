import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Image,
  ActivityIndicator,
  Alert,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { userService, authService, session, pushNotificationService, referralService } from "../../../services";
import { styles } from "../styles";
import { UserRole, AuthType } from "@adipeli/shared-types/src/user";
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast, { ToastType } from "../../../components/Toast";
import FindLogo from "../../../components/FindLogo";
import CountryCodePicker, { CountryCode, COUNTRY_CODES } from "../../../components/CountryCodePicker";
import { ensureLocationEnabledAndPermissions } from "../../../utils/ensureLocationPermission";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const StaticDecoration = () => {
  const circles = [
    { size: 120, top: -20, left: -40, opacity: 0.08 },
    { size: 180, top: 80, right: -60, opacity: 0.06 },
    { size: 90, top: 200, left: 30, opacity: 0.05 },
    { size: 150, bottom: 50, right: 20, opacity: 0.07 },
    { size: 100, bottom: -30, left: -30, opacity: 0.06 },
  ];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {circles.map((circle, index) => (
        <View
          key={index}
          style={[
            styles.decorCircle,
            {
              width: circle.size,
              height: circle.size,
              borderRadius: circle.size / 2,
              top: circle.top,
              left: circle.left,
              right: circle.right,
              bottom: circle.bottom,
              opacity: circle.opacity,
            },
          ]}
        />
      ))}
    </View>
  );
};

// const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// function isEmail(value: string): boolean {
//   return emailRegex.test(String(value).trim());
// }

const SignUp = () => {
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(COUNTRY_CODES[0]); // India default
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phoneFocused, setPhoneFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [firstNameFocused, setFirstNameFocused] = useState(false);
  const [lastNameFocused, setLastNameFocused] = useState(false);
  const [referralFocused, setReferralFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // OTP State: form | otp; contactType set when moving to OTP
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [contactType, setContactType] = useState<'email' | 'phone'>('phone');
  const [contactValue, setContactValue] = useState("");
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

  const handleOtpChange = (value: string, index: number) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);

      // Animate input when filled
      if (value) {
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
      }

      if (value && index < 5) {
        otpRefs[index + 1].current?.focus();
      }
    }
  };

  const handleResendCode = async () => {
    if (resendTimer > 0 || isResending) return;
    setIsResending(true);
    try {
      // if (contactType === 'email') {
      //   await userService.sendVerificationCode(contactValue);
      //   showFeedback('success', `New verification code sent to ${contactValue}`);
      // } else {
      await userService.sendPhoneVerificationCode(contactValue);
      showFeedback('success', 'New verification code sent to your mobile number');
      // }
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

  const handleRegisterInitiate = async () => {
    try {
      if (!firstName || !lastName || !phoneNumber || !password) {
        showFeedback('error', "Please fill in all fields");
        return;
      }

      const digits = phoneNumber.replace(/\D/g, '');
      if (digits.length < 10) {
        showFeedback('error', "Please enter a valid mobile number (at least 10 digits)");
        return;
      }

      if (password.length < 6) {
        showFeedback('error', "Password must be at least 6 characters long");
        return;
      }

      const fullPhone = `${selectedCountry.dialCode}${digits}`;
      setIsLoading(true);
      setContactType('phone');
      setContactValue(fullPhone);

      await userService.sendPhoneVerificationCode(fullPhone);
      showFeedback('success', 'Verification code sent to your mobile number');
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
      // if (contactType === 'email') {
      //   try {
      //     await userService.verifyEmail(contactValue, otpCode);
      //   } catch (verifyError: any) {
      //     const errorMsg = getErrorMessage(verifyError);
      //     if (errorMsg.toLowerCase().includes('invalid') || errorMsg.toLowerCase().includes('expired')) {
      //       showFeedback('error', "Invalid or expired verification code. Please request a new code.");
      //     } else {
      //       showFeedback('error', errorMsg);
      //     }
      //     setIsLoading(false);
      //     return;
      //   }
      // } else {
      try {
        await userService.verifyPhone(contactValue, otpCode);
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
      // }

      const fullName = `${firstName} ${lastName}`.trim();

      // const userDetail = contactType === 'email'
      //   ? {
      //       role: UserRole.CUSTOMER,
      //       name: fullName,
      //       email: contactValue,
      //       auth: { password },
      //       emailVerified: true,
      //     }
      //   : {
      //       role: UserRole.CUSTOMER,
      //       name: fullName,
      //       phone: contactValue,
      //       auth: { password },
      //       phoneVerified: true,
      //     };
      const userDetail = {
        role: UserRole.CUSTOMER,
        name: fullName,
        phone: contactValue,
        auth: { password },
        phoneVerified: true,
      };

      // Pass referral code to backend during signup - backend handles tracking atomically
      const trimmedReferralCode = referralCode?.trim()?.toUpperCase() || undefined;
      const response = await userService.add(userDetail, trimmedReferralCode);
      console.log("response", response);

      // Log referral result from backend
      if (response.referral) {
        console.log("[SignUp] Referral result from backend:", response.referral);
        if (response.referral.success) {
          showFeedback('success', `Account created! You'll get $20 when you scan your first receipt!`);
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

          // Prompt for location permission/services on successful login after sign-up.
          void ensureLocationEnabledAndPermissions({ showAlerts: true }).catch(() => {});
          if (authResponse.user?._id) {
            pushNotificationService.registerPushToken(authResponse.user._id).catch((err) =>
              console.warn("[SignUp] Push token registration failed:", err)
            );
          }

          // Mark as logged in for the first time
          const hasLoggedInKey = `user_${authResponse.user._id}_has_logged_in`;
          await AsyncStorage.setItem(hasLoggedInKey, 'true');

          // Redirect directly to Age Verification for new users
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
        // Fallback to sign-in if auto-login fails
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
        // showFeedback('error', contactType === 'email' ? "This email is already registered. Please sign in instead." : "This mobile number is already registered. Please sign in instead.");
        showFeedback('error', "This mobile number is already registered. Please sign in instead.");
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

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#061a10" />
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
        duration={toast.type === 'error' ? 4000 : 3000}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex1}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <LinearGradient
            colors={['#061a10', '#0a3328', '#0d5547']}
            locations={[0, 0.45, 1]}
            start={{ x: 0.4, y: 0 }}
            end={{ x: 0.6, y: 1 }}
            style={styles.gradientHeader}
          >
            <StaticDecoration />
            {/* Back button — absolute so logo stays centered */}
            <TouchableOpacity
              onPress={() => step === 'otp' ? setStep('form') : navigation.goBack()}
              style={styles.backButtonHeader}
            >
              <Ionicons name="arrow-back" size={22} color="#166534" />
            </TouchableOpacity>

            <View style={styles.headerContent}>
              <View style={styles.logoMark}>
                <FindLogo findSize={52} tagSize={13} />
              </View>

              {step === 'otp' ? (
                <>
                  <Text style={styles.headerTitle}>{contactType === 'email' ? 'Email' : 'Mobile'} Verification</Text>
                  <Text style={styles.headerSubtitle}>
                    We've sent a code to
                  </Text>
                  <View style={styles.emailContainer}>
                    <Ionicons name={contactType === 'email' ? "mail-outline" : "call-outline"} size={18} color="#FFFFFF" />
                    <Text style={styles.emailHighlight}>
                      {contactType === 'email' ? contactValue : `${contactValue.slice(0, 3)}****${contactValue.slice(-4)}`}
                    </Text>
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.headerTitle}>Create Account</Text>
                  <Text style={styles.headerSubtitle}>Join us today</Text>
                </>
              )}
            </View>
          </LinearGradient>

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
                        color={firstNameFocused ? "#166534" : "#94a3b8"}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="First Name"
                      placeholderTextColor="#94a3b8"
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
                        color={lastNameFocused ? "#166534" : "#94a3b8"}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Last Name"
                      placeholderTextColor="#94a3b8"
                      value={lastName}
                      onChangeText={setLastName}
                      onFocus={() => setLastNameFocused(true)}
                      onBlur={() => setLastNameFocused(false)}
                      autoCapitalize="words"
                    />
                  </View>

                  <View
                    style={[styles.inputWrapper, phoneFocused && styles.inputFocused]}
                  >
                    <View style={styles.phoneInputRow}>
                      <CountryCodePicker
                        selectedCountry={selectedCountry}
                        onSelect={setSelectedCountry}
                      />
                      <TextInput
                        style={styles.input}
                        placeholder="Mobile number"
                        placeholderTextColor="#94a3b8"
                        value={phoneNumber}
                        onChangeText={setPhoneNumber}
                        onFocus={() => setPhoneFocused(true)}
                        onBlur={() => setPhoneFocused(false)}
                        keyboardType="phone-pad"
                        autoCapitalize="none"
                      />
                    </View>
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
                        color={passwordFocused ? "#166534" : "#94a3b8"}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Password"
                      placeholderTextColor="#94a3b8"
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
                        color="#94a3b8"
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Referral Code Input (Optional) */}
                  <View
                    style={[styles.inputWrapper, referralFocused && styles.inputFocused, { marginBottom: 8 }]}
                  >
                    <View style={styles.inputIconContainer}>
                      <Ionicons
                        name="gift-outline"
                        size={20}
                        color={referralFocused ? "#166534" : "#94a3b8"}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Referral Code (Optional)"
                      placeholderTextColor="#94a3b8"
                      value={referralCode}
                      onChangeText={(text) => setReferralCode(text.toUpperCase())}
                      onFocus={() => setReferralFocused(true)}
                      onBlur={() => setReferralFocused(false)}
                      autoCapitalize="characters"
                      autoCorrect={false}
                    />
                    {referralCode.length > 0 && (
                      <View style={styles.referralBadge}>
                        <Text style={styles.referralBadgeText}>+$20</Text>
                      </View>
                    )}
                  </View>
                  {referralCode.length > 0 && (
                    <View style={styles.referralHint}>
                      <Ionicons name="information-circle" size={14} color="#16A34A" />
                      <Text style={styles.referralHintText}>
                        You'll get $20 after your first receipt scan!
                      </Text>
                    </View>
                  )}

                  <TouchableOpacity
                    style={[styles.primaryButton, styles.gradientButton, { backgroundColor: '#166534' }, isLoading && styles.buttonDisabled]}
                    onPress={handleRegisterInitiate}
                    activeOpacity={0.9}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.primaryButtonText}>Create Account</Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.divider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>OR</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <TouchableOpacity style={styles.googleButton} activeOpacity={0.9}>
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
                        <Ionicons name="shield-checkmark" size={24} color="#166534" />
                      </View>
                      <Text style={styles.otpTitle}>Enter Verification Code</Text>
                    </View>
                    <Text style={styles.otpDescription}>
                      Please enter the 6-digit code we sent to your {contactType === 'email' ? 'email address' : 'mobile number'} to verify your account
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
                            maxLength={1}
                            selectTextOnFocus
                          />
                        </View>
                      </Animated.View>
                    ))}
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, styles.gradientButton, styles.verifyButton, { backgroundColor: '#166534' }, isLoading && styles.buttonDisabled]}
                    onPress={handleVerifyAndRegister}
                    activeOpacity={0.85}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle" size={22} color="#FFFFFF" style={styles.buttonIcon} />
                        <Text style={styles.primaryButtonText}>Verify & Complete</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <View style={styles.resendSection}>
                    <View style={styles.resendContainer}>
                      <Ionicons name={contactType === 'email' ? "mail-outline" : "call-outline"} size={16} color="#64748b" />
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
                            <ActivityIndicator size="small" color="#166534" />
                          ) : (
                            <View style={styles.resendButton}>
                              <Ionicons name="refresh" size={16} color="#166534" />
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
                      <Text style={styles.changeEmailText}> Change {contactType === 'email' ? 'Email' : 'Mobile number'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default SignUp;
