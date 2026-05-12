import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  StatusBar,
  ActivityIndicator,
  Keyboard,
  useWindowDimensions,
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { userService } from "../../../services";
import { styles } from "../styles";
import AuthLayout, { u } from "../AuthLayout";
import {
  AUTH_FIGMA,
  fieldShadow,
  figmaAuthStyles,
  FIGMA_W,
  formatOtpTimer,
  PrimaryCta,
} from "../authFigmaUi";
import { useFeedback } from "../../../components/FeedbackSystem";

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type EmailVerificationRouteProp = RouteProp<RootStackParamList, "email-verification">;

const OTP_LENGTH = 6;

const EmailVerification = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<EmailVerificationRouteProp>();
  const feedback = useFeedback();
  const submittingRef = useRef(false);
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_W;

  const email = route.params?.email || "";
  const [otp, setOtp] = useState<string[]>(() => Array(OTP_LENGTH).fill(""));
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [timerSec, setTimerSec] = useState(58);
  const otpRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    const t = setInterval(() => {
      setTimerSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, []);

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

  const setOtpDigit = (i: number, char: string) => {
    const digitsOnly = char.replace(/\D/g, "");
    if (digitsOnly.length > 1) {
      const next = Array.from({ length: OTP_LENGTH }, (_, k) => digitsOnly[k] ?? "");
      setOtp(next);
      const last = Math.min(Math.max(digitsOnly.length - 1, 0), OTP_LENGTH - 1);
      requestAnimationFrame(() => otpRefs.current[last]?.focus());
      return;
    }
    const d = digitsOnly.slice(-1);
    const next = [...otp];
    next[i] = d;
    setOtp(next);
    if (d && i < OTP_LENGTH - 1) {
      otpRefs.current[i + 1]?.focus();
    }
  };

  const handleVerifyPress = () => {
    void verifyWithCode(otp.join(""));
  };

  const handleResendCode = async () => {
    if (timerSec > 0 || !email || isResending) {
      return;
    }

    setIsResending(true);
    try {
      await userService.sendVerificationCode(email);
      feedback.success("Verification code sent to your email");
      setTimerSec(58);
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
    <View style={[styles.container, { backgroundColor: "#ffffff" }]}>
      <StatusBar barStyle="light-content" backgroundColor="#083b30" />
      <View style={styles.flex1}>
        <AuthLayout
          title="Verify OTP"
          subtitle="Please enter 6 digit code sent to your email."
          onBack={() => navigation.goBack()}
          headerBandPt={208}
          titleFontSizePt={30}
          subtitleLineHeightPt={27}
          scrollBottomPad={72}
        >
          <Text style={[figmaAuthStyles.label, { marginBottom: u(10, sx) }]}>OTP</Text>
          <View style={[figmaAuthStyles.otpRow, { width: "100%", marginBottom: u(22, sx) }]}>
            {otp.map((digit, i) => (
              <TextInput
                key={i}
                ref={(el) => {
                  otpRefs.current[i] = el;
                }}
                value={digit}
                onChangeText={(t) => setOtpDigit(i, t)}
                keyboardType="number-pad"
                maxLength={i === 0 ? 32 : 1}
                selectTextOnFocus
                autoFocus={i === 0}
                editable={!isLoading}
                style={[
                  figmaAuthStyles.otpBox,
                  fieldShadow(),
                  {
                    width: u(55, sx),
                    height: u(55, sx),
                    borderRadius: u(12, sx),
                    fontSize: u(20, sx),
                  },
                ]}
                {...(Platform.OS === "android" ? { includeFontPadding: false } : {})}
                {...(i === 0 ? smsOtpProps : {})}
                accessibilityLabel={`Digit ${i + 1} of ${OTP_LENGTH}`}
              />
            ))}
          </View>

          <PrimaryCta sx={sx} label="VERIFY" onPress={handleVerifyPress} loading={isLoading} />

          <Text
            style={[figmaAuthStyles.timerText, { marginTop: u(16, sx), fontSize: u(14, sx) }]}
          >
            {formatOtpTimer(timerSec)}
          </Text>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "center",
              marginTop: u(10, sx),
            }}
          >
            <Text style={[figmaAuthStyles.otpHintPlain, { fontSize: u(16, sx) }]}>
              Didn&apos;t get the code{" "}
            </Text>
            <Pressable
              onPress={handleResendCode}
              disabled={timerSec > 0 || isResending}
              accessibilityRole="button"
              accessibilityLabel="Resend verification code"
            >
              {isResending ? (
                <ActivityIndicator size="small" color={AUTH_FIGMA.link} />
              ) : (
                <Text
                  style={[
                    figmaAuthStyles.otpLink,
                    { fontSize: u(16, sx), opacity: timerSec > 0 ? 0.45 : 1 },
                  ]}
                >
                  Resend Code
                </Text>
              )}
            </Pressable>
          </View>

          <Pressable
            style={{ marginTop: u(12, sx), alignSelf: "center" }}
            onPress={() => navigation.goBack()}
          >
            <Text style={figmaAuthStyles.changeEmail}>Change Email Address</Text>
          </Pressable>
        </AuthLayout>
      </View>
    </View>
  );
};

export default EmailVerification;
