import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Dimensions,
  Image,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { userService, authService, session } from "../../../services";
import {styles} from "../styles"
import { UserRole, AuthType } from "@adipeli/shared-types/src/user";
import { useFeedback } from "../../../components/FeedbackSystem";
import { authenticateWithGoogle } from "../../../utils/googleAuth";
import AsyncStorage from '@react-native-async-storage/async-storage';

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type SignUpRouteProp = RouteProp<RootStackParamList, "sign-up">;

const { width } = Dimensions.get("window");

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
            styles.decorCircle,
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

const SignUp = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  
  // Password strength states
  const [passwordValidation, setPasswordValidation] = useState({
    minLength: false,
    hasSpecialChar: false,
    hasCapital: false,
    hasNumber: false,
  });
  const otpRefs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];
  const navigation = useNavigation<NavProp>();
  const route = useRoute<SignUpRouteProp>();
  const feedback = useFeedback();

  // Countdown timer for resend button
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Validate password in real-time
  useEffect(() => {
    setPasswordValidation({
      minLength: password.length >= 8,
      hasSpecialChar: /[!@#$%^&*]/.test(password),
      hasCapital: /[A-Z]/.test(password),
      hasNumber: /[0-9]/.test(password),
    });
  }, [password]);

  // Handle sending verification code
  const handleSendCode = async () => {
    if (!email) {
      feedback.error("Please enter your email address");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      feedback.error("Please enter a valid email address");
      return;
    }

    setIsSendingCode(true);
    try {
      await userService.sendVerificationCode(email);
      feedback.success("Verification code sent to your email");
      
      // Show OTP modal instead of navigating
      setShowOtpModal(true);
      setOtp(["", "", "", "", "", ""]);
      setCountdown(60); // Start countdown
      // Focus first OTP input after a short delay
      setTimeout(() => {
        otpRefs[0].current?.focus();
      }, 100);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || "Failed to send verification code";
      
      // Check if email already exists - redirect to sign-in
      if (errorMessage.toLowerCase().includes("already registered") || 
          errorMessage.toLowerCase().includes("already exists")) {
        feedback.error("This email is already registered. Redirecting to sign in...");
        setTimeout(() => {
          navigation.navigate("sign-in");
        }, 1500);
      } else {
        feedback.error(errorMessage);
      }
    } finally {
      setIsSendingCode(false);
    }
  };

  // Handle OTP change
  const handleOtpChange = (index: number, value: string) => {
    // Only allow numbers
    if (value && !/^\d+$/.test(value)) {
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1); // Only take the last character
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      otpRefs[index + 1].current?.focus();
    }

    // Auto-submit when all fields are filled
    if (newOtp.every((digit) => digit !== "") && index === 5) {
      handleVerifyOtp();
    }
  };

  // Handle key press for OTP inputs
  const handleKeyPress = (index: number, key: string) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  // Handle OTP verification
  const handleVerifyOtp = async () => {
    const otpString = otp.join("");
    
    if (otpString.length !== 6) {
      feedback.error("Please enter the complete 6-digit code");
      return;
    }

    if (!email) {
      feedback.error("Email is required");
      return;
    }

    setIsVerifyingOtp(true);
    try {
      await userService.verifyEmail(email, otpString);
      feedback.success("Email verified successfully!");
      setEmailVerified(true);
      setShowOtpModal(false);
      setOtp(["", "", "", "", "", ""]);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || "Invalid verification code";
      feedback.error(errorMessage);
      
      // Clear OTP on error
      setOtp(["", "", "", "", "", ""]);
      otpRefs[0].current?.focus();
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // Handle resend code
  const handleResendCode = async () => {
    if (countdown > 0 || !email) {
      return;
    }

    setIsResending(true);
    try {
      await userService.sendVerificationCode(email);
      feedback.success("Verification code sent to your email");
      setCountdown(60); // 60 seconds countdown
      setOtp(["", "", "", "", "", ""]);
      otpRefs[0].current?.focus();
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || "Failed to send verification code";
      feedback.error(errorMessage);
    } finally {
      setIsResending(false);
    }
  };

  const handleRegister = async () => {
    console.log("handle register called")
    try {
        if (!name || !email || !password) {
          feedback.error("Please fill all fields");
          return;
        }

        // Check if email is verified
        if (!emailVerified) {
          feedback.error("Please verify your email before creating an account");
          return;
        }

        // Check password strength
        const isPasswordValid = 
          passwordValidation.minLength &&
          passwordValidation.hasSpecialChar &&
          passwordValidation.hasCapital &&
          passwordValidation.hasNumber;
        
        if (!isPasswordValid) {
          feedback.error("Please ensure your password meets all requirements");
          return;
        }

        setIsLoading(true);

        // Clear any existing session before creating new user to avoid conflicts
        try {
          await session.end();
        } catch (sessionError: any) {
          // Ignore session errors - might not have an active session
          console.log("[SignUp] No existing session to clear or error clearing:", sessionError?.message);
        }

        const userDetail = {
          role: UserRole.OWNER,
          name,
          email,
          emailVerified: true,
          auth : {
            password
          }
        };

        const response = await userService.add(userDetail);

        console.log("response", response)
        
        // If authToken is returned, start session with force=true to avoid conflicts
        const authToken = (response as any).authToken;
        const user = (response as any).user;
        
        if (authToken && user) {
          try {
            // Use force=true for new user signups to avoid any session conflicts
            await session.start(authToken, true);
            
            const hasLoggedInKey = `user_${user._id}_has_logged_in`;
            const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));

            if (isFirstLogin) {
              await AsyncStorage.setItem(hasLoggedInKey, 'true');
            }

            feedback.success(`Account Created! Welcome ${name}!`);
            
            setTimeout(() => {
              try {
                navigation.reset({
                  index: 0,
                  routes: [{ name: "AppTabs", params: { screen: "home" } }],
                });
              } catch (navError: any) {
                // Silently handle navigation errors - don't show on UI
                console.log('[SignUp] Navigation error handled silently:', navError);
                // Try alternative navigation
                try {
                  navigation.navigate("AppTabs", { screen: "home" } as any);
                } catch (altNavError: any) {
                  console.log('[SignUp] Alternative navigation also failed:', altNavError);
                }
              }
            }, 500);
            return;
          } catch (sessionError: any) {
            // If session start fails, still show success but navigate to sign-in
            console.warn("[SignUp] Session start failed, redirecting to sign-in:", sessionError?.message);
          }
        }
        
        // Show success notification
        feedback.success(`Account Created! Welcome ${name}! Please sign in to continue.`);

        // Navigate to login screen after a short delay
        setTimeout(() => {
          try {
            navigation.navigate("sign-in");
          } catch (navError: any) {
            // Silently handle navigation errors - don't show on UI
            console.log('[SignUp] Navigation error handled silently:', navError);
          }
        }, 1000);

    } catch (err: any) {
        // Use console.log instead of console.error to avoid triggering LogBox in dev mode
        console.log('[SignUp] Registration error:', err?.response?.data || err?.message);
        
        // Only show user-friendly error messages via toast, no system errors
        const errorMessage = err?.response?.data?.message || err?.message || "Unable to create account";
        
        // Handle session conflict errors specifically
        if (err?.response?.status === 409 && err?.response?.data?.code === 'SESSION_CONFLICT') {
          feedback.error("Session conflict detected. Please try again.");
        } else if (err?.message?.toLowerCase().includes('navigator') || err?.message?.toLowerCase().includes('payload')) {
          // Silently ignore navigation/payload errors - they're handled elsewhere
          console.log('[SignUp] Navigation/payload error ignored:', err.message);
        } else {
          feedback.error(`Registration Failed: ${errorMessage}`);
        }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      setIsLoading(true);

      // Authenticate with Google
      const googleUser = await authenticateWithGoogle();
      console.log("Google user info:", googleUser);

      // Try to create user with Google authType
      const userDetail = {
        role: UserRole.OWNER,
        name: googleUser.name,
        email: googleUser.email,
        auth: {
          googleId: googleUser.id, // Using Google ID as googleId
        },
      };

      // Clear any existing session before creating new user to avoid conflicts
      try {
        await session.end();
      } catch (sessionError: any) {
        // Ignore session errors - might not have an active session
        console.log("[GoogleSignUp] No existing session to clear or error clearing:", sessionError?.message);
      }

      try {
        const response = await userService.add(userDetail);
        console.log("Google signup response:", response);

        // If user creation is successful, we get authToken and user
        // The response structure from backend is { authToken, user }
        const authToken = (response as any).authToken || response.user?._id;
        const user = response.user || (response as any).user;
        
        if (authToken && user) {
          // Use force=true for new user signups to avoid any session conflicts
          await session.start(authToken, true);
          
          const hasLoggedInKey = `user_${user._id}_has_logged_in`;
          const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));

          if (isFirstLogin) {
            await AsyncStorage.setItem(hasLoggedInKey, 'true');
          }

          feedback.success(`Welcome! Account created and signed in as ${user.name || googleUser.email}`);

          setTimeout(() => {
            try {
              navigation.reset({
                index: 0,
                routes: [{ name: "AppTabs", params: { screen: "home" } }],
              });
            } catch (navError: any) {
              // Silently handle navigation errors - don't show on UI
              console.log('[SignUp] Navigation error handled silently:', navError);
              // Try alternative navigation
              try {
                navigation.navigate("AppTabs", { screen: "home" } as any);
              } catch (altNavError: any) {
                console.log('[SignUp] Alternative navigation also failed:', altNavError);
              }
            }
          }, 200);
        } else {
          // If no authToken in response, navigate to sign in
          feedback.success(`Account Created! Welcome ${googleUser.name}! Please sign in to continue.`);
          setTimeout(() => {
            try {
              navigation.navigate("sign-in");
            } catch (navError: any) {
              // Silently handle navigation errors - don't show on UI
              console.log('[SignUp] Navigation error handled silently:', navError);
            }
          }, 1000);
        }
      } catch (createError: any) {
        // Check if error is due to user already existing
        const errorMessage = createError?.response?.data?.message || createError?.message || '';
        
        if (errorMessage.toLowerCase().includes('already exists') || 
            errorMessage.toLowerCase().includes('email') && 
            errorMessage.toLowerCase().includes('phone')) {
          feedback.error("This email is already registered. Please sign in instead.");
          setTimeout(() => {
            try {
              navigation.navigate("sign-in");
            } catch (navError: any) {
              // Silently handle navigation errors - don't show on UI
              console.log('[SignUp] Navigation error handled silently:', navError);
            }
          }, 1500);
        } else {
          throw createError;
        }
      }
    } catch (err: any) {
      // Use console.log instead of console.error to avoid triggering LogBox in dev mode
      console.log('[SignUp] Google signup error:', err?.response?.data || err?.message);
      
      // Only show user-friendly error messages via toast, no system errors
      if (err?.message?.toLowerCase().includes('navigator') || err?.message?.toLowerCase().includes('payload')) {
        // Silently ignore navigation/payload errors - they're handled elsewhere
        console.log('[SignUp] Navigation/payload error ignored:', err.message);
      } else {
        const errorMessage = err?.message || "Google sign up failed";
        if (!errorMessage.includes("cancelled")) {
          feedback.error(`Google Sign Up Failed: ${errorMessage}`);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.flex1}
        >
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
              <StaticDecoration />
              <View style={styles.headerContent}>
                <View style={styles.logoCircle}>
                  <View style={styles.logoInner}>
                    <Ionicons name="person-add" size={40} color="#8B5CF6" />
                  </View>
                </View>
                <Text style={styles.headerTitle}>Create Account</Text>
                <Text style={styles.headerSubtitle}>Join us today</Text>
              </View>
            </LinearGradient>
    
            <View style={styles.formContainer}>
              <View style={styles.formCard}>
                <View
                  style={[
                    styles.inputWrapper, 
                    emailFocused && styles.inputFocused,
                    emailVerified && { borderColor: "#10B981", backgroundColor: "#f0fdf4" }
                  ]}
                >
                  <View style={styles.inputIconContainer}>
                    <Ionicons
                      name="mail-outline"
                      size={20}
                      color={emailFocused ? "#8B5CF6" : emailVerified ? "#10B981" : "#94a3b8"}
                    />
                  </View>
                  <TextInput
                    style={[styles.input, { flex: 1, marginRight: 8 }]}
                    placeholder="Email"
                    placeholderTextColor="#94a3b8"
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      setEmailVerified(false); // Reset verification when email changes
                    }}
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    editable={!emailVerified}
                  />
                  {email && (
                    <TouchableOpacity
                      onPress={handleSendCode}
                      disabled={isSendingCode || emailVerified}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 8,
                        backgroundColor: emailVerified ? "#10B981" : "#8B5CF6",
                        marginRight: 4,
                      }}
                    >
                      {isSendingCode ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : emailVerified ? (
                        <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                      ) : (
                        <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "600" }}>
                          Send Code
                        </Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
                {emailVerified && (
                  <View style={{ marginBottom: 14, marginTop: -8, flexDirection: "row", alignItems: "center" }}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={{ color: "#10B981", fontSize: 12, fontWeight: "500", marginLeft: 6 }}>
                      Email verified
                    </Text>
                  </View>
                )}
    
                <View
                  style={[
                    styles.inputWrapper, 
                    nameFocused && styles.inputFocused,
                    !emailVerified && { opacity: 0.5 }
                  ]}
                >
                  <View style={styles.inputIconContainer}>
                    <Ionicons
                      name="person-outline"
                      size={20}
                      color={nameFocused ? "#8B5CF6" : "#94a3b8"}
                    />
                  </View>
                  <TextInput
                    style={styles.input}
                    placeholder="Full Name"
                    placeholderTextColor="#94a3b8"
                    value={name}
                    onChangeText={setName}
                    onFocus={() => setNameFocused(true)}
                    onBlur={() => setNameFocused(false)}
                    autoCapitalize="words"
                    editable={emailVerified}
                  />
                </View>
    
                <View
                  style={[
                    styles.inputWrapper,
                    passwordFocused && styles.inputFocused,
                    !emailVerified && { opacity: 0.5 }
                  ]}
                >
                  <View style={styles.inputIconContainer}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={20}
                      color={passwordFocused ? "#8B5CF6" : "#94a3b8"}
                    />
                  </View>
                  <TextInput
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor="#94a3b8"
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    secureTextEntry={!showPassword}
                    editable={emailVerified}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                    disabled={!emailVerified}
                  >
                    <Ionicons
                      name={showPassword ? "eye-outline" : "eye-off-outline"}
                      size={20}
                      color="#94a3b8"
                    />
                  </TouchableOpacity>
                </View>

                {/* Password Strength Indicator */}
                {password.length > 0 && (
                  <View style={styles.passwordRequirements}>
                    <View style={styles.requirementRow}>
                      <Ionicons
                        name={passwordValidation.minLength ? "checkmark-circle" : "close-circle"}
                        size={16}
                        color={passwordValidation.minLength ? "#10B981" : "#94a3b8"}
                      />
                      <Text
                        style={[
                          styles.requirementText,
                          passwordValidation.minLength && styles.requirementMet,
                        ]}
                      >
                        At least 8 characters
                      </Text>
                    </View>
                    <View style={styles.requirementRow}>
                      <Ionicons
                        name={passwordValidation.hasSpecialChar ? "checkmark-circle" : "close-circle"}
                        size={16}
                        color={passwordValidation.hasSpecialChar ? "#10B981" : "#94a3b8"}
                      />
                      <Text
                        style={[
                          styles.requirementText,
                          passwordValidation.hasSpecialChar && styles.requirementMet,
                        ]}
                      >
                        One special character (!@#$%^&*)
                      </Text>
                    </View>
                    <View style={styles.requirementRow}>
                      <Ionicons
                        name={passwordValidation.hasCapital ? "checkmark-circle" : "close-circle"}
                        size={16}
                        color={passwordValidation.hasCapital ? "#10B981" : "#94a3b8"}
                      />
                      <Text
                        style={[
                          styles.requirementText,
                          passwordValidation.hasCapital && styles.requirementMet,
                        ]}
                      >
                        One capital letter
                      </Text>
                    </View>
                    <View style={styles.requirementRow}>
                      <Ionicons
                        name={passwordValidation.hasNumber ? "checkmark-circle" : "close-circle"}
                        size={16}
                        color={passwordValidation.hasNumber ? "#10B981" : "#94a3b8"}
                      />
                      <Text
                        style={[
                          styles.requirementText,
                          passwordValidation.hasNumber && styles.requirementMet,
                        ]}
                      >
                        One number
                      </Text>
                    </View>
                  </View>
                )}
    
                <TouchableOpacity
                  style={[styles.primaryButton, (isLoading || !emailVerified) && styles.buttonDisabled]}
                  onPress={()=>handleRegister()}
                  activeOpacity={0.9}
                  disabled={isLoading || !emailVerified}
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
                      <Text style={styles.primaryButtonText}>Create Account</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
    
                <View style={styles.divider}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>OR</Text>
                  <View style={styles.dividerLine} />
                </View>
    
                <TouchableOpacity 
                  style={[styles.googleButton, isLoading && styles.buttonDisabled]} 
                  onPress={handleGoogleSignUp}
                  activeOpacity={0.9}
                  disabled={isLoading}
                >
                  <Image
                    source={{
                      uri: "https://cdn-icons-png.flaticon.com/512/300/300221.png",
                    }}
                    style={styles.googleLogo}
                  />
                  <Text style={styles.googleButtonText}>Continue with Google</Text>
                </TouchableOpacity>
    
                <View style={styles.footer}>
                  <Text style={styles.footerText}>Already have an account? </Text>
                  <TouchableOpacity onPress={() =>  navigation.navigate("sign-in")}>
                    <Text style={styles.linkText}>Sign In</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* OTP Verification Modal */}
        <Modal
          visible={showOtpModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowOtpModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Verify Email</Text>
                <TouchableOpacity
                  onPress={() => {
                    setShowOtpModal(false);
                    setOtp(["", "", "", "", "", ""]);
                  }}
                  style={styles.modalCloseButton}
                >
                  <Ionicons name="close" size={24} color="#64748b" />
                </TouchableOpacity>
              </View>
              
              <Text style={styles.modalSubtitle}>
                Enter the 6-digit code sent to
              </Text>
              {email && (
                <Text style={styles.modalEmail}>{email}</Text>
              )}

              <View style={styles.otpContainer}>
                {otp.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={otpRefs[index]}
                    style={[
                      styles.otpInput,
                      digit && styles.otpInputFilled,
                    ]}
                    value={digit}
                    onChangeText={(value) => handleOtpChange(index, value)}
                    onKeyPress={({ nativeEvent }) =>
                      handleKeyPress(index, nativeEvent.key)
                    }
                    keyboardType="number-pad"
                    maxLength={1}
                    selectTextOnFocus
                  />
                ))}
              </View>

              <TouchableOpacity
                style={[styles.primaryButton, isVerifyingOtp && styles.buttonDisabled]}
                onPress={handleVerifyOtp}
                activeOpacity={0.9}
                disabled={isVerifyingOtp || otp.some((digit) => !digit)}
              >
                <LinearGradient
                  colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.gradientButton}
                >
                  {isVerifyingOtp ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Verify Email</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Didn't receive the code? </Text>
                <TouchableOpacity
                  onPress={handleResendCode}
                  disabled={countdown > 0 || isResending}
                >
                  <Text
                    style={[
                      styles.linkText,
                      (countdown > 0 || isResending) && { opacity: 0.5 },
                    ]}
                  >
                    {countdown > 0
                      ? `Resend in ${countdown}s`
                      : isResending
                      ? "Sending..."
                      : "Resend Code"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
    </View>
  );
};

export default SignUp;
