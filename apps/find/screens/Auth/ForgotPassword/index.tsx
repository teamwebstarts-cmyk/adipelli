"use client";
import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { userService } from "../../../services";
import Toast, { ToastType } from "../../../components/Toast";
import CountryCodePicker, { CountryCode, COUNTRY_CODES } from "../../../components/CountryCodePicker";
import { styles as sharedStyles } from "../styles";

type ContactType = "email" | "phone";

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
            sharedStyles.decorCircle,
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

const ForgotScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [step, setStep] = useState<"contact" | "reset">("contact");
  const [contactType, setContactType] = useState<ContactType>("email");
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(COUNTRY_CODES[0]);
  const [contact, setContact] = useState("");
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
    const label = contactType === "email" ? "email" : "phone number";
    if (!contact.trim()) return showFeedback("error", `Please enter your ${label}`);

    if (contactType === "phone") {
      const digits = contact.replace(/\D/g, "");
      if (digits.length < 10) return showFeedback("error", "Please enter a valid mobile number (at least 10 digits)");
    }

    const contactValue = contactType === "phone"
      ? `${selectedCountry.dialCode}${contact.replace(/\D/g, "")}`
      : contact.trim();

    setIsLoading(true);
    try {
      await userService.sendForgotPasswordCode(contactValue, contactType);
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

    const contactValue = contactType === "phone"
      ? `${selectedCountry.dialCode}${contact.replace(/\D/g, "")}`
      : contact.trim();

    setIsLoading(true);
    try {
      const payload =
        contactType === "email"
          ? { email: contactValue, otp: otpCode, newPassword }
          : { phone: contactValue, otp: otpCode, newPassword };
      await userService.resetPassword(payload);
      showFeedback("success", "Password updated! Please sign in.");
      navigation.navigate("sign-in");
    } catch (e: any) {
      showFeedback("error", getErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  };

  const maskContact = (value: string) => {
    if (contactType === "email") return value;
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
    <View style={sharedStyles.flex1}>
      <StatusBar barStyle="light-content" backgroundColor="#061a10" />
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
        duration={toast.type === "error" ? 4000 : 3000}
      />
      <ScrollView
        contentContainerStyle={sharedStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <LinearGradient
          colors={['#061a10', '#0a3328', '#0d5547']}
          locations={[0, 0.45, 1]}
          start={{ x: 0.4, y: 0 }}
          end={{ x: 0.6, y: 1 }}
          style={sharedStyles.gradientHeader}
        >
          <StaticDecoration />
          <TouchableOpacity
            style={sharedStyles.backButtonHeader}
            onPress={() => (step === "contact" ? navigation.goBack() : setStep("contact"))}
          >
            <Ionicons name="arrow-back" size={22} color="#166534" />
          </TouchableOpacity>

          <View style={sharedStyles.headerContent}>
            <View style={sharedStyles.logoCircle}>
              <View style={sharedStyles.logoInner}>
                <Ionicons
                  name={step === "contact" ? "key" : "lock-open"}
                  size={40}
                  color="#166534"
                />
              </View>
            </View>
            <Text style={sharedStyles.headerTitle}>
              {step === "contact" ? "Forgot Password" : "Create New Password"}
            </Text>
            <Text style={sharedStyles.headerSubtitle}>
              {step === "contact"
                ? "Enter your email or phone to get a verification code"
                : "Enter the code and choose a new password"}
            </Text>
          </View>
        </LinearGradient>

        <View style={sharedStyles.formContainer}>
          <View style={sharedStyles.formCard}>
            {step === "contact" ? (
              <>
                <View style={sharedStyles.contactTypeRow}>
                  <TouchableOpacity
                    style={[
                      sharedStyles.contactTypeTab,
                      contactType === "email" && sharedStyles.contactTypeTabActive,
                    ]}
                    onPress={() => setContactType("email")}
                  >
                    <Ionicons
                      name="mail-outline"
                      size={20}
                      color={contactType === "email" ? "#fff" : "#64748b"}
                    />
                    <Text
                      style={[
                        sharedStyles.contactTypeText,
                        contactType === "email" && sharedStyles.contactTypeTextActive,
                      ]}
                    >
                      Email
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      sharedStyles.contactTypeTab,
                      contactType === "phone" && sharedStyles.contactTypeTabActive,
                    ]}
                    onPress={() => setContactType("phone")}
                  >
                    <Ionicons
                      name="call-outline"
                      size={20}
                      color={contactType === "phone" ? "#fff" : "#64748b"}
                    />
                    <Text
                      style={[
                        sharedStyles.contactTypeText,
                        contactType === "phone" && sharedStyles.contactTypeTextActive,
                      ]}
                    >
                      Phone
                    </Text>
                  </TouchableOpacity>
                </View>
                <View
                  style={[
                    sharedStyles.inputWrapper,
                    contactFocused && sharedStyles.inputFocused,
                    { marginTop: 16 },
                  ]}
                >
                  {contactType === "phone" ? (
                    <View style={sharedStyles.phoneInputRow}>
                      <CountryCodePicker
                        selectedCountry={selectedCountry}
                        onSelect={setSelectedCountry}
                      />
                      <TextInput
                        style={sharedStyles.input}
                        placeholder="Phone number"
                        placeholderTextColor="#94a3b8"
                        value={contact}
                        onChangeText={setContact}
                        onFocus={() => setContactFocused(true)}
                        onBlur={() => setContactFocused(false)}
                        keyboardType="phone-pad"
                        autoCapitalize="none"
                      />
                    </View>
                  ) : (
                    <>
                      <View style={sharedStyles.inputIconContainer}>
                        <Ionicons
                          name="mail-outline"
                          size={20}
                          color={contactFocused ? "#166534" : "#94a3b8"}
                        />
                      </View>
                      <TextInput
                        style={sharedStyles.input}
                        placeholder="Email address"
                      placeholderTextColor="#94a3b8"
                      value={contact}
                      onChangeText={setContact}
                      onFocus={() => setContactFocused(true)}
                      onBlur={() => setContactFocused(false)}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                    </>
                  )}
                </View>
              </>
            ) : (
              <>
                <Text style={sharedStyles.codeSentTo}>
                  Code sent to {maskContact(contact)}
                </Text>
                <View style={sharedStyles.forgotOtpContainer}>
                  {otp.map((digit, index) => (
                    <TextInput
                      key={index}
                      ref={otpRefs[index]}
                      style={[
                        sharedStyles.forgotOtpInput,
                        digit && sharedStyles.forgotOtpInputFilled,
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
                    sharedStyles.inputWrapper,
                    passwordFocused && sharedStyles.inputFocused,
                    { marginTop: 8 },
                  ]}
                >
                  <View style={sharedStyles.inputIconContainer}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={20}
                      color={passwordFocused ? "#166534" : "#94a3b8"}
                    />
                  </View>
                  <TextInput
                    style={sharedStyles.input}
                    placeholder="New password"
                    placeholderTextColor="#94a3b8"
                    value={newPassword}
                    onChangeText={setNewPassword}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={sharedStyles.eyeIcon}
                  >
                    <Ionicons
                      name={showPassword ? "eye-outline" : "eye-off-outline"}
                      size={20}
                      color="#94a3b8"
                    />
                  </TouchableOpacity>
                </View>

                <View
                  style={[
                    sharedStyles.inputWrapper,
                    confirmPasswordFocused && sharedStyles.inputFocused,
                    { marginTop: 12 },
                  ]}
                >
                  <View style={sharedStyles.inputIconContainer}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={20}
                      color={confirmPasswordFocused ? "#166534" : "#94a3b8"}
                    />
                  </View>
                  <TextInput
                    style={sharedStyles.input}
                    placeholder="Confirm password"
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
              style={[sharedStyles.primaryButton, sharedStyles.gradientButton, { backgroundColor: '#166534' }, isLoading && sharedStyles.buttonDisabled]}
              onPress={step === "contact" ? handleSendCode : handleUpdatePassword}
              activeOpacity={0.9}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={sharedStyles.primaryButtonText}>
                  {step === "contact" ? "Send Code" : "Update Password"}
                </Text>
              )}
            </TouchableOpacity>

            <View style={sharedStyles.footer}>
              <Text style={sharedStyles.footerText}>Remember your password? </Text>
              <TouchableOpacity onPress={() => navigation.navigate("sign-in")}>
                <Text style={sharedStyles.linkText}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default ForgotScreen;
