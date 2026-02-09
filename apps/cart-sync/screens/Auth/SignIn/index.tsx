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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { styles } from "../styles"
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { authService, session, userService } from "../../../services";
import { AuthType, UserRole } from "@adipeli/shared-types/src/user";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFeedback } from "../../../components/FeedbackSystem";
import { authenticateWithGoogle } from "../../../utils/googleAuth";
import SessionConflictDialog, { SessionConflictInfo } from "../../../components/SessionConflictDialog";
import { useSession } from "../../../contexts/SessionContext";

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
  const [screen, setScreen] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Session conflict state
  const [showSessionConflict, setShowSessionConflict] = useState(false);
  const [sessionConflictInfo, setSessionConflictInfo] = useState<SessionConflictInfo | null>(null);
  const [pendingAuthToken, setPendingAuthToken] = useState<string | null>(null);
  const [pendingUser, setPendingUser] = useState<any>(null);
  const [isForceLoginLoading, setIsForceLoginLoading] = useState(false);
  
  const otpRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const navigation = useNavigation<NavProp>();
  const feedback = useFeedback();
  const { refreshSession } = useSession();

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

      // Show success notification
      feedback.success(`Welcome! Signed in as ${user.name || email}`);

      // Wait a bit longer to ensure SessionContext is updated and user data is ready
      setTimeout(() => {
        try {
          navigation.reset({
            index: 0,
            routes: [{ name: "AppTabs", params: { screen: "home" } }],
          });
        } catch (navError) {
          console.log('[SignIn] Navigation error handled silently:', navError);
        }
      }, 500);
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
      
      feedback.success(`Welcome! Signed in as ${user.name || email}`);

      setTimeout(() => {
        try {
          navigation.reset({
            index: 0,
            routes: [{ name: "AppTabs", params: { screen: "home" } }],
          });
        } catch (navError) {
          console.log('[SignIn] Navigation error handled silently:', navError);
        }
      }, 500);
    } catch (err: any) {
      console.error('[SignIn] Force login error:', err);
      
      // If the authToken expired, re-authenticate and try again
      if (err?.response?.status === 401 || err?.message?.includes('expired')) {
        try {
          const authResponse = await authService.authenticate(AuthType.local, {
            username: email,
            password: password,
          });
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
          
          feedback.success(`Welcome! Signed in as ${authResponse.user?.name || email}`);
          
          setTimeout(() => {
            navigation.reset({
              index: 0,
              routes: [{ name: "AppTabs", params: { screen: "home" } }],
            });
          }, 500);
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
                <Image
                  source={require("../../../assets/cart-sync.png")}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.headerTitle}>Welcome!</Text>
              <Text style={styles.headerSubtitle}>Sign in to continue</Text>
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
    </View>
  );
};

export default SignIn;
