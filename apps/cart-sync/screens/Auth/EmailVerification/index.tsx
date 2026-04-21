import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  StatusBar,
  ActivityIndicator,
  Keyboard,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { userService } from "../../../services";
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
import { useFeedback } from "../../../components/FeedbackSystem";

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type EmailVerificationRouteProp = RouteProp<RootStackParamList, "email-verification">;

const OTP_LENGTH = 6;

const EmailVerification = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<EmailVerificationRouteProp>();
  const feedback = useFeedback();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const submittingRef = useRef(false);

  const email = route.params?.email || "";
  const [otp, setOtp] = useState<string[]>(() => Array(OTP_LENGTH).fill(""));
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const otpRefs = useRef<(TextInput | null)[]>(Array(OTP_LENGTH).fill(null));

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const verifyWithCode = useCallback(
    async (code: string) => {
      const otpString = code.replace(/\D/g, "").slice(0, OTP_LENGTH);
      if (otpString.length !== OTP_LENGTH) {
        return;
      }
      if (!email) {
        feedback.error("Email is required");
        return;
      }
      if (submittingRef.current) {
        return;
      }
      submittingRef.current = true;
      setIsLoading(true);
      try {
        await userService.verifyEmail(email, otpString);
        feedback.success("Email verified successfully!");
        Keyboard.dismiss();
        setTimeout(() => {
          navigation.navigate("sign-up", { emailVerified: true, email } as any);
        }, 500);
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message || err?.message || "Invalid verification code";
        feedback.error(errorMessage);
        setOtp(Array(OTP_LENGTH).fill(""));
        otpRefs.current[0]?.focus();
      } finally {
        setIsLoading(false);
        submittingRef.current = false;
      }
    },
    [email, feedback, navigation],
  );

  // When all 6 digits are set (typing or paste), submit once. Effect + cleanup
  // behaves correctly with React Strict Mode (dev) unlike side effects in setState.
  useEffect(() => {
    const code = otp.join("");
    if (code.length !== OTP_LENGTH) {
      return;
    }
    const t = setTimeout(() => {
      void verifyWithCode(code);
    }, 150);
    return () => clearTimeout(t);
  }, [otp, verifyWithCode]);

  const handleOtpChange = (index: number, value: string) => {
    const digitsOnly = value.replace(/\D/g, "");

    // Paste, SMS autofill, or multi-digit in one field — fill from the start
    if (digitsOnly.length > 1) {
      const next = Array.from({ length: OTP_LENGTH }, (_, i) => digitsOnly[i] ?? "");
      setOtp(next);
      const lastIdx = Math.min(Math.max(digitsOnly.length - 1, 0), OTP_LENGTH - 1);
      requestAnimationFrame(() => {
        otpRefs.current[lastIdx]?.focus();
      });
      return;
    }

    if (value.length > 0 && digitsOnly.length === 0) {
      return;
    }

    setOtp((prev) => {
      const next = [...prev];
      next[index] = digitsOnly.slice(-1);
      return next;
    });

    if (digitsOnly && index < OTP_LENGTH - 1) {
      requestAnimationFrame(() => {
        otpRefs.current[index + 1]?.focus();
      });
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyPress = () => {
    void verifyWithCode(otp.join(""));
  };

  const handleResendCode = async () => {
    if (countdown > 0 || !email) {
      return;
    }

    setIsResending(true);
    try {
      await userService.sendVerificationCode(email);
      feedback.success("Verification code sent to your email");
      setCountdown(60);
      setOtp(Array(OTP_LENGTH).fill(""));
      otpRefs.current[0]?.focus();
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message || err?.message || "Failed to send verification code";
      feedback.error(errorMessage);
    } finally {
      setIsResending(false);
    }
  };

  const smsOtpProps =
    Platform.OS === "ios"
      ? { textContentType: "oneTimeCode" as const }
      : { autoComplete: "sms-otp" as const };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#E8F8F0" />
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
                    <Ionicons name="shield-checkmark" size={38} color={AUTH_FOCUS} />
                  </View>
                </View>
                <Text style={styles.headerTitle}>Verify your email</Text>
                <Text style={styles.headerSubtitle}>We sent a 6-digit code to</Text>
                {!!email && (
                  <View style={styles.emailContainer}>
                    <Ionicons name="mail-outline" size={18} color={AUTH_FOCUS} />
                    <Text style={styles.emailHighlight} numberOfLines={2}>
                      {email}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.formContainer}>
                <View style={styles.formCard}>
                  <View style={styles.otpFormContainer}>
                    <Text style={styles.otpDescription}>
                      Enter the code below. You can paste the full code from your email or SMS into
                      the first box.
                    </Text>

                    <View
                      style={styles.otpContainer}
                      accessibilityRole="none"
                      accessibilityLabel="Verification code, 6 digits"
                    >
                      {otp.map((digit, index) => (
                        <View key={index} style={styles.otpInputWrapper}>
                          <View
                            style={[
                              styles.otpInputContainer,
                              digit ? styles.otpInputContainerFilled : null,
                            ]}
                          >
                            <TextInput
                              ref={(el) => {
                                otpRefs.current[index] = el;
                              }}
                              style={styles.otpInput}
                              value={digit}
                              onChangeText={(v) => handleOtpChange(index, v)}
                              onKeyPress={({ nativeEvent }) =>
                                handleKeyPress(index, nativeEvent.key)
                              }
                              keyboardType="number-pad"
                              maxLength={index === 0 ? 32 : 1}
                              selectTextOnFocus
                              autoFocus={index === 0}
                              editable={!isLoading}
                              accessibilityLabel={`Digit ${index + 1} of ${OTP_LENGTH}`}
                              {...(index === 0 ? smsOtpProps : {})}
                            />
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, styles.verifyButton, isLoading && styles.buttonDisabled]}
                    onPress={handleVerifyPress}
                    activeOpacity={0.9}
                    disabled={isLoading || otp.join("").length !== OTP_LENGTH}
                    accessibilityRole="button"
                    accessibilityLabel="Verify email"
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
                          <Ionicons
                            name="checkmark-circle"
                            size={22}
                            color="#FFFFFF"
                            style={styles.buttonIcon}
                          />
                          <Text style={styles.primaryButtonText}>Verify & continue</Text>
                        </>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>

                  <View style={styles.resendSection}>
                    <View style={styles.resendContainer}>
                      <Ionicons name="mail-outline" size={16} color={AUTH_ICON_MUTED} />
                      <Text style={styles.footerText}>Did not receive the code? </Text>
                      {countdown > 0 ? (
                        <View style={styles.timerContainer}>
                          <Ionicons name="time-outline" size={16} color={AUTH_ICON_MUTED} />
                          <Text style={styles.timerText}>Resend in {countdown}s</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          onPress={handleResendCode}
                          disabled={isResending}
                          activeOpacity={0.7}
                          accessibilityRole="button"
                          accessibilityLabel="Resend verification code"
                        >
                          {isResending ? (
                            <ActivityIndicator size="small" color={AUTH_FOCUS} />
                          ) : (
                            <View style={styles.resendButton}>
                              <Ionicons name="refresh" size={16} color={AUTH_FOCUS} />
                              <Text style={styles.resendLinkText}> Resend code</Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      )}
                    </View>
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

export default EmailVerification;
