import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Dimensions,
  Image,
  Animated,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import Toast, { ToastType } from "../../components/Toast";

const { width } = Dimensions.get("window");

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

// API Services
import { userService, authService } from "../../services";
import { UserRole } from "@adipeli/shared-types/src/user";

const AuthScreens = () => {
  const [screen, setScreen] = useState("login");

  // Form State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);

  // UI State
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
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

  const otpRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const navigation = useNavigation<any>();

  const showToast = (message: string, type: ToastType = 'error') => {
    setToast({
      visible: true,
      message,
      type,
    });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
  };
  
  // Animation refs for OTP inputs
  const otpAnimations = [
    useRef(new Animated.Value(1)).current,
    useRef(new Animated.Value(1)).current,
    useRef(new Animated.Value(1)).current,
    useRef(new Animated.Value(1)).current,
  ];
  const iconScale = useRef(new Animated.Value(0)).current;

  // Animate icon on mount when OTP screen is shown
  useEffect(() => {
    if (screen === "otp") {
      iconScale.setValue(0);
      Animated.spring(iconScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();
    }
  }, [screen]);

  // Resend timer effect
  useEffect(() => {
    if (screen === "otp" && resendTimer > 0) {
      const timer = setTimeout(() => {
        setResendTimer(resendTimer - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer, screen]);

  // Start timer when OTP screen is shown
  useEffect(() => {
    if (screen === "otp") {
      setResendTimer(60);
    }
  }, [screen]);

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

      if (value && index < 3) {
        otpRefs[index + 1].current?.focus();
      }
    }
  };

  const handleResendCode = async () => {
    if (resendTimer > 0 || isResending) return;
    
    setIsResending(true);
    try {
      await userService.sendVerificationCode(email);
      setResendTimer(60);
      showToast("Verification code sent!", 'success');
    } catch (e: any) {
      const errorMsg = e?.response?.data?.message || e?.message || "Failed to send code";
      showToast(errorMsg, 'error');
    } finally {
      setIsResending(false);
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      showToast("Please fill all fields", 'error');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.authenticate("local", { email, password });
      // Store token/user if needed, but for now assuming service handles session or just navigate
      navigation.reset({ index: 0, routes: [{ name: "AppTabs" }] });
    } catch (e: any) {
      const errorMsg = e?.response?.data?.message || e?.message || "Login failed";
      showToast(errorMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUpInitiate = async () => {
    if (!email || !password || !name) {
      showToast("Please fill all fields", 'error');
      return;
    }

    setIsLoading(true);
    try {
      // Send verification code first
      await userService.sendVerificationCode(email);
      setScreen("otp");
      showToast("Verification code sent to your email", 'success');
    } catch (e: any) {
      const errorMsg = e?.response?.data?.message || e?.message || "Failed to send code";
      showToast(errorMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyAndRegister = async () => {
    const otpCode = otp.join("");
    if (otpCode.length !== 4) {
      showToast("Please enter the complete 4-digit code", 'error');
      return;
    }

    setIsLoading(true);
    try {
      // 1. Verify Code
      // NOTE: Verify Email usually returns success but doesn't auto-register in all backends.
      // We verify to ensure it's valid, then we register with 'emailVerified: true'.
      // The backend *should* trust this if we just verified, OR we might need to rely on the backend session state.
      // Based on user.ts logic: "emailVerified: true" in payload allows registration.
      await userService.verifyEmail(email, otpCode);

      // 2. Register User
      const userDetails = {
        email,
        name,
        // Using defaults for customer
        role: UserRole.customer,
        auth: { password },
        emailVerified: true // CRITICAL: This bypasses the error
      };

      await userService.add(userDetails);

      // 3. Auto Login
      await authService.authenticate("local", { email, password });

      showToast("Account created successfully!", 'success');
      setTimeout(() => {
        navigation.reset({ index: 0, routes: [{ name: "AppTabs" }] });
      }, 1500);

    } catch (e: any) {
      console.error(e);
      const errorMsg = e?.response?.data?.message || e?.message || "Registration failed";
      showToast(errorMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Login Screen
  const renderLoginScreen = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.flex1}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientHeader}
        >
          <StaticDecoration />
          <View style={styles.headerContent}>
            <View style={styles.logoCircle}>
              <View style={styles.logoInner}>
                <Image 
                  source={require("../../assets/icon.png")} 
                  style={{ width: 140, height: 140 }} 
                  resizeMode="contain"
                />
              </View>
            </View>
            <Text style={styles.headerTitle}>Welcome Back</Text>
            <Text style={styles.headerSubtitle}>Sign in to continue</Text>
          </View>
        </LinearGradient>

        <View style={styles.formContainer}>
          <View style={styles.formCard}>
            <View
              style={[styles.inputWrapper, emailFocused && styles.inputFocused]}
            >
              <View style={styles.inputIconContainer}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={emailFocused ? "#8B5CF6" : "#94a3b8"}
                />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#94a3b8"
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
                  color={passwordFocused ? "#8B5CF6" : "#94a3b8"}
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

            <TouchableOpacity
              onPress={() => setScreen("forgot")}
              style={styles.forgotButton}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleLogin}
              activeOpacity={0.9}
              disabled={isLoading}
            >
              <LinearGradient
                colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                {isLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.primaryButtonText}>Sign In</Text>
                )}
              </LinearGradient>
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
              <Text style={styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => setScreen("signup")}>
                <Text style={styles.linkText}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Sign Up Screen
  const renderSignUpScreen = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.flex1}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientHeader}
        >
          <StaticDecoration />
          <View style={styles.headerContent}>
            <View style={styles.logoCircle}>
              <View style={styles.logoInner}>
                <Ionicons name="person-add" size={40} color="#8B5CF6" />
              </View>
            </View>
            <Text style={styles.headerTitle}>Create Account</Text>
            <Text style={styles.headerSubtitle}>Join us today</Text>
          </View>
        </LinearGradient>

        <View style={styles.formContainer}>
          <View style={styles.formCard}>
            <View
              style={[styles.inputWrapper, nameFocused && styles.inputFocused]}
            >
              <View style={styles.inputIconContainer}>
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={nameFocused ? "#8B5CF6" : "#94a3b8"}
                />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="#94a3b8"
                value={name}
                onChangeText={setName}
                onFocus={() => setNameFocused(true)}
                onBlur={() => setNameFocused(false)}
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
                  color={emailFocused ? "#8B5CF6" : "#94a3b8"}
                />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#94a3b8"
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
                  color={passwordFocused ? "#8B5CF6" : "#94a3b8"}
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

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleSignUpInitiate}
              activeOpacity={0.9}
              disabled={isLoading}
            >
              <LinearGradient
                colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                {isLoading ? (
                  <ActivityIndicator color="white" />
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
              <TouchableOpacity onPress={() => setScreen("login")}>
                <Text style={styles.linkText}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Forgot Password Screen
  const renderForgotScreen = () => (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        <StaticDecoration />
        <TouchableOpacity
          style={styles.backButtonHeader}
          onPress={() => setScreen("login")}
        >
          <Ionicons name="arrow-back" size={22} color="#8B5CF6" />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <View style={styles.logoCircle}>
            <View style={styles.logoInner}>
              <Ionicons name="key" size={40} color="#8B5CF6" />
            </View>
          </View>
          <Text style={styles.headerTitle}>Reset Password</Text>
          <Text style={styles.headerSubtitle}>Enter your email to reset</Text>
        </View>
      </LinearGradient>

      <View style={styles.formContainer}>
        <View style={styles.formCard}>
          <View
            style={[styles.inputWrapper, emailFocused && styles.inputFocused]}
          >
            <View style={styles.inputIconContainer}>
              <Ionicons
                name="mail-outline"
                size={20}
                color={emailFocused ? "#8B5CF6" : "#94a3b8"}
              />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="#94a3b8"
              value={email}
              onChangeText={setEmail}
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setScreen("otp")}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Text style={styles.primaryButtonText}>Send Code</Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Remember password? </Text>
            <TouchableOpacity onPress={() => setScreen("login")}>
              <Text style={styles.linkText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  // OTP Screen
  const renderOTPScreen = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.flex1}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientHeader}
        >
          <StaticDecoration />
          <TouchableOpacity
            style={styles.backButtonHeader}
            onPress={() => setScreen("signup")}
          >
            <Ionicons name="arrow-back" size={22} color="#8B5CF6" />
          </TouchableOpacity>

          <View style={styles.headerContent}>
            <Animated.View
              style={[
                styles.logoCircle,
                {
                  transform: [{ scale: iconScale }],
                },
              ]}
            >
              <View style={styles.logoInner}>
                <LinearGradient
                  colors={["#8B5CF6", "#7C3AED"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.iconGradient}
                >
                  <Ionicons name="mail" size={42} color="#FFFFFF" />
                </LinearGradient>
              </View>
            </Animated.View>
            <Text style={styles.headerTitle}>Verify Your Email</Text>
            <Text style={styles.headerSubtitle}>
              We've sent a verification code to
            </Text>
            <View style={styles.emailContainer}>
              <Ionicons name="mail-outline" size={16} color="#FFFFFF" />
              <Text style={styles.emailHighlight}>{email || "your email"}</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.formContainer}>
          <View style={styles.formCard}>
            <View style={styles.otpHeader}>
              <Text style={styles.otpTitle}>Enter Verification Code</Text>
              <Text style={styles.otpDescription}>
                Please enter the 4-digit code sent to your email address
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
                  <TextInput
                    ref={otpRefs[index]}
                    style={[
                      styles.otpInput,
                      digit && styles.otpInputFilled,
                    ]}
                    value={digit}
                    onChangeText={(value) => handleOtpChange(value, index)}
                    onKeyPress={(e) => handleOtpKeyPress(e, index)}
                    keyboardType="number-pad"
                    maxLength={1}
                    selectTextOnFocus
                  />
                  {digit && (
                    <View style={styles.otpCheckmark}>
                      <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    </View>
                  )}
                </Animated.View>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, isLoading && styles.buttonDisabled]}
              onPress={handleVerifyAndRegister}
              activeOpacity={0.9}
              disabled={isLoading}
            >
              <LinearGradient
                colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                {isLoading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" style={styles.buttonIcon} />
                    <Text style={styles.primaryButtonText}>Verify & Register</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.resendContainer}>
              <Text style={styles.footerText}>Didn't receive the code? </Text>
              {resendTimer > 0 ? (
                <View style={styles.timerContainer}>
                  <Ionicons name="time-outline" size={14} color="#64748b" />
                  <Text style={styles.timerText}>Resend in {resendTimer}s</Text>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={handleResendCode}
                  disabled={isResending}
                  activeOpacity={0.7}
                >
                  {isResending ? (
                    <ActivityIndicator size="small" color="#8B5CF6" />
                  ) : (
                    <View style={styles.resendButton}>
                      <Ionicons name="refresh" size={14} color="#8B5CF6" />
                      <Text style={styles.linkText}> Resend Code</Text>
                    </View>
                  )}
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={styles.changeEmailButton}
              onPress={() => setScreen("signup")}
            >
              <Ionicons name="pencil" size={14} color="#64748B" />
              <Text style={styles.changeEmailText}> Change Email Address</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
        duration={toast.type === 'error' ? 4000 : 3000}
      />
      {screen === "login" && renderLoginScreen()}
      {screen === "signup" && renderSignUpScreen()}
      {screen === "forgot" && renderForgotScreen()}
      {screen === "otp" && renderOTPScreen()}

      {/* Demo Navigation */}
      <View style={styles.navBar}>
        {["login", "signup", "forgot", "otp"].map((item) => (
          <TouchableOpacity
            key={item}
            onPress={() => setScreen(item)}
            style={[styles.navItem, screen === item && styles.navItemActive]}
          >
            <View
              style={[styles.navDot, screen === item && styles.navDotActive]}
            />
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  scrollContent: {
    flexGrow: 1,
  },
  gradientHeader: {
    paddingTop: 60,
    paddingBottom: 80,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: "hidden",
  },
  decorCircle: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
  },
  headerContent: {
    alignItems: "center",
    zIndex: 1,
  },
  logoCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  logoInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 15,
    color: "rgba(255, 255, 255, 0.9)",
    fontWeight: "500",
  },
  emailContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  emailHighlight: {
    fontSize: 15,
    color: "#FFFFFF",
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  iconGradient: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 50,
  },
  backButtonHeader: {
    position: "absolute",
    top: 60,
    left: 24,
    zIndex: 10,
    width: 40,
    height: 40,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  formContainer: {
    paddingHorizontal: 24,
    marginTop: -50,
  },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    height: 54,
    paddingHorizontal: 4,
  },
  inputFocused: {
    borderColor: "#8B5CF6",
    backgroundColor: "#FFFFFF",
  },
  inputIconContainer: {
    width: 46,
    height: 46,
    justifyContent: "center",
    alignItems: "center",
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: "#0f172a",
    fontWeight: "500",
  },
  eyeIcon: {
    width: 46,
    height: 46,
    justifyContent: "center",
    alignItems: "center",
  },
  forgotButton: {
    alignSelf: "flex-end",
    marginBottom: 20,
    marginTop: 2,
  },
  forgotText: {
    color: "#8B5CF6",
    fontSize: 14,
    fontWeight: "600",
  },
  primaryButton: {
    marginBottom: 20,
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#8B5CF6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  gradientButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
  },
  buttonIcon: {
    marginRight: 8,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#e2e8f0",
  },
  dividerText: {
    color: "#94a3b8",
    fontSize: 12,
    marginHorizontal: 16,
    fontWeight: "600",
  },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    marginBottom: 20,
    gap: 10,
  },
  googleLogo: {
    width: 20,
    height: 20,
  },
  googleButtonText: {
    color: "#334155",
    fontSize: 15,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
  },
  footerText: {
    color: "#64748b",
    fontSize: 14,
    fontWeight: "500",
  },
  linkText: {
    color: "#8B5CF6",
    fontSize: 14,
    fontWeight: "600",
  },
  otpHeader: {
    marginBottom: 24,
    alignItems: "center",
  },
  otpTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  otpDescription: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 32,
    gap: 12,
  },
  otpInputWrapper: {
    flex: 1,
    position: "relative",
  },
  otpInput: {
    height: 68,
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#e2e8f0",
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    color: "#0f172a",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  otpInputFilled: {
    borderColor: "#8B5CF6",
    backgroundColor: "#FFFFFF",
    shadowColor: "#8B5CF6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  otpCheckmark: {
    position: "absolute",
    top: 4,
    right: 4,
  },
  resendContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 16,
    flexWrap: "wrap",
  },
  timerContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  timerText: {
    color: "#64748b",
    fontSize: 14,
    fontWeight: "500",
  },
  resendButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  changeEmailButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    marginTop: 8,
  },
  changeEmailText: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "500",
  },
  navBar: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingVertical: 12,
    paddingHorizontal: 20,
    justifyContent: "center",
    gap: 12,
  },
  navItem: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  navItemActive: {
    backgroundColor: "#f3e8ff",
  },
  navDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#cbd5e1",
  },
  navDotActive: {
    backgroundColor: "#8B5CF6",
    width: 24,
    height: 8,
    borderRadius: 4,
  },
});

export default AuthScreens;
