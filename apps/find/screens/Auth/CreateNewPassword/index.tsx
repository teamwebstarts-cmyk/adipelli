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
type CreateNewPasswordRouteProp = RouteProp<RootStackParamList, "create-new-password">;

export default function CreateNewPassword() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<CreateNewPasswordRouteProp>();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const email = route.params?.email?.trim().toLowerCase() ?? "";
  const otp = route.params?.otp ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: ToastType;
  }>({ visible: false, message: "", type: "info" });

  const showFeedback = (type: "success" | "error", message: string) => {
    setToast({ visible: true, message, type: type === "success" ? "success" : "error" });
  };
  const hideToast = () => setToast((prev) => ({ ...prev, visible: false }));

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      showFeedback("error", "Password must be at least 6 characters long");
      return;
    }
    if (newPassword !== confirmPassword) {
      showFeedback("error", "Passwords do not match");
      return;
    }
    if (!email || !otp || otp.length !== 6) {
      showFeedback("error", "Invalid reset session. Start over from forgot password.");
      return;
    }

    setIsLoading(true);
    try {
      await passwordResetService.resetPassword({
        email,
        username: email,
        otp,
        newPassword,
      });
      showFeedback("success", "Password reset successfully!");
      setTimeout(() => navigation.navigate("sign-in"), 1000);
    } catch (err: any) {
      showFeedback("error", err?.response?.data?.message || err?.message || "Failed to reset password");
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
                <Text style={styles.headerTitle}>Create New Password</Text>
                <Text style={styles.headerSubtitle}>Choose a new password for your account</Text>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.formCard}>
                  <View
                    style={[styles.inputWrapper, passwordFocused && styles.inputFocused, { marginTop: 0 }]}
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
                        <Text style={styles.primaryButtonText}>Reset Password</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </LinearGradient>
        </AuthKeyboardAwareScrollView>
      </View>
    </View>
  );
}
