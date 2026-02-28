"use client";
import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { userService } from "../../../services";
import Toast, { ToastType } from "../../../components/Toast";

type ContactType = 'email' | 'phone';

const ForgotScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [step, setStep] = useState<'contact' | 'reset'>('contact');
  const [contactType, setContactType] = useState<ContactType>('email');
  const [contact, setContact] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);

  const [contactFocused, setContactFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);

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
    useRef<TextInput>(null), useRef<TextInput>(null),
    useRef<TextInput>(null), useRef<TextInput>(null),
    useRef<TextInput>(null), useRef<TextInput>(null)
  ];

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
        return "Service temporarily unavailable. Please try again in a moment.";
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

  const handleSendCode = async () => {
    const label = contactType === 'email' ? "email" : "phone number";
    if (!contact.trim()) return showFeedback('error', `Please enter your ${label}`);

    setIsLoading(true);
    try {
      await userService.sendForgotPasswordCode(contact.trim(), contactType);
      setStep('reset');
      showFeedback('success', "Verification code sent!");
    } catch (e: any) {
      const errorMsg = getErrorMessage(e);
      showFeedback('error', errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    const otpCode = otp.join("");
    if (otpCode.length !== 6) return showFeedback('error', "Enter full 6-digit code");
    if (!newPassword) return showFeedback('error', "Enter new password");
    if (newPassword.length < 6) return showFeedback('error', "Password must be at least 6 characters");
    if (newPassword !== confirmPassword) return showFeedback('error', "Passwords do not match");

    setIsLoading(true);
    try {
      const payload = contactType === 'email'
        ? { email: contact.trim(), otp: otpCode, newPassword }
        : { phone: contact.trim(), otp: otpCode, newPassword };
      await userService.resetPassword(payload);
      showFeedback('success', "Password updated! Please sign in.");
      navigation.navigate("sign-in");
    } catch (e: any) {
      const errorMsg = getErrorMessage(e);
      showFeedback('error', errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const maskContact = (value: string) => {
    if (contactType === 'email') return value;
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 4) return value;
    return '***' + digits.slice(-4);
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
    <View style={styles.flex1}>
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
        duration={toast.type === 'error' ? 4000 : 3000}
      />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
      <LinearGradient
        colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        <View style={styles.decorationContainer}>
          <View style={[styles.circle, styles.circle1]} />
          <View style={[styles.circle, styles.circle2]} />
          <View style={[styles.circle, styles.circle3]} />
        </View>

        <TouchableOpacity
          style={styles.backButtonHeader}
          onPress={() => step === 'contact' ? navigation.goBack() : setStep('contact')}
        >
          <Ionicons name="arrow-back" size={22} color="#8B5CF6" />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <View style={styles.logoCircle}>
            <View style={styles.logoInner}>
              <Ionicons name={step === 'contact' ? "key" : "lock-open"} size={40} color="#8B5CF6" />
            </View>
          </View>
          <Text style={styles.headerTitle}>{step === 'contact' ? "Reset Password" : "New Password"}</Text>
          <Text style={styles.headerSubtitle}>
            {step === 'contact' ? "Enter your email or phone to get a code" : "Verify code and set new password"}
          </Text>
        </View>
      </LinearGradient>

      <View style={styles.formContainer}>
        <View style={styles.formCard}>

          {step === 'contact' ? (
            <>
              <View style={styles.contactTypeRow}>
                <TouchableOpacity
                  style={[styles.contactTypeTab, contactType === 'email' && styles.contactTypeTabActive]}
                  onPress={() => setContactType('email')}
                >
                  <Ionicons name="mail-outline" size={18} color={contactType === 'email' ? "#fff" : "#64748b"} />
                  <Text style={[styles.contactTypeText, contactType === 'email' && styles.contactTypeTextActive]}>Email</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.contactTypeTab, contactType === 'phone' && styles.contactTypeTabActive]}
                  onPress={() => setContactType('phone')}
                >
                  <Ionicons name="call-outline" size={18} color={contactType === 'phone' ? "#fff" : "#64748b"} />
                  <Text style={[styles.contactTypeText, contactType === 'phone' && styles.contactTypeTextActive]}>Phone</Text>
                </TouchableOpacity>
              </View>
              <View style={[styles.inputWrapper, contactFocused && styles.inputFocused, { marginTop: 16 }]}>
                <View style={styles.inputIconContainer}>
                  <Ionicons
                    name={contactType === 'email' ? "mail-outline" : "call-outline"}
                    size={20}
                    color={contactFocused ? "#8B5CF6" : "#94a3b8"}
                  />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder={contactType === 'email' ? "Email" : "Phone number"}
                  placeholderTextColor="#94a3b8"
                  value={contact}
                  onChangeText={setContact}
                  onFocus={() => setContactFocused(true)}
                  onBlur={() => setContactFocused(false)}
                  keyboardType={contactType === 'email' ? "email-address" : "phone-pad"}
                  autoCapitalize="none"
                />
              </View>
            </>
          ) : (
            <>
              <Text style={{ textAlign: 'center', marginBottom: 15, color: '#64748b' }}>Code sent to {maskContact(contact)}</Text>
              <View style={styles.otpContainer}>
                {otp.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={otpRefs[index]}
                    style={[styles.otpInput, digit && styles.otpInputFilled]}
                    value={digit}
                    onChangeText={(value) => handleOtpChange(value, index)}
                    onKeyPress={(e) => handleOtpKeyPress(e, index)}
                    keyboardType="number-pad"
                    maxLength={1}
                  />
                ))}
              </View>

              <View style={[styles.inputWrapper, passwordFocused && styles.inputFocused, { marginTop: 20 }]}>
                <View style={styles.inputIconContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color={passwordFocused ? "#8B5CF6" : "#94a3b8"} />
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
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                  <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color="#94a3b8" />
                </TouchableOpacity>
              </View>

              <View style={[styles.inputWrapper, confirmPasswordFocused && styles.inputFocused, { marginTop: 12 }]}>
                <View style={styles.inputIconContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color={confirmPasswordFocused ? "#8B5CF6" : "#94a3b8"} />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Confirm Password"
                  placeholderTextColor="#94a3b8"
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
            onPress={step === 'contact' ? handleSendCode : handleResetPassword}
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
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>{step === 'contact' ? "Send Code" : "Reset Password"}</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Remember password? </Text>
            <TouchableOpacity onPress={() => navigation.navigate("sign-in")}>
              <Text style={styles.linkText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
    </View>
  );
};

export default ForgotScreen;

// 🔥 STYLES (Adding OTP styles dynamically or reused)
const styles = StyleSheet.create({
  flex1: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  gradientHeader: {
    paddingVertical: 60,
    alignItems: "center",
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    position: "relative",
  },
  decorationContainer: { position: "absolute", width: "100%", height: "100%" },
  circle: { position: "absolute", width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(255,255,255,0.1)" },
  circle1: { top: -40, left: -40 },
  circle2: { bottom: -50, right: -30 },
  circle3: { top: 150, right: -20 },
  backButtonHeader: { position: "absolute", top: 40, left: 20, padding: 5, zIndex: 10 },
  headerContent: { alignItems: "center" },
  logoCircle: { width: 80, height: 80, backgroundColor: "#fff", borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 15 },
  logoInner: { width: 60, height: 60, backgroundColor: "#fff", borderRadius: 30, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 28, color: "#fff", fontWeight: "bold" },
  headerSubtitle: { fontSize: 16, color: "#f3e8ff", marginTop: 4 },
  formContainer: { padding: 20, marginTop: 20 },
  formCard: { backgroundColor: "#fff", padding: 20, borderRadius: 20, elevation: 4 },
  contactTypeRow: { flexDirection: "row", gap: 10, marginBottom: 4 },
  contactTypeTab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 12, backgroundColor: "#f1f5f9" },
  contactTypeTabActive: { backgroundColor: "#8B5CF6" },
  contactTypeText: { fontSize: 15, color: "#64748b", fontWeight: "500" },
  contactTypeTextActive: { color: "#fff" },
  inputWrapper: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#d1d5db", borderRadius: 12, paddingHorizontal: 10, marginBottom: 18 },
  inputFocused: { borderColor: "#8B5CF6" },
  inputIconContainer: { paddingRight: 8 },
  input: { flex: 1, height: 45, fontSize: 15 },
  eyeIcon: { padding: 5 },
  primaryButton: { marginBottom: 20 },
  buttonDisabled: { opacity: 0.7 },
  gradientButton: { paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  primaryButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 10 },
  footerText: { color: "#6b7280" },
  linkText: { color: "#7C3AED", fontWeight: "bold" },

  // OTP Styles
  otpContainer: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20, gap: 5 },
  otpInput: { width: 45, height: 50, borderWidth: 1, borderColor: "#e2e8f0", borderRadius: 12, textAlign: "center", fontSize: 20, fontWeight: "bold", backgroundColor: "#f8fafc", color: "#1e293b" },
  otpInputFilled: { borderColor: "#8B5CF6", backgroundColor: "#f3e8ff" },
});
