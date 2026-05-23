import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  ActivityIndicator,
  Keyboard,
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
  fieldShadow,
  figmaAuthStyles,
  FIGMA_W,
  formatOtpTimer,
  PrimaryCta,
} from "../authFigmaUi";
import { useFeedback } from "../../../components/FeedbackSystem";

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type VerifyOtpRouteProp = RouteProp<RootStackParamList, "verify-otp">;

const OTP_LENGTH = 6;

export default function VerifyOtp() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<VerifyOtpRouteProp>();
  const feedback = useFeedback();
  const submittingRef = useRef(false);
  const verifiedRef = useRef(false);
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_W;

  const email = route.params?.email?.trim().toLowerCase() ?? "";
  const [otp, setOtp] = useState<string[]>(() => Array(OTP_LENGTH).fill(""));
  const [isResending, setIsResending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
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
      if (submittingRef.current || verifiedRef.current) {
        return;
      }
      submittingRef.current = true;
      setIsVerifying(true);
      try {
        await passwordResetService.verifyOTP({
          email,
          username: email,
          otp: otpString,
        });
        verifiedRef.current = true;
        Keyboard.dismiss();
        navigation.navigate("create-new-password", { email, otp: otpString });
      } catch (err: any) {
        const status = err?.response?.status;
        const serverMsg = err?.response?.data?.message;
        let msg = serverMsg || "Invalid or expired code. Please try again.";

        if (
          status === 403 ||
          (serverMsg &&
            /invalid otp|otp expired|otp not found|maximum otp attempts/i.test(serverMsg))
        ) {
          msg = "The OTP you entered is incorrect. Please check and try again.";
        } else if (status === 404 && serverMsg && /account found/i.test(serverMsg)) {
          msg = "No account found with this email. Please go back and try again.";
        } else if (status === 429) {
          msg = "Too many attempts. Please wait a moment before trying again.";
        }

        feedback.error(msg);
        setOtp(Array(OTP_LENGTH).fill(""));
        otpRefs.current[0]?.focus();
      } finally {
        setIsVerifying(false);
        submittingRef.current = false;
      }
    },
    [email, feedback, navigation],
  );

  useEffect(() => {
    const code = otp.join("").replace(/\D/g, "");
    if (code.length !== OTP_LENGTH || isVerifying || verifiedRef.current) {
      return;
    }
    const t = setTimeout(() => {
      void verifyWithCode(code);
    }, 150);
    return () => clearTimeout(t);
  }, [otp, isVerifying, verifyWithCode]);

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

  const handleKeyPress = (i: number, e: any) => {
    if (e.nativeEvent.key === "Backspace") {
      if (otp[i] === "" && i > 0) {
        const next = [...otp];
        next[i - 1] = "";
        setOtp(next);
        otpRefs.current[i - 1]?.focus();
      }
    }
  };

  const handleVerifyPress = () => {
    void verifyWithCode(otp.join(""));
  };

  const handleResendCode = async () => {
    if (timerSec > 0 || !email || isResending) return;

    setIsResending(true);
    try {
      await passwordResetService.sendOTP({
        email,
        username: email,
      });
      feedback.success("Verification code sent to your email");
      setTimerSec(58);
      setOtp(Array(OTP_LENGTH).fill(""));
      otpRefs.current[0]?.focus();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        "Failed to send verification code. Please check your connection.";
      feedback.error(msg);
    } finally {
      setIsResending(false);
    }
  };

  const smsOtpProps =
    Platform.OS === "ios"
      ? { textContentType: "oneTimeCode" as const }
      : { autoComplete: "sms-otp" as const };

  const subtitle = "Enter the 6-digit code sent to your email.";

  return (
    <View style={[styles.container, { backgroundColor: "#ffffff" }]}>
      <View style={styles.flex1}>
        <AuthLayout
          title="Verify OTP"
          subtitle={subtitle}
          onBack={() => navigation.goBack()}
          titleFontSizePt={30}
          subtitleLineHeightPt={25}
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
                onKeyPress={(e) => handleKeyPress(i, e)}
                keyboardType="number-pad"
                maxLength={i === 0 ? 32 : 1}
                selectTextOnFocus
                autoFocus={i === 0}
                editable={!isVerifying}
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

          <PrimaryCta
            sx={sx}
            label="VERIFY"
            onPress={handleVerifyPress}
            loading={isVerifying}
          />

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
              accessibilityLabel="Resend code"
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
            onPress={() => navigation.navigate("forget-password")}
          >
            <Text style={figmaAuthStyles.changeEmail}>Change Email Address</Text>
          </Pressable>
        </AuthLayout>
      </View>
    </View>
  );
}
