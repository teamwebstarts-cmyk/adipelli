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
  Image,
  ActivityIndicator,
  Animated,
  Modal,
  Dimensions,
} from "react-native";
import FindLogo from "../../../components/FindLogo";
import CustomAlert from "../../../components/CustomAlert";
import CountryCodePicker, { CountryCode, COUNTRY_CODES } from "../../../components/CountryCodePicker";
import Toast, { ToastType } from "../../../components/Toast";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { styles } from "../styles"
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { authService, session, pushNotificationService, referralService } from "../../../services";
import { AuthType, UserRole } from "@adipeli/shared-types/src/user";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ensureLocationEnabledAndPermissions } from "../../../utils/ensureLocationPermission";

const { width, height } = Dimensions.get('window');

type NavProp = NativeStackNavigationProp<RootStackParamList>;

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

const SignIn = () => {
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(COUNTRY_CODES[0]); // India default
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailOrPhoneFocused, setEmailOrPhoneFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [userName, setUserName] = useState("");
  const navigation = useNavigation<NavProp>();

  // Referral Code Modal State (for first-time users who can claim)
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [referralCode, setReferralCode] = useState("");
  const [referralLoading, setReferralLoading] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<{
    onboardingCompleted: boolean;
    fullPhone: string;
  } | null>(null);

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

  // Success Screen Animations
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;
  const checkmarkScale = useRef(new Animated.Value(0)).current;
  const checkmarkOpacity = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;

  /* Custom Alert State - Only for errors and confirmations */
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info' | 'confirm';
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' | 'confirm' = 'info', onConfirm?: () => void) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      type,
      onConfirm,
    });
  };

  const hideAlert = () => {
    setAlertConfig(prev => ({ ...prev, visible: false }));
  };

  const showFeedback = (type: 'success' | 'error', message: string) => {
    // Only show toast for errors, success will use animated screen
    if (type === 'error') {
      setToast({
        visible: true,
        message,
        type: 'error',
      });
    }
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
  };

  // Handle referral modal submission
  const handleReferralSubmit = async () => {
    if (!pendingNavigation) return;

    setReferralLoading(true);
    try {
      if (referralCode.trim()) {
        // Validate and track the referral
        await referralService.trackReferral(referralCode.trim().toUpperCase());
        console.log("[SignIn] Referral tracked successfully:", referralCode);
        setToast({
          visible: true,
          message: "🎉 Referral code applied! Complete your first receipt scan to claim $20!",
          type: "success" as ToastType,
        });
      }
    } catch (refErr: any) {
      console.warn("[SignIn] Referral tracking failed:", refErr?.message || refErr);
      // Show warning but don't block login
      if (refErr?.message?.includes("Invalid")) {
        setToast({
          visible: true,
          message: "Invalid referral code, but you can still continue!",
          type: "warning" as ToastType,
        });
      }
    } finally {
      setReferralLoading(false);
      setShowReferralModal(false);
      proceedWithLogin();
    }
  };

  // Skip referral and continue login
  const handleSkipReferral = () => {
    setShowReferralModal(false);
    proceedWithLogin();
  };

  // Continue with the login flow after referral modal
  const proceedWithLogin = () => {
    if (!pendingNavigation) return;

    setShowSuccessScreen(true);

    setTimeout(() => {
      if (pendingNavigation.onboardingCompleted) {
        navigation.reset({
          index: 0,
          routes: [{ name: "AppTabs", params: { screen: "home" } }],
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: "AgeVerification" }],
        });
      }
      setTimeout(() => {
        setShowSuccessScreen(false);
        setPendingNavigation(null);
      }, 500);
    }, 2000);
  };

  // Animated Success Screen
  useEffect(() => {
    if (showSuccessScreen) {
      // Reset and start animations immediately
      successOpacity.setValue(1); // Show immediately
      successScale.setValue(1);

      // Start animations
      Animated.sequence([
        // Checkmark animation with delay
        Animated.delay(200),
        Animated.parallel([
          Animated.spring(checkmarkScale, {
            toValue: 1,
            tension: 100,
            friction: 5,
            useNativeDriver: true,
          }),
          Animated.timing(checkmarkOpacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
        // Content fade in
        Animated.delay(100),
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Reset animations
      successScale.setValue(0);
      successOpacity.setValue(0);
      checkmarkScale.setValue(0);
      checkmarkOpacity.setValue(0);
      contentOpacity.setValue(0);
    }
  }, [showSuccessScreen]);

  const handleSubmit = async () => {
    let authToken: string | null = null;
    let user: any = null;
    try {
      if (!phoneNumber || !password) {
        showFeedback('error', "Please fill all fields");
        return;
      }

      const digits = phoneNumber.replace(/\D/g, '');
      const fullPhone = `${selectedCountry.dialCode}${digits}`;

      setIsLoading(true);

      const inputParams = {
        username: fullPhone,
        password: password,
      };
      console.log('Input Parameters:', inputParams);

      // Step 1: Authenticate with authType 'local'
      const authResponse = await authService.authenticate(AuthType.local, inputParams);

      console.log("This is the auth response", authResponse)
      authToken = authResponse.authToken;
      console.log("This is the client side authToken", authToken)
      user = authResponse.user;
      console.log("This is the user", user)

      // Strict Role Check: Only Allow Customers
      if (user.role !== UserRole.CUSTOMER) {
        showFeedback('error', 'Access Denied: Only customers can log in to this application.');
        setIsLoading(false);
        return;
      }

      if (!authToken) {
        throw new Error('Failed to get authToken');
      }

      // In development, force login to avoid stale-session conflicts
      // during frequent restarts. Production keeps the existing prompt flow.
      if (__DEV__) {
        await session.start(authToken, true);
      } else {
        await session.start(authToken);
      }

      // Prompt for location permission/services on successful login.
      void ensureLocationEnabledAndPermissions({ showAlerts: true }).catch(() => {});
      if (user?._id) {
        pushNotificationService.registerPushToken(user._id).catch((err) =>
          console.warn("[SignIn] Push token registration failed:", err)
        );
      }
      console.log("This is the user object", user);
      const hasLoggedInKey = `user_${user._id}_has_logged_in`;
      const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));

      if (isFirstLogin) {
        await AsyncStorage.setItem(hasLoggedInKey, 'true');
      }

      // Check if user can claim a referral (one-time per user)
      try {
        const canClaimResult = await referralService.canClaim();
        if (canClaimResult.canClaim) {
          // User hasn't used a referral code yet - show modal to let them enter one
          setPendingNavigation({
            onboardingCompleted: user.onboardingCompleted,
            fullPhone: fullPhone,
          });
          setUserName(user.name || fullPhone);
          setShowReferralModal(true);
          return; // Don't proceed with normal flow, wait for modal
        }
      } catch (refErr) {
        // If check fails, just continue without showing modal
        console.warn("[SignIn] Referral can-claim check failed:", refErr);
      }

      // Show professional animated success screen immediately
      setUserName(user.name || fullPhone);
      setShowSuccessScreen(true);

      // Navigate after showing success screen - keep success visible during navigation
      setTimeout(() => {
        if (user.onboardingCompleted) {
          navigation.reset({
            index: 0,
            routes: [{ name: "AppTabs", params: { screen: "home" } }],
          });
        } else {
          navigation.reset({
            index: 0,
            routes: [{ name: "AgeVerification" }],
          });
        }
        // Hide success screen only after navigation completes
        setTimeout(() => {
          setShowSuccessScreen(false);
        }, 500);
      }, 2000);
    } catch (err: any) {
      // Log for debugging only; never expose raw error to user
      const status = err?.response?.status;
      if (__DEV__) console.warn('Login failed:', status, err?.response?.data?.message ?? err?.message);

      // Handle session conflict (another active session exists)
      if (err.response && err.response.status === 409 && err.response.data.code === 'SESSION_CONFLICT') {
        console.log('Session conflict detected - prompting user to force login');
        // Prompt the user to force login (invalidate other sessions) or cancel
        showAlert(
          'Session Conflict',
          'An active session already exists for this account. Do you want to force login and invalidate other sessions?',
          'confirm',
          async () => {
            try {
              setIsLoading(true);
              if (!authToken) {
                throw new Error('Auth token not available to force login');
              }
              await session.start(authToken, true);

              // Prompt for location permission/services on forced login.
              void ensureLocationEnabledAndPermissions({ showAlerts: true }).catch(() => {});
              if (user?._id) {
                pushNotificationService.registerPushToken(user._id).catch((err) =>
                  console.warn("[SignIn] Push token registration failed:", err)
                );
              }
              // after forcing login, mark first login and navigate
              const hasLoggedInKey = `user_${user?._id}_has_logged_in`;
              if (user && !(await AsyncStorage.getItem(hasLoggedInKey))) {
                await AsyncStorage.setItem(hasLoggedInKey, 'true');
              }
              // Show professional animated success screen
              setUserName(user?.name || user?.phone || phoneNumber);
              setShowSuccessScreen(true);

              setTimeout(() => {
                const targetRoute = user?.onboardingCompleted
                  ? { name: 'AppTabs', params: { screen: 'home' } }
                  : { name: 'AgeVerification' };

                navigation.reset({ index: 0, routes: [targetRoute] as any });
                setTimeout(() => {
                  setShowSuccessScreen(false);
                }, 500);
              }, 2000);
            } catch (forceErr: any) {
              console.error('Force login failed:', forceErr);
              showFeedback('error', forceErr?.message || 'Unable to force login');
            } finally {
              setIsLoading(false);
            }
          }
        );
        return;
      }

      // Also check for the custom error when user chose to stay logged in elsewhere
      if (err.name === 'SESSION_CONFLICT_USER_CHOICE') {
        return; // Don't show the credentials error message
      }

      // Use only server message or friendly fallback; never show raw Axios/network error to user
      const errorMessage = err?.response?.data?.message ?? '';
      const isAuthError =
        status === 401 ||
        status === 403 ||
        /invalid|incorrect|wrong|password|email|credentials|authentication|username/i.test(errorMessage);

      const userMessage = isAuthError
        ? 'Invalid mobile number or password. Please check and try again.'
        : (errorMessage && !/request failed|status code|network error/i.test(errorMessage))
          ? errorMessage
          : 'Unable to sign in. Please check your connection and try again.';

      showFeedback('error', userMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#061a10" />
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
        duration={4000}
      />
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
            colors={['#061a10', '#0a3328', '#0d5547']}
            locations={[0, 0.45, 1]}
            start={{ x: 0.4, y: 0 }}
            end={{ x: 0.6, y: 1 }}
            style={styles.gradientHeader}
          >
            <StaticDecoration />
            <View style={styles.headerContent}>
              <View style={styles.logoMark}>
                <FindLogo findSize={52} tagSize={13} />
              </View>
              <Text style={styles.headerTitle}>Welcome Back!</Text>
              <Text style={styles.headerSubtitle}>Sign in to your account</Text>
            </View>
          </LinearGradient>

          <View style={styles.formContainer}>
            <View style={styles.formCard}>
              <View
                style={[styles.inputWrapper, emailOrPhoneFocused && styles.inputFocused]}
              >
                <View style={styles.phoneInputRow}>
                  <CountryCodePicker
                    selectedCountry={selectedCountry}
                    onSelect={setSelectedCountry}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Mobile number"
                    placeholderTextColor="#94a3b8"
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
                    onFocus={() => setEmailOrPhoneFocused(true)}
                    onBlur={() => setEmailOrPhoneFocused(false)}
                    keyboardType="phone-pad"
                    autoCapitalize="none"
                  />
                </View>
              </View>

              <View
                style={[
                  styles.inputWrapper,
                  passwordFocused && styles.inputFocused,
                ]}
              >
                <View style={styles.inputIconContainer}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color={passwordFocused ? "#166534" : "#94a3b8"}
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
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeIcon}
                >
                  <Ionicons
                    name={showPassword ? "eye-outline" : "eye-off-outline"}
                    size={20}
                    color="#94a3b8"
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={() => navigation.navigate("forgot-password" as any)}
                style={styles.forgotButton}
              >
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.primaryButton, styles.gradientButton, { backgroundColor: '#166534' }, isLoading && styles.buttonDisabled]}
                onPress={handleSubmit}
                activeOpacity={0.9}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>Sign In</Text>
                )}
              </TouchableOpacity>

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity style={styles.googleButton} activeOpacity={0.9}>
                <Image
                  source={{
                    uri: "https://cdn-icons-png.flaticon.com/512/300/300221.png",
                  }}
                  style={styles.googleLogo}
                />
                <Text style={styles.googleButtonText}>Continue with Google</Text>
              </TouchableOpacity>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Don't have an account? </Text>
                <TouchableOpacity onPress={() => navigation.navigate("sign-up" as any)}>
                  <Text style={styles.linkText}>Sign Up</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {/* Custom Alert - Only for errors and confirmations */}
      <CustomAlert
        visible={alertConfig.visible && alertConfig.type !== 'success'}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={hideAlert}
        onConfirm={alertConfig.onConfirm}
        confirmText="Yes, Force Login"
        cancelText="Cancel"
      />

      {/* Referral Code Modal - Shown to users who can claim a referral */}
      <Modal
        visible={showReferralModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleSkipReferral}
        statusBarTranslucent={true}
      >
        <View style={referralModalStyles.overlay}>
          <View style={referralModalStyles.modalContainer}>
            {/* Gift Icon */}
            <View style={referralModalStyles.iconContainer}>
              <Ionicons name="gift" size={40} color="#FFFFFF" />
            </View>

            {/* Title */}
            <Text style={referralModalStyles.title}>Have a Referral Code?</Text>
            <Text style={referralModalStyles.subtitle}>
              Enter a friend's code to earn $20 when you scan your first receipt!
            </Text>

            {/* Input */}
            <View style={referralModalStyles.inputContainer}>
              <Ionicons name="ticket-outline" size={20} color="#64748B" style={{ marginRight: 12 }} />
              <TextInput
                style={referralModalStyles.input}
                placeholder="Enter referral code (e.g., FIND-ABC123)"
                placeholderTextColor="#94A3B8"
                value={referralCode}
                onChangeText={(text) => setReferralCode(text.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={15}
              />
            </View>

            {/* Hint */}
            {referralCode.length > 0 && (
              <View style={referralModalStyles.hintContainer}>
                <Ionicons name="information-circle" size={16} color="#16A34A" />
                <Text style={referralModalStyles.hintText}>
                  You'll get $20 after your first receipt scan!
                </Text>
              </View>
            )}

            {/* Buttons */}
            <View style={referralModalStyles.buttonRow}>
              <TouchableOpacity
                style={referralModalStyles.skipButton}
                onPress={handleSkipReferral}
                disabled={referralLoading}
              >
                <Text style={referralModalStyles.skipButtonText}>Skip</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  referralModalStyles.applyButton,
                  (!referralCode.trim() || referralLoading) && referralModalStyles.buttonDisabled,
                ]}
                onPress={handleReferralSubmit}
                disabled={!referralCode.trim() || referralLoading}
              >
                {referralLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={referralModalStyles.applyButtonText}>Apply Code</Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Skip hint */}
            <Text style={referralModalStyles.skipHint}>
              Don't have a code? You can skip this step.
            </Text>
          </View>
        </View>
      </Modal>

      {/* Professional Animated Success Screen */}
      <Modal
        visible={showSuccessScreen}
        transparent={true}
        animationType="none"
        onRequestClose={() => { }}
        statusBarTranslucent={true}
        hardwareAccelerated={true}
      >
        <View style={successStyles.overlay}>
          <LinearGradient
            colors={['#061a10', '#0a3328', '#0d5547']}
            locations={[0, 0.45, 1]}
            start={{ x: 0.4, y: 0 }}
            end={{ x: 0.6, y: 1 }}
            style={successStyles.gradientBackground}
          >
            <Animated.View
              style={[
                successStyles.successContainer,
                {
                  opacity: successOpacity,
                  transform: [{ scale: successScale }],
                },
              ]}
            >
              {/* Animated Checkmark */}
              <Animated.View
                style={[
                  successStyles.checkmarkContainer,
                  {
                    transform: [{ scale: checkmarkScale }],
                    opacity: checkmarkOpacity,
                  },
                ]}
              >
                <View style={[successStyles.checkmarkCircle, { backgroundColor: '#10B981' }]}>
                  <View style={successStyles.checkmarkInner}>
                    <Ionicons name="checkmark" size={64} color="#FFFFFF" />
                  </View>
                </View>
              </Animated.View>

              {/* Success Content */}
              <Animated.View
                style={[
                  successStyles.contentContainer,
                  {
                    opacity: contentOpacity,
                  },
                ]}
              >
                <Text style={successStyles.successTitle}>Welcome Back!</Text>
                <Text style={successStyles.successSubtitle}>
                  {userName ? `Signed in as ${userName}` : 'Successfully signed in'}
                </Text>
                <View style={successStyles.successIconContainer}>
                  <Ionicons name="star" size={20} color="#FFFFFF" />
                  <Ionicons name="star" size={24} color="#FFFFFF" style={{ marginHorizontal: 8 }} />
                  <Ionicons name="star" size={20} color="#FFFFFF" />
                </View>
              </Animated.View>
            </Animated.View>
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
};

const successStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#061a10',
  },
  gradientBackground: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  checkmarkContainer: {
    marginBottom: 40,
  },
  checkmarkCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 20,
  },
  checkmarkInner: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  contentContainer: {
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 12,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    marginBottom: 24,
  },
  successIconContainer: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// Referral Modal Styles
const referralModalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#166534',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    width: '100%',
    marginBottom: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    letterSpacing: 1,
  },
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 20,
    gap: 6,
  },
  hintText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#16A34A',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginBottom: 16,
  },
  skipButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#64748B',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: '#166534',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  skipHint: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    textAlign: 'center',
  },
});

export default SignIn;
