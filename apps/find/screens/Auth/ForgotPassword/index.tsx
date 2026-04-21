import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast, { ToastType } from "../../../components/Toast";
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

const ForgotScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const [email, setEmail] = useState("");

  const [contactFocused, setContactFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({
    visible: false,
    message: "",
    type: "info",
  });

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

  const getErrorMessage = (error: any): string => {
    if (!error) return "Something went wrong. Please try again.";
    const responseMessage = error?.response?.data?.message;
    if (responseMessage) return responseMessage;
    if (error?.message) {
      if (error.message.includes("404") || error.message.includes("Not Found"))
        return "Service temporarily unavailable. Please try again in a moment.";
      if (error.message.includes("Network Error") || error.message.includes("network"))
        return "No internet connection. Please check your network and try again.";
      if (error.message.includes("timeout")) return "Request timed out. Please try again.";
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

  const handleSendCode = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return showFeedback("error", "Please enter your email address");
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) return showFeedback("error", "Please enter a valid email address");

    setIsLoading(true);
    try {
      await passwordResetService.sendOTP({
        email: normalizedEmail,
        username: normalizedEmail,
      });
      showFeedback("success", "Verification code sent to your email");
      setTimeout(() => {
        navigation.navigate("reset-password", { email: normalizedEmail });
      }, 500);
    } catch (e: any) {
      showFeedback("error", getErrorMessage(e));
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
            <TouchableOpacity
              style={[styles.backButtonHeader, { top: Math.max(48, insets.top + 4) }]}
              onPress={() => navigation.goBack()}
              activeOpacity={0.85}
            >
              <Ionicons name="arrow-back" size={22} color={AUTH_FOCUS} />
            </TouchableOpacity>

            <View style={styles.screenInner}>
              <View style={styles.headerContent}>
                <View style={styles.logoCircle}>
                  <View style={styles.logoInner}>
                    <Ionicons
                      name="key"
                      size={40}
                      color={AUTH_FOCUS}
                    />
                  </View>
                </View>
                <Text style={styles.headerTitle}>
                  Forgot password
                </Text>
                <Text style={styles.headerSubtitle}>
                  Enter your email and we will send a reset code
                </Text>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.formCard}>
                  <View
                    style={[
                      styles.inputWrapper,
                      contactFocused && styles.inputFocused,
                      { marginTop: 4 },
                    ]}
                  >
                    <View style={styles.inputIconContainer}>
                      <Ionicons
                        name="mail-outline"
                        size={20}
                        color={contactFocused ? AUTH_FOCUS : AUTH_ICON_MUTED}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Email"
                      placeholderTextColor={AUTH_ICON_MUTED}
                      value={email}
                      onChangeText={setEmail}
                      onFocus={() => setContactFocused(true)}
                      onBlur={() => setContactFocused(false)}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, isLoading && styles.buttonDisabled]}
                    onPress={handleSendCode}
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
                        <Text style={styles.primaryButtonText}>
                          Send Code
                        </Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>

                  <View style={styles.footer}>
                    <Text style={styles.footerText}>Remember your password? </Text>
                    <TouchableOpacity onPress={() => navigation.navigate("sign-in")}>
                      <Text style={styles.linkText}>Sign In</Text>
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

export default ForgotScreen;
