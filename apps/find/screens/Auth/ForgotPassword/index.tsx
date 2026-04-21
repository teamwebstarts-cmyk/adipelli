import React, { useState, useRef } from "react";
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
import { userService } from "../../../services";
import Toast, { ToastType } from "../../../components/Toast";
import CountryCodePicker, { CountryCode, COUNTRY_CODES } from "../../../components/CountryCodePicker";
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

  const [step, setStep] = useState<"contact" | "reset">("contact");
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(COUNTRY_CODES[0]);
  const [phone, setPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);

  const [contactFocused, setContactFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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

  const otpRefs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];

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
    if (!phone.trim()) return showFeedback("error", "Please enter your phone number");

    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) return showFeedback("error", "Please enter a valid mobile number (at least 10 digits)");

    const phoneValue = `${selectedCountry.dialCode}${digits}`;

    setIsLoading(true);
    try {
      await userService.sendForgotPasswordCode(phoneValue);
      setStep("reset");
      showFeedback("success", "Verification code sent!");
    } catch (e: any) {
      showFeedback("error", getErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    const otpCode = otp.join("");
    if (otpCode.length !== 6) return showFeedback("error", "Enter full 6-digit code");
    if (!newPassword) return showFeedback("error", "Enter new password");
    if (newPassword.length < 6) return showFeedback("error", "Password must be at least 6 characters");
    if (newPassword !== confirmPassword) return showFeedback("error", "Passwords do not match");

    const phoneValue = `${selectedCountry.dialCode}${phone.replace(/\D/g, "")}`;

    setIsLoading(true);
    try {
      await userService.resetPassword({ phone: phoneValue, otp: otpCode, newPassword });
      showFeedback("success", "Password updated! Please sign in.");
      navigation.navigate("sign-in");
    } catch (e: any) {
      showFeedback("error", getErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  };

  const maskPhone = (value: string) => {
    const digits = value.replace(/\D/g, "");
    if (digits.length <= 4) return value;
    return "***" + digits.slice(-4);
  };

  const handleOtpChange = (value: string, index: number) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);
      if (value && index < 5) otpRefs[index + 1].current?.focus();
    }
  };

  const handleOtpKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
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
              onPress={() => (step === "contact" ? navigation.goBack() : setStep("contact"))}
              activeOpacity={0.85}
            >
              <Ionicons name="arrow-back" size={22} color={AUTH_FOCUS} />
            </TouchableOpacity>

            <View style={styles.screenInner}>
              <View style={styles.headerContent}>
                <View style={styles.logoCircle}>
                  <View style={styles.logoInner}>
                    <Ionicons
                      name={step === "contact" ? "key" : "lock-open"}
                      size={40}
                      color={AUTH_FOCUS}
                    />
                  </View>
                </View>
                <Text style={styles.headerTitle}>
                  {step === "contact" ? "Forgot password" : "Create new password"}
                </Text>
                <Text style={styles.headerSubtitle}>
                  {step === "contact"
                    ? "Enter your phone number and we'll send a verification code"
                    : "Enter the code and choose a new password"}
                </Text>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.formCard}>
                  {step === "contact" ? (
                    <View
                      style={[
                        styles.inputWrapper,
                        contactFocused && styles.inputFocused,
                        { marginTop: 4 },
                      ]}
                    >
                      <View style={styles.phoneInputRow}>
                        <CountryCodePicker
                          selectedCountry={selectedCountry}
                          onSelect={setSelectedCountry}
                        />
                        <TextInput
                          style={styles.input}
                          placeholder="Phone number"
                          placeholderTextColor={AUTH_ICON_MUTED}
                          value={phone}
                          onChangeText={setPhone}
                          onFocus={() => setContactFocused(true)}
                          onBlur={() => setContactFocused(false)}
                          keyboardType="phone-pad"
                          autoCapitalize="none"
                        />
                      </View>
                    </View>
                  ) : (
                    <>
                      <Text style={styles.codeSentTo}>
                        Code sent to {maskPhone(`${selectedCountry.dialCode}${phone.replace(/\D/g, "")}`)}
                      </Text>
                      <View style={styles.forgotOtpContainer}>
                        {otp.map((digit, index) => (
                          <TextInput
                            key={index}
                            ref={otpRefs[index]}
                            style={[
                              styles.forgotOtpInput,
                              digit ? styles.forgotOtpInputFilled : undefined,
                            ]}
                            value={digit}
                            onChangeText={(v) => handleOtpChange(v, index)}
                            onKeyPress={(e) => handleOtpKeyPress(e, index)}
                            keyboardType="number-pad"
                            maxLength={1}
                          />
                        ))}
                      </View>

                      <View
                        style={[
                          styles.inputWrapper,
                          passwordFocused && styles.inputFocused,
                          { marginTop: 8 },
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
                          placeholder="New password"
                          placeholderTextColor={AUTH_ICON_MUTED}
                          value={newPassword}
                          onChangeText={setNewPassword}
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
                        style={[
                          styles.inputWrapper,
                          confirmPasswordFocused && styles.inputFocused,
                          { marginTop: 12 },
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
                          placeholder="Confirm password"
                          placeholderTextColor={AUTH_ICON_MUTED}
                          value={confirmPassword}
                          onChangeText={setConfirmPassword}
                          onFocus={() => setConfirmPasswordFocused(true)}
                          onBlur={() => setConfirmPasswordFocused(false)}
                          secureTextEntry={!showPassword}
                        />
                      </View>
                    </>
                  )}

                  <TouchableOpacity
                    style={[styles.primaryButton, isLoading && styles.buttonDisabled]}
                    onPress={step === "contact" ? handleSendCode : handleUpdatePassword}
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
                          {step === "contact" ? "Send Code" : "Update Password"}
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
