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
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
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
type VerifyOtpRouteProp = RouteProp<RootStackParamList, "verify-otp">;

export default function VerifyOtp() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<VerifyOtpRouteProp>();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const email = route.params?.email?.trim().toLowerCase() ?? "";
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: "", type: "info" });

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
      const t = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [countdown]);

  const showFeedback = (type: "success" | "error", message: string) => {
    setToast({ visible: true, message, type: type === "success" ? "success" : "error" });
  };
  const hideToast = () => setToast((prev) => ({ ...prev, visible: false }));

  const handleOtpChange = (index: number, value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    if (digitsOnly.length > 1) {
      const next = Array.from({ length: 6 }, (_, i) => digitsOnly[i] ?? "");
      setOtp(next);
      const last = Math.min(Math.max(digitsOnly.length - 1, 0), 5);
      requestAnimationFrame(() => otpRefs[last].current?.focus());
      return;
    }
    if (value && !/^\d+$/.test(digitsOnly)) return;
    const newOtp = [...otp];
    newOtp[index] = digitsOnly.slice(-1);
    setOtp(newOtp);
    if (digitsOnly && index < 5) otpRefs[index + 1].current?.focus();
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  const handleResendCode = async () => {
    if (countdown > 0 || !email || isResending) return;
    setIsResending(true);
    try {
      await passwordResetService.sendOTP({ email, username: email });
      showFeedback("success", "Verification code sent to your email");
      setCountdown(60);
      setOtp(["", "", "", "", "", ""]);
      otpRefs[0].current?.focus();
    } catch (err: any) {
      showFeedback("error", err?.response?.data?.message || err?.message || "Failed to send code");
    } finally {
      setIsResending(false);
    }
  };

  const handleVerify = () => {
    const code = otp.join("");
    if (code.length !== 6) {
      showFeedback("error", "Please enter the complete 6-digit code");
      return;
    }
    if (!email) {
      showFeedback("error", "Email is required");
      return;
    }
    navigation.navigate("create-new-password", { email, otp: code });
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
                <Text style={styles.headerTitle}>Verify OTP</Text>
                <Text style={styles.headerSubtitle}>Enter the 6-digit code sent to</Text>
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
                            onChangeText={(v) => handleOtpChange(index, v)}
                            onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
                            keyboardType="number-pad"
                            maxLength={index === 0 ? 32 : 1}
                            selectTextOnFocus
                            autoFocus={index === 0}
                          />
                        </View>
                      </View>
                    ))}
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, { marginTop: 20 }]}
                    onPress={handleVerify}
                    activeOpacity={0.9}
                  >
                    <LinearGradient
                      colors={[...PRIMARY_CTA_GRADIENT]}
                      locations={[...PRIMARY_CTA_LOCATIONS]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={styles.gradientButton}
                    >
                      <Text style={styles.primaryButtonText}>Continue</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <View style={styles.footer}>
                    <Text style={styles.footerText}>Didn&apos;t receive the code? </Text>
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
}
