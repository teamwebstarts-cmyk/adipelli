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
  BackHandler,
  Animated,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { styles } from "../styles"
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { authService, session, userService, pushNotificationService } from "../../../services";
import { AuthType, UserRole } from "@adipeli/shared-types/src/user";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFeedback } from "../../../components/FeedbackSystem";
import { authenticateWithGoogle } from "../../../utils/googleAuth";
import SessionConflictDialog, { SessionConflictInfo } from "../../../components/SessionConflictDialog";
import { useSession } from "../../../contexts/SessionContext";
import Toast, { ToastType } from "../../../components/Toast";
import CustomAlert from "../../../components/CustomAlert";

type NavProp = NativeStackNavigationProp<RootStackParamList>;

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

const SignIn = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [userName, setUserName] = useState("");
  
  // Session conflict state
  const [showSessionConflict, setShowSessionConflict] = useState(false);
  const [sessionConflictInfo, setSessionConflictInfo] = useState<SessionConflictInfo | null>(null);
  const [pendingAuthToken, setPendingAuthToken] = useState<string | null>(null);
  const [pendingUser, setPendingUser] = useState<any>(null);
  const [isForceLoginLoading, setIsForceLoginLoading] = useState(false);
  
  const navigation = useNavigation<NavProp>();
  const feedback = useFeedback();
  const { refreshSession } = useSession();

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

  // Prevent back navigation to authenticated screens after logout
  // This is critical for security - users should not be able to go back to the app after logging out
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      // Exit the app when back is pressed on sign-in screen
      // This prevents users from navigating back to authenticated screens after logout
      BackHandler.exitApp();
      return true; // Prevent default back behavior
    });

    return () => backHandler.remove();
  }, []);

  // Helper function to complete login after authentication
  const completeLogin = async (authToken: string, user: any, forceLogin: boolean = false) => {
    try {
      // Start session with force flag
      await session.start(authToken, forceLogin);
      
      // Refresh SessionContext to update isLoggedIn state
      // This ensures App.tsx knows user is logged in before navigation
      try {
        await refreshSession();
      } catch (refreshError) {
        console.warn('[SignIn] Error refreshing session context:', refreshError);
        // Continue anyway - session is started, context will catch up
      }
      
      const hasLoggedInKey = `user_${user._id}_has_logged_in`;
      const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));

      if (isFirstLogin) {
        await AsyncStorage.setItem(hasLoggedInKey, 'true');
      }

      // Show professional animated success screen immediately
      setUserName(user.name || email);
      setShowSuccessScreen(true);

      // Navigate after showing success screen - keep success visible during navigation
      setTimeout(() => {
        try {
          navigation.reset({
            index: 0,
            routes: [{ name: "AppTabs", params: { screen: "home" } }],
          });
          // Hide success screen only after navigation completes
          setTimeout(() => {
            setShowSuccessScreen(false);
          }, 500);
        } catch (navError) {
          console.log('[SignIn] Navigation error handled silently:', navError);
          setShowSuccessScreen(false);
        }
      }, 2000);
    } catch (sessionErr: any) {
      
      
      // Check if this is a session conflict during session.start
      if (sessionErr.response?.status === 409 && sessionErr.response?.data?.code === 'SESSION_CONFLICT') {
        const conflictData = sessionErr.response.data;
        console.log('[SignIn] Session conflict detected:', conflictData);
        
        // Store the auth token and user for later use
        setPendingAuthToken(authToken);
        setPendingUser(user);
        setSessionConflictInfo({
          existingSession: conflictData.existingSession,
          userId: conflictData.userId,
          description: conflictData.description,
        });
        setShowSessionConflict(true);
      } else {
        throw sessionErr;
      }
    }
  };

  // Handle force login (continue here)
  const handleForceLogin = async () => {
    setIsForceLoginLoading(true);
    try {
      // Re-authenticate to get a fresh authToken (in case the previous one expired)
      let authToken = pendingAuthToken;
      let user = pendingUser;
      
      // If we don't have pending credentials, try to re-authenticate
      if (!authToken || !user) {
        if (!email || !password) {
          feedback.error("Login session expired. Please enter your credentials again.");
          setShowSessionConflict(false);
          setIsForceLoginLoading(false);
          return;
        }
        
        // Re-authenticate to get fresh tokens
        try {
          const authResponse = await authService.authenticate(AuthType.local, {
            username: email,
            password: password,
          });
          authToken = authResponse.authToken;
          user = authResponse.user;
        } catch (authErr: any) {
          console.error('[SignIn] Re-authentication failed:', authErr);
          feedback.error("Authentication failed. Please try again.");
          setShowSessionConflict(false);
          setIsForceLoginLoading(false);
          return;
        }
      }

      // Strict Role Check: Only Allow Owners and Store Managers
      if (user.role === UserRole.CUSTOMER) {
        try {
          await session.end();
        } catch (e) {
          // Ignore errors
        }
        showFeedback('error', 'Access Denied: This app is for store owners and managers only. Customers should use the Find app.');
        setShowSessionConflict(false);
        setIsForceLoginLoading(false);
        return;
      }

      // Start session with force=true to invalidate other sessions
      await session.start(authToken, true);
      
      // Refresh SessionContext to update isLoggedIn state
      try {
        await refreshSession();
      } catch (refreshError) {
        console.warn('[SignIn] Error refreshing session context:', refreshError);
      }
      
      const hasLoggedInKey = `user_${user._id}_has_logged_in`;
      const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));

      if (isFirstLogin) {
        await AsyncStorage.setItem(hasLoggedInKey, 'true');
      }

      // Close dialog and navigate
      setShowSessionConflict(false);
      setPendingAuthToken(null);
      setPendingUser(null);
      setSessionConflictInfo(null);
      
      // Show professional animated success screen
      setUserName(user.name || email);
      setShowSuccessScreen(true);

      setTimeout(() => {
        try {
          navigation.reset({
            index: 0,
            routes: [{ name: "AppTabs", params: { screen: "home" } }],
          });
          setTimeout(() => {
            setShowSuccessScreen(false);
          }, 500);
        } catch (navError) {
          console.log('[SignIn] Navigation error handled silently:', navError);
          setShowSuccessScreen(false);
        }
      }, 2000);
    } catch (err: any) {
      console.error('[SignIn] Force login error:', err);
      
      // If the authToken expired, re-authenticate and try again
      if (err?.response?.status === 401 || err?.message?.includes('expired')) {
        try {
          const authResponse = await authService.authenticate(AuthType.local, {
            username: email,
            password: password,
          });
          
          // Strict Role Check: Only Allow Owners and Store Managers
          if (authResponse.user?.role === UserRole.CUSTOMER) {
            try {
              await session.end();
            } catch (e) {
              // Ignore errors
            }
            showFeedback('error', 'Access Denied: This app is for store owners and managers only. Customers should use the Find app.');
            setShowSessionConflict(false);
            setIsForceLoginLoading(false);
            return;
          }
          
          await session.start(authResponse.authToken, true);
          
          // Refresh SessionContext to update isLoggedIn state
          try {
            await refreshSession();
          } catch (refreshError) {
            console.warn('[SignIn] Error refreshing session context:', refreshError);
          }
          
          setShowSessionConflict(false);
          setPendingAuthToken(null);
          setPendingUser(null);
          setSessionConflictInfo(null);
          
          // Show professional animated success screen
          setUserName(authResponse.user?.name || email);
          setShowSuccessScreen(true);
          
          setTimeout(() => {
            try {
              navigation.reset({
                index: 0,
                routes: [{ name: "AppTabs", params: { screen: "home" } }],
              });
              setTimeout(() => {
                setShowSuccessScreen(false);
              }, 500);
            } catch (navError) {
              console.log('[SignIn] Navigation error handled silently:', navError);
              setShowSuccessScreen(false);
            }
          }, 2000);
          return;
        } catch (retryErr) {
          console.error('[SignIn] Retry also failed:', retryErr);
        }
      }
      
      feedback.error("Failed to login. Please try again.");
    } finally {
      setIsForceLoginLoading(false);
    }
  };

  // Handle stay logged in (cancel login on this device)
  const handleStayLoggedIn = () => {
    setShowSessionConflict(false);
    setPendingAuthToken(null);
    setPendingUser(null);
    setSessionConflictInfo(null);
    feedback.info("Login cancelled. Your other session remains active.");
  };

  const handleSubmit = async () => {
    try {
      if (!email || !password) {
        feedback.error("Please fill all fields");
        return;
      }

      setIsLoading(true);

      // Clear any existing local session before signing in
      try {
        await session.end();
      } catch (sessionError: any) {
        // Ignore session errors - might not have an active session
        console.log("[SignIn] No existing session to clear or error clearing:", sessionError?.message);
      }

      // Adjust the input data to match the server's expected format
      const inputParams = {
        username: email,
        password: password,
      };
      console.log('Input Parameters:', inputParams);

      // Step 1: Authenticate with authType 'local'
      const authResponse = await authService.authenticate(AuthType.local, inputParams);

      console.log("This is the auth response", authResponse);
      const authToken = authResponse.authToken;
      const user = authResponse.user;

      if (!authToken) {
        throw new Error('Failed to get authToken');
      }

      // Strict Role Check: Only Allow Owners and Store Managers
      // Block Customers from accessing this seller app
      if (user.role === UserRole.CUSTOMER) {
        // Clear any session that might have started
        try {
          await session.end();
        } catch (e) {
          // Ignore errors
        }
        showFeedback('error', 'Access Denied: This app is for store owners and managers only. Customers should use the Find app.');
        setIsLoading(false);
        return;
      }

      // Step 2: Try to start session WITHOUT force first
      // This will check for existing sessions
      await completeLogin(authToken, user, false);
      
    } catch (err: any) {
      console.error('Login error:', err);

      // Check if this is a session conflict error from session.start
      if (err.response?.status === 409 && err.response?.data?.code === 'SESSION_CONFLICT') {
        // Session conflict already handled in completeLogin
        // This is a fallback in case it wasn't caught there
        const conflictData = err.response.data;
        console.log('[SignIn] Session conflict in main handler:', conflictData);
        
        // We need to re-authenticate to get a fresh token
        try {
          const authResponse = await authService.authenticate(AuthType.local, {
            username: email,
            password: password,
          });
          
          // Strict Role Check: Only Allow Owners and Store Managers
          if (authResponse.user?.role === UserRole.CUSTOMER) {
            try {
              await session.end();
            } catch (e) {
              // Ignore errors
            }
            showFeedback('error', 'Access Denied: This app is for store owners and managers only. Customers should use the Find app.');
            setIsLoading(false);
            return;
          }
          
          setPendingAuthToken(authResponse.authToken);
          setPendingUser(authResponse.user);
          setSessionConflictInfo({
            existingSession: conflictData.existingSession,
            userId: conflictData.userId,
            description: conflictData.description,
          });
          setShowSessionConflict(true);
        } catch (authErr) {
          feedback.error("Authentication failed. Please try again.");
        }
        return;
      }

      // Check for authentication errors (401, 403, or specific error messages)
      const status = err?.response?.status;
      const errorMessage = err?.response?.data?.message || err?.message || '';

      let errorText1 = "Sign In Failed";
      let errorText2 = "Invalid credentials";

      // Check if it's an authentication error (wrong email/password)
      if (status === 401 || status === 403 ||
        errorMessage.toLowerCase().includes('invalid') ||
        errorMessage.toLowerCase().includes('incorrect') ||
        errorMessage.toLowerCase().includes('wrong') ||
        errorMessage.toLowerCase().includes('password') ||
        errorMessage.toLowerCase().includes('email') ||
        errorMessage.toLowerCase().includes('credentials') ||
        errorMessage.toLowerCase().includes('authentication failed') ||
        errorMessage.toLowerCase().includes('username')) {
        errorText1 = "Invalid Credentials";
        errorText2 = "You have entered wrong email or password. Please verify and try again.";
      } else if (errorMessage) {
        errorText2 = errorMessage;
      }

      feedback.error(`${errorText1}: ${errorText2}`);
    } finally {
      setIsLoading(false);
    }
  };
  // Store pending Google auth data for session conflict handling
  const [pendingGoogleEmail, setPendingGoogleEmail] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);

      // Authenticate with Google
      const googleUser = await authenticateWithGoogle();
      console.log("Google user info:", googleUser);

      if (!googleUser.idToken) {
        throw new Error("No ID token received from Google");
      }

      // Authenticate with backend using the ID token
      // The backend will verify the token and either login or register the user
      const authResponse = await authService.authenticate(AuthType.google, {
        idToken: googleUser.idToken,
      });

      const authToken = authResponse.authToken;
      const user = authResponse.user;

      if (!authToken || !user) {
        throw new Error("Authentication failed");
      }

      // Strict Role Check: Only Allow Owners and Store Managers
      // Block Customers from accessing this seller app
      if (user.role === UserRole.CUSTOMER) {
        // Clear any session that might have started
        try {
          await session.end();
        } catch (e) {
          // Ignore errors
        }
        showFeedback('error', 'Access Denied: This app is for store owners and managers only. Customers should use the Find app.');
        setIsLoading(false);
        return;
      }

      // Store Google email for display in case of conflict
      setPendingGoogleEmail(googleUser.email || user.email);

      // Try to start session WITHOUT force first to check for conflicts
      await completeLogin(authToken, user, false);

    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message || err?.message || "Google sign in failed";

      // Handle User Cancellation (Normal behavior)
      if (errorMessage.includes("cancelled")) {
        console.log('Google sign-in cancelled by user');
        return;
      }

      // Handle Dismissal (Possible config issue)
      if (errorMessage.includes("dismissed")) {
        console.warn('Google sign-in dismissed:', errorMessage);
        feedback.error("Sign-in dismissed. Please try again or check your network.");
        return;
      }

      // Check if this is a session conflict error
      if (err.response?.status === 409 && err.response?.data?.code === 'SESSION_CONFLICT') {
        const conflictData = err.response.data;
        console.log('[SignIn] Google auth session conflict:', conflictData);
        
        // For Google auth, we can't easily re-authenticate without user interaction
        // So show the conflict dialog with what we have
        setSessionConflictInfo({
          existingSession: conflictData.existingSession,
          userId: conflictData.userId,
          description: conflictData.description,
        });
        setShowSessionConflict(true);
        return;
      }

      // Handle "already exists" / conflicting account cases
      const lowerErrorMessage = String(errorMessage).toLowerCase();
      if (
        lowerErrorMessage.includes("already exists") ||
        (lowerErrorMessage.includes("email") && lowerErrorMessage.includes("phone"))
      ) {
        feedback.error(
          "This email is already registered. If you signed up with Google before, please try again. Otherwise, please sign in with your email and password.",
        );
        return;
      }

      // Handle Genuine Errors
      console.error('Google signin error:', err);
      feedback.error(`Google Sign In Failed: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />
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
            colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradientHeader}
          >
            <StaticDecoration />
            <View style={styles.headerContent}>
              <View style={styles.logoCircle}>
                <View style={styles.logoInner}>
                  <Image 
                    source={require("../../../assets/cart-sync.png")} 
                    style={{ width: 120, height: 120 }} 
                    resizeMode="contain"
                  />
                </View>
              </View>
              <Text style={styles.headerTitle}>Welcome Back!</Text>
              <Text style={styles.headerSubtitle}>Sign in to your account</Text>
            </View>
          </LinearGradient>

          <View style={styles.formContainer}>
            <View style={styles.formCard}>
              <View
                style={[styles.inputWrapper, emailFocused && styles.inputFocused]}
              >
                <View style={styles.inputIconContainer}>
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color={emailFocused ? "#8B5CF6" : "#94a3b8"}
                  />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  placeholderTextColor="#94a3b8"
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
                onPress={() => navigation.navigate("forget-password")}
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
                  colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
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
                onPress={handleGoogleSignIn}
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
                <Text style={styles.footerText}>Don't have an account? </Text>
                <TouchableOpacity onPress={() => navigation.navigate("sign-up")}>
                  <Text style={styles.linkText}>Sign Up</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Session Conflict Dialog */}
      <SessionConflictDialog
        visible={showSessionConflict}
        sessionInfo={sessionConflictInfo}
        onContinueHere={handleForceLogin}
        onStayLoggedIn={handleStayLoggedIn}
        isLoading={isForceLoginLoading}
      />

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
            colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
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
                <LinearGradient
                  colors={["#10B981", "#059669"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={successStyles.checkmarkCircle}
                >
                  <View style={successStyles.checkmarkInner}>
                    <Ionicons name="checkmark" size={64} color="#FFFFFF" />
                  </View>
                </LinearGradient>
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
    backgroundColor: '#8B5CF6',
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

export default SignIn;
