import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
  Image,
  ActivityIndicator,
  Animated,
  Modal,
  useWindowDimensions,
} from "react-native";
import FindLogo from "../../../components/FindLogo";
import CustomAlert from "../../../components/CustomAlert";
import Toast, { ToastType } from "../../../components/Toast";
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
} from "../authTheme";
import { colors } from "../../../theme/colors";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { authService, session, pushNotificationService } from "../../../services";
import { AuthType, UserRole } from "@adipeli/shared-types/src/user";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ensureLocationEnabledAndPermissions } from "../../../utils/ensureLocationPermission";
import { authenticateWithGoogle } from "../../../utils/googleAuth";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const SignIn = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [userName, setUserName] = useState("");
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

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

  useEffect(() => {
    if (showSuccessScreen) {
      successOpacity.setValue(1);
      successScale.setValue(1);

      Animated.sequence([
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
        Animated.delay(100),
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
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
      if (!email || !password) {
        showFeedback('error', "Please fill all fields");
        return;
      }

      setIsLoading(true);

      const inputParams = {
        username: email.trim().toLowerCase(),
        password: password,
      };
      console.log('Input Parameters:', inputParams);

      const authResponse = await authService.authenticate(AuthType.local, inputParams);

      console.log("This is the auth response", authResponse)
      authToken = authResponse.authToken;
      console.log("This is the client side authToken", authToken)
      user = authResponse.user;
      console.log("This is the user", user)

      if (user.role !== UserRole.CUSTOMER) {
        showFeedback('error', 'Access Denied: Only customers can log in to this application.');
        setIsLoading(false);
        return;
      }

      if (!authToken) {
        throw new Error('Failed to get authToken');
      }

      if (__DEV__) {
        await session.start(authToken, true);
      } else {
        await session.start(authToken);
      }

      void ensureLocationEnabledAndPermissions({ showAlerts: true }).catch(() => { });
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

      setUserName(user.name || email);
      setShowSuccessScreen(true);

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
        setTimeout(() => {
          setShowSuccessScreen(false);
        }, 500);
      }, 2000);
    } catch (err: any) {
      const status = err?.response?.status;
      if (__DEV__) console.warn('Login failed:', status, err?.response?.data?.message ?? err?.message);

      if (err.response && err.response.status === 409 && err.response.data.code === 'SESSION_CONFLICT') {
        console.log('Session conflict detected - prompting user to force login');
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

              void ensureLocationEnabledAndPermissions({ showAlerts: true }).catch(() => { });
              if (user?._id) {
                pushNotificationService.registerPushToken(user._id).catch((err) =>
                  console.warn("[SignIn] Push token registration failed:", err)
                );
              }
              const hasLoggedInKey = `user_${user?._id}_has_logged_in`;
              if (user && !(await AsyncStorage.getItem(hasLoggedInKey))) {
                await AsyncStorage.setItem(hasLoggedInKey, 'true');
              }
              setUserName(user?.name || user?.email || email);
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

      if (err.name === 'SESSION_CONFLICT_USER_CHOICE') {
        return;
      }

      const errorMessage = err?.response?.data?.message ?? '';
      const isAuthError =
        status === 401 ||
        status === 403 ||
        /invalid|incorrect|wrong|password|email|credentials|authentication|username/i.test(errorMessage);

      const userMessage = isAuthError
        ? 'Invalid email or password. Please check and try again.'
        : (errorMessage && !/request failed|status code|network error/i.test(errorMessage))
          ? errorMessage
          : 'Unable to sign in. Please check your connection and try again.';

      showFeedback('error', userMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      const googleUser = await authenticateWithGoogle();

      if (!googleUser.idToken) {
        throw new Error("No ID token received from Google");
      }

      const authResponse = await authService.authenticate(AuthType.google, {
        idToken: googleUser.idToken,
        clientApp: 'find',
      });

      const authToken = authResponse.authToken;
      const user = authResponse.user;
      if (!authToken || !user) {
        throw new Error('Authentication failed');
      }

      if (user.role !== UserRole.CUSTOMER) {
        showFeedback('error', 'Access Denied: Only customers can log in to this application.');
        return;
      }

      if (__DEV__) {
        await session.start(authToken, true);
      } else {
        await session.start(authToken);
      }

      void ensureLocationEnabledAndPermissions({ showAlerts: true }).catch(() => { });
      if (user?._id) {
        pushNotificationService.registerPushToken(user._id).catch((err) =>
          console.warn("[SignIn] Push token registration failed:", err)
        );
      }
      const hasLoggedInKey = `user_${user._id}_has_logged_in`;
      const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));
      if (isFirstLogin) {
        await AsyncStorage.setItem(hasLoggedInKey, 'true');
      }
      setUserName(user.name || googleUser.email);
      setShowSuccessScreen(true);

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
        setTimeout(() => setShowSuccessScreen(false), 500);
      }, 2000);
    } catch (err: any) {
      const errorCode = err?.response?.data?.code;
      const errorMessage = err?.response?.data?.message || err?.message || "Google sign in failed";

      if (String(errorMessage).toLowerCase().includes('cancelled')) {
        return;
      }

      if (errorCode === 'LINK_REQUIRED') {
        showAlert(
          'Link Google Account',
          'This email already has a password account. Sign in with password first, then link Google from settings.',
          'info'
        );
        return;
      }

      showFeedback('error', errorMessage);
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
        duration={4000}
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
              <View style={styles.logoMark}>
                <FindLogo findSize={72} tagSize={13} />
              </View>
              <Text style={styles.headerTitle}>Welcome Back!</Text>
              <Text style={styles.headerSubtitle}>Sign in to your account</Text>

              <View style={styles.formContainer}>
                <View style={styles.formCard}>
                  <View
                    style={[styles.inputWrapper, emailFocused && styles.inputFocused]}
                  >
                    <View style={styles.inputIconContainer}>
                      <Ionicons
                        name="mail-outline"
                        size={20}
                        color={emailFocused ? colors.primary : "#9CA3AF"}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Email"
                      placeholderTextColor="#9CA3AF"
                      value={email}
                      onChangeText={setEmail}
                      onFocus={() => setEmailFocused(true)}
                      onBlur={() => setEmailFocused(false)}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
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
                        color={passwordFocused ? colors.primary : "#9CA3AF"}
                      />
                    </View>
                    <TextInput
                      style={styles.input}
                      placeholder="Password"
                      placeholderTextColor="#9CA3AF"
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
                        color="#9CA3AF"
                      />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    onPress={() => navigation.navigate("forget-password" as any)}
                    style={styles.forgotButton}
                  >
                    <Text style={styles.forgotText}>Forgot Password?</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.primaryButton, isLoading && styles.buttonDisabled]}
                    onPress={handleSubmit}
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
                        <Text style={styles.primaryButtonText}>Sign In</Text>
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
                    activeOpacity={0.9}
                    disabled={isLoading}
                    onPress={handleGoogleSignIn}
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
                    <Text style={styles.footerText}>Don't have an account? </Text>
                    <TouchableOpacity onPress={() => navigation.navigate("sign-up" as any)}>
                      <Text style={styles.linkText}>Sign Up</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
          </LinearGradient>
        </AuthKeyboardAwareScrollView>
      </View>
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
            colors={[...PRIMARY_CTA_GRADIENT]}
            locations={[...PRIMARY_CTA_LOCATIONS]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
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
              <Animated.View
                style={[
                  successStyles.checkmarkContainer,
                  {
                    transform: [{ scale: checkmarkScale }],
                    opacity: checkmarkOpacity,
                  },
                ]}
              >
                <View style={[successStyles.checkmarkCircle, { backgroundColor: colors.primary }]}>
                  <View style={successStyles.checkmarkInner}>
                    <Ionicons name="checkmark" size={64} color="#FFFFFF" />
                  </View>
                </View>
              </Animated.View>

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
    backgroundColor: colors.primary,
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
    shadowColor: colors.primary,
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

export default SignIn;
