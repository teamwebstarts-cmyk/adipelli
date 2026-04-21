import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { passwordResetService } from "../../../services";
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
import Toast, { ToastType } from "../../../components/Toast";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

interface ResetPasswordParams {
  email: string;
}

const ResetPassword = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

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
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({
    visible: false,
    message: "",
    type: "info",
  });

  const otpRefs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const showFeedback = (type: "success" | "error", message: string) => {
    setToast({
      visible: true,
      message,
      type: type === "success" ? "success" : "error",
    });
  };

  const hideToast = () => {
    setToast((prev) => ({ ...prev, visible: false }));
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value && !/^\d+$/.test(value)) {
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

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
      const normalizedEmail = email.trim().toLowerCase();
      await passwordResetService.sendOTP({
        email: normalizedEmail,
        username: normalizedEmail,
      });
      showFeedback("success", "Verification code sent to your email");
      setCountdown(60);
      setOtp(["", "", "", "", "", ""]);
      otpRefs[0].current?.focus();
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || "Failed to send verification code";
      showFeedback("error", errorMessage);
    } finally {
      setIsResending(false);
    }
  };

  const handleResetPassword = async () => {
    const otpString = otp.join("");

    if (otpString.length !== 6) {
      showFeedback("error", "Please enter the complete 6-digit code");
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      showFeedback("error", "Password must be at least 6 characters long");
      return;
    }
    if (newPassword !== confirmPassword) {
      showFeedback("error", "Passwords do not match");
      return;
    }
    if (!email) {
      showFeedback("error", "Email is required");
      return;
    }

    setIsLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      await passwordResetService.resetPassword({
        email: normalizedEmail,
        username: normalizedEmail,
        otp: otpString,
        newPassword,
      });

      showFeedback("success", "Password reset successfully!");
      setTimeout(() => navigation.navigate("sign-in"), 1000);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || "Failed to reset password";
      showFeedback("error", errorMessage);
      setOtp(["", "", "", "", "", ""]);
      otpRefs[0].current?.focus();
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
        duration={toast.type === "error" ? 4000 : 3000}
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
                <View style={styles.logoCircle}>
                  <View style={styles.logoInner}>
                    <Ionicons name="key" size={40} color={AUTH_FOCUS} />
                  </View>
                </View>
                <Text style={styles.headerTitle}>Reset Password</Text>
                <Text style={styles.headerSubtitle}>Enter the code sent to</Text>
                {!!email && (
                  <View style={styles.emailContainer}>
                    <Ionicons name="mail-outline" size={18} color={AUTH_FOCUS} />
                    <Text style={styles.emailHighlight}>{email}</Text>
                  </View>
                )}
              </View>

              <View style={styles.formContainer}>
                <View style={styles.formCard}>
                  <View style={styles.otpContainer}>
                    {otp.map((digit, index) => (
                      <View key={index} style={styles.otpInputWrapper}>
                        <View style={[styles.otpInputContainer, digit && styles.otpInputContainerFilled]}>
                          <TextInput
                            ref={otpRefs[index]}
                            style={styles.otpInput}
                            value={digit}
                            onChangeText={(value) => handleOtpChange(index, value)}
                            onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
                            keyboardType="number-pad"
                            maxLength={1}
                            selectTextOnFocus
                            autoFocus={index === 0}
                          />
                        </View>
                      </View>
                    ))}
                  </View>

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
                        color={passwordFocused ? AUTH_FOCUS : AUTH_ICON_MUTED}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="New Password"
                      placeholderTextColor={AUTH_ICON_MUTED}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                      <Ionicons
                        name={showPassword ? "eye-outline" : "eye-off-outline"}
                        size={20}
                        color={AUTH_ICON_MUTED}
                      />
                    </TouchableOpacity>
                  </View>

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
                        color={confirmPasswordFocused ? AUTH_FOCUS : AUTH_ICON_MUTED}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Confirm Password"
                      placeholderTextColor={AUTH_ICON_MUTED}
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
                        color={AUTH_ICON_MUTED}
                      />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, isLoading && styles.buttonDisabled, { marginTop: 20 }]}
                    onPress={handleResetPassword}
                    activeOpacity={0.9}
                    disabled={isLoading || otp.some((digit) => !digit) || !newPassword || !confirmPassword}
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
                        <Text style={styles.primaryButtonText}>Reset Password</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>

                  <View style={styles.footer}>
                    <Text style={styles.footerText}>Didn't receive the code? </Text>
                    <TouchableOpacity onPress={handleResendCode} disabled={countdown > 0 || isResending}>
                      <Text style={[styles.linkText, (countdown > 0 || isResending) && { opacity: 0.5 }]}>
                        {countdown > 0 ? `Resend in ${countdown}s` : isResending ? "Sending..." : "Resend Code"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
          </LinearGradient>
        </AuthKeyboardAwareScrollView>
      </View>
    </View>
  );
};

export default ResetPassword;
