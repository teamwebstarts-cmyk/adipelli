import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Platform,
  useWindowDimensions,
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { passwordResetService } from "../../../services";
import { styles } from "../styles";
import AuthLayout, { u } from "../AuthLayout";
import {
  AUTH_FIGMA,
  AuthFieldRow,
  EyeToggle,
  FIGMA_W,
  figmaAuthStyles,
  PrimaryCta,
} from "../authFigmaUi";
import { AUTH_ASSETS } from "../authAssets";
import { useFeedback } from "../../../components/FeedbackSystem";
import { getPasswordErrorMessage } from "../../../utils/passwordValidation";
import PasswordRequirements from "../../../components/PasswordRequirements";

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type CreateNewPasswordRouteProp = RouteProp<RootStackParamList, "create-new-password">;

export default function CreateNewPassword() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<CreateNewPasswordRouteProp>();
  const feedback = useFeedback();
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_W;

  const email = route.params?.email?.trim().toLowerCase() ?? "";
  const otp = route.params?.otp ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [newPasswordFocused, setNewPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
  const [newPasswordError, setNewPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const handleResetPassword = async () => {
    const passwordValidationError = getPasswordErrorMessage(newPassword);
    if (passwordValidationError) {
      setNewPasswordError(passwordValidationError);
      feedback.error(passwordValidationError);
      return;
    }
    if (newPassword !== confirmPassword) {
      const mismatchMsg = "Passwords do not match";
      setConfirmPasswordError(mismatchMsg);
      feedback.error(mismatchMsg);
      return;
    }
    setNewPasswordError("");
    setConfirmPasswordError("");
    if (!email || !otp || otp.length !== 6) {
      feedback.error("Invalid reset session. Start over from forgot password.");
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
      navigation.replace("password-changed-success");
    } catch (err: any) {
      const status = err?.response?.status;
      const serverMsg = err?.response?.data?.message;
      let msg = serverMsg || err?.message || "Failed to reset password";

      if (status === 403 || (serverMsg && /invalid otp/i.test(serverMsg))) {
        msg = "The OTP you entered is incorrect or has expired. Please go back and try again.";
      } else if (status === 404) {
        msg = "No account found with this email. Please start over from forgot password.";
      } else if (status === 429) {
        msg = "Too many attempts. Please wait a moment before trying again.";
      }

      feedback.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: "#ffffff" }]}>
      <View style={styles.flex1}>
        <AuthLayout
          title="New Password"
          subtitle="Set a strong password to secure your account."
          onBack={() => navigation.goBack()}
          titleFontSizePt={30}
          subtitleLineHeightPt={25}
          scrollBottomPad={56}
        >
          <Text style={[figmaAuthStyles.label, { marginBottom: u(8, sx) }]}>New Password</Text>
          <AuthFieldRow
            sx={sx}
            icon={AUTH_ASSETS.iconLock}
            isActive={newPasswordFocused || !!newPassword}
            hasError={!!newPasswordError}
            suffix={<EyeToggle sx={sx} onPress={() => setShowPassword(!showPassword)} active={showPassword} />}
          >
            <TextInput
              value={newPassword}
              onChangeText={(text) => {
                setNewPassword(text);
                if (newPasswordError) setNewPasswordError("");
              }}
              onFocus={() => setNewPasswordFocused(true)}
              onBlur={() => setNewPasswordFocused(false)}
              placeholder="enter password"
              placeholderTextColor={AUTH_FIGMA.placeholder}
              secureTextEntry={!showPassword}
              style={figmaAuthStyles.input}
              autoCapitalize="none"
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            />
          </AuthFieldRow>
          <PasswordRequirements
            password={newPassword}
            errorMessage={newPasswordError || undefined}
            fontSize={u(12, sx)}
            marginTop={u(8, sx)}
          />

          <Text style={[figmaAuthStyles.label, { marginTop: u(18, sx), marginBottom: u(8, sx) }]}>
            Confirm Password
          </Text>
          <AuthFieldRow
            sx={sx}
            icon={AUTH_ASSETS.iconLock}
            isActive={confirmPasswordFocused || !!confirmPassword}
            hasError={!!confirmPasswordError}
            suffix={
              <EyeToggle sx={sx} onPress={() => setShowConfirmPassword(!showConfirmPassword)} active={showConfirmPassword} />
            }
          >
            <TextInput
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (confirmPasswordError) setConfirmPasswordError("");
              }}
              onFocus={() => setConfirmPasswordFocused(true)}
              onBlur={() => setConfirmPasswordFocused(false)}
              placeholder="enter password"
              placeholderTextColor={AUTH_FIGMA.placeholder}
              secureTextEntry={!showConfirmPassword}
              style={figmaAuthStyles.input}
              autoCapitalize="none"
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            />
          </AuthFieldRow>
          {confirmPasswordError ? (
            <Text
              style={{
                marginTop: u(8, sx),
                fontFamily: "Inter_400Regular",
                fontSize: u(12, sx),
                color: "#f51414",
              }}
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            >
              {confirmPasswordError}
            </Text>
          ) : null}

          <PrimaryCta
            sx={sx}
            label="RESET PASSWORD"
            onPress={handleResetPassword}
            loading={isLoading}
          />
        </AuthLayout>
      </View>
    </View>
  );
}
