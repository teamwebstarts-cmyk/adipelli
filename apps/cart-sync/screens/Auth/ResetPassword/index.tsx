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
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { passwordResetService } from "../../../services";
import { styles } from "../styles";
import { useFeedback } from "../../../components/FeedbackSystem";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

// Type guard to ensure route params are correct
interface ResetPasswordParams {
  email: string;
}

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

const ResetPassword = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute();
  const feedback = useFeedback();

  // Safely extract email from route params
  const routeParams = route.params as ResetPasswordParams | undefined;
  const email = routeParams?.email || "";
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const otpRefs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  // Countdown timer for resend button
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleOtpChange = (index: number, value: string) => {
    // Only allow numbers
    if (value && !/^\d+$/.test(value)) {
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1); // Only take the last character
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      otpRefs[index + 1].current?.focus();
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  const handleResendCode = async () => {
    if (countdown > 0 || !email) {
      return;
    }

    setIsResending(true);
    try {
      await passwordResetService.sendOTP({
        email: email.trim().toLowerCase(),
        username: email.trim().toLowerCase(),
      });
      feedback.success("Verification code sent to your email");
      setCountdown(60); // 60 seconds countdown
      setOtp(["", "", "", "", "", ""]);
      otpRefs[0].current?.focus();
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || "Failed to send verification code";
      feedback.error(errorMessage);
    } finally {
      setIsResending(false);
    }
  };

  const handleResetPassword = async () => {
    const otpString = otp.join("");

    if (otpString.length !== 6) {
      feedback.error("Please enter the complete 6-digit code");
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      feedback.error("Password must be at least 6 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      feedback.error("Passwords do not match");
      return;
    }

    if (!email) {
      feedback.error("Email is required");
      return;
    }

    setIsLoading(true);
    try {
      await passwordResetService.resetPassword({
        email: email.trim().toLowerCase(),
        username: email.trim().toLowerCase(),
        otp: otpString,
        newPassword: newPassword,
      });

      feedback.success("Password reset successfully!");
      
      // Navigate back to sign in
      setTimeout(() => {
        navigation.navigate("sign-in");
      }, 1000);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || "Failed to reset password";
      feedback.error(errorMessage);
      
      // Clear OTP on error
      setOtp(["", "", "", "", "", ""]);
      otpRefs[0].current?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#061a10" />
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
            <TouchableOpacity
              style={styles.backButtonHeader}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={22} color="#166534" />
            </TouchableOpacity>
            <View style={styles.headerContent}>
              <View style={styles.logoCircle}>
                <View style={styles.logoInner}>
                  <Ionicons name="key" size={40} color="#166534" />
                </View>
              </View>
              <Text style={styles.headerTitle}>Reset Password</Text>
              <Text style={styles.headerSubtitle}>Enter the code sent to</Text>
              {email && (
                <Text style={styles.emailHighlight}>{email}</Text>
              )}
            </View>
          </LinearGradient>

          <View style={styles.formContainer}>
            <View style={styles.formCard}>
              {/* OTP Input */}
              <View style={styles.otpContainer}>
                {otp.map((digit, index) => (
                  <View
                    key={index}
                    style={styles.otpInputWrapper}
                  >
                    <View style={[styles.otpInputContainer, digit && styles.otpInputContainerFilled]}>
                      <TextInput
                        ref={otpRefs[index]}
                        style={styles.otpInput}
                        value={digit}
                        onChangeText={(value) => handleOtpChange(index, value)}
                        onKeyPress={({ nativeEvent }) =>
                          handleKeyPress(index, nativeEvent.key)
                        }
                        keyboardType="number-pad"
                        maxLength={1}
                        selectTextOnFocus
                        autoFocus={index === 0}
                      />
                    </View>
                  </View>
                ))}
              </View>

              {/* New Password Input */}
              <View
                style={[
                  styles.inputWrapper,
                  passwordFocused && styles.inputFocused,
                  { marginTop: 20 },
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
                  placeholder="New Password"
                  placeholderTextColor="#94a3b8"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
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

              {/* Confirm Password Input */}
              <View
                style={[
                  styles.inputWrapper,
                  confirmPasswordFocused && styles.inputFocused,
                  { marginTop: 15 },
                ]}
              >
                <View style={styles.inputIconContainer}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={confirmPasswordFocused ? "#166534" : "#94a3b8"}
                  />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Confirm Password"
                  placeholderTextColor="#94a3b8"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  onFocus={() => setConfirmPasswordFocused(true)}
                  onBlur={() => setConfirmPasswordFocused(false)}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.eyeIcon}
                >
                  <Ionicons
                    name={showConfirmPassword ? "eye-outline" : "eye-off-outline"}
                    size={20}
                    color="#94a3b8"
                  />
                </TouchableOpacity>
              </View>

              {/* Reset Password Button */}
              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  isLoading && styles.buttonDisabled,
                  { marginTop: 20 },
                ]}
                onPress={handleResetPassword}
                activeOpacity={0.9}
                disabled={isLoading || otp.some((digit) => !digit) || !newPassword || !confirmPassword}
              >
                <LinearGradient
                  colors={['#061a10', '#0a3328', '#0d5547']}
                  locations={[0, 0.45, 1]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.gradientButton}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Reset Password</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {/* Resend Code */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>Didn't receive the code? </Text>
                <TouchableOpacity
                  onPress={handleResendCode}
                  disabled={countdown > 0 || isResending}
                >
                  <Text
                    style={[
                      styles.linkText,
                      (countdown > 0 || isResending) && { opacity: 0.5 },
                    ]}
                  >
                    {countdown > 0
                      ? `Resend in ${countdown}s`
                      : isResending
                      ? "Sending..."
                      : "Resend Code"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default ResetPassword;
