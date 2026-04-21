import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  StatusBar,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { passwordResetService } from "../../../services";
import { useFeedback } from "../../../components/FeedbackSystem";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const ForgetPassword = () => {
  const [email, setEmail] = useState("");
  const [emailFocused, setEmailFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation<NavProp>();
  const feedback = useFeedback();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const handleSendCode = async () => {
    if (!email || !email.trim()) {
      feedback.error("Please enter your email address");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      feedback.error("Please enter a valid email address");
      return;
    }

    setIsLoading(true);
    try {
      await passwordResetService.sendOTP({
        email: email.trim().toLowerCase(),
        username: email.trim().toLowerCase(),
      });

      feedback.success("Verification code sent to your email");

      setTimeout(() => {
        (navigation as any).navigate("reset-password", { email: email.trim().toLowerCase() });
      }, 500);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || "Failed to send verification code";
      feedback.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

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
                    <Ionicons name="key" size={40} color={AUTH_FOCUS} />
                  </View>
                </View>
                <Text style={styles.headerTitle}>Forgot password</Text>
                <Text style={styles.headerSubtitle}>Enter your email and we will send a reset code</Text>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.formCard}>
                  <View
                    style={[styles.inputWrapper, emailFocused && styles.inputFocused]}
                  >
                    <View style={styles.inputIconContainer}>
                      <Ionicons
                        name="mail-outline"
                        size={20}
                        color={emailFocused ? AUTH_FOCUS : AUTH_ICON_MUTED}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Email"
                      placeholderTextColor={AUTH_ICON_MUTED}
                      value={email}
                      onChangeText={setEmail}
                      onFocus={() => setEmailFocused(true)}
                      onBlur={() => setEmailFocused(false)}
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
                        <Text style={styles.primaryButtonText}>Send Code</Text>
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
            </View>
          </LinearGradient>
        </AuthKeyboardAwareScrollView>
      </View>
    </View>
  );
};

export default ForgetPassword;
