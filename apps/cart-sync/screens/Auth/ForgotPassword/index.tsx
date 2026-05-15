import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  useWindowDimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { styles } from "../styles";
import AuthLayout, { u } from "../AuthLayout";
import {
  AUTH_FIGMA,
  AuthFieldRow,
  FIGMA_W,
  figmaAuthStyles,
  PrimaryCta,
} from "../authFigmaUi";
import { AUTH_ASSETS } from "../authAssets";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { passwordResetService } from "../../../services";
import { useFeedback } from "../../../components/FeedbackSystem";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const ForgetPassword = () => {
  const [email, setEmail] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [emailFocused, setEmailFocused] = React.useState(false);
  const navigation = useNavigation<NavProp>();
  const feedback = useFeedback();
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_W;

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
        (navigation as any).navigate("verify-otp", { email: email.trim().toLowerCase() });
      }, 500);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || "Failed to send verification code";
      feedback.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: "#ffffff" }]}>
      <View style={styles.flex1}>
        <AuthLayout
          title="Forgot Password"
          subtitle="Enter your email and we will send a reset code."
          onBack={() => navigation.goBack()}
          titleFontSizePt={30}
          subtitleLineHeightPt={25}
        >
          <Text style={[figmaAuthStyles.label, { marginBottom: u(8, sx) }]}>
            Email Address
          </Text>
          <AuthFieldRow sx={sx} icon={AUTH_ASSETS.iconEnvelope} isActive={emailFocused || !!email} disableIconTint={true}>
            <TextInput
              value={email}
              onChangeText={setEmail}
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="email"
              placeholderTextColor={AUTH_FIGMA.placeholder}
              style={[
                figmaAuthStyles.input,
                { color: AUTH_FIGMA.inputText, fontFamily: "Parkinsans_500Medium" },
              ]}
              {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
            />
          </AuthFieldRow>

          <PrimaryCta sx={sx} label="SEND CODE" onPress={handleSendCode} loading={isLoading} />

          <View style={[figmaAuthStyles.footerRow, { marginTop: u(28, sx) }]}>
            <Text style={figmaAuthStyles.footerMuted}>Remember Password? </Text>
            <Pressable onPress={() => navigation.navigate("sign-in")}>
              <Text style={figmaAuthStyles.footerLink}>Sign In</Text>
            </Pressable>
          </View>
        </AuthLayout>
      </View>
    </View>
  );
};

export default ForgetPassword;
