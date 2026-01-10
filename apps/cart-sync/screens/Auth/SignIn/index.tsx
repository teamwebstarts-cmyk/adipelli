import React, { useState, useRef } from "react";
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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import {styles} from "../styles"
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { authService, session, userService } from "../../../services";
import { AuthType, UserRole } from "@adipeli/shared-types/src/user";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFeedback } from "../../../components/FeedbackSystem";
import { authenticateWithGoogle } from "../../../utils/googleAuth";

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
  const otpRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const navigation = useNavigation<NavProp>();
  const feedback = useFeedback();

  const handleSubmit = async () => { 
    try {
      if (!email || !password) {
        feedback.error("Please fill all fields");
        return;
      }

      setIsLoading(true);

      // Clear any existing session before signing in to avoid conflicts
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

      console.log("This is the auth response", authResponse)
      const authToken = authResponse.authToken;
      console.log("This is the client side authToken", authToken)
      const user = authResponse.user;
      console.log("This is the user", user)

      if (!authToken) {
        throw new Error('Failed to get authToken');
      }

      // Use force=true to avoid session conflicts - automatically invalidate any existing sessions
      await session.start(authToken, true);
      console.log("This is the user object", user);
      const hasLoggedInKey = `user_${user._id}_has_logged_in`;
      const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));

      if (isFirstLogin) {
        await AsyncStorage.setItem(hasLoggedInKey, 'true');
      }

      // Show success notification
      feedback.success(`Welcome! Signed in as ${user.name || email}`);

      // Navigate immediately with reset to prevent flash
      // Small delay ensures session state is fully updated
      setTimeout(() => {
        try {
          navigation.reset({
            index: 0,
            routes: [{ name: "AppTabs", params: { screen: "home" } }],
          });
        } catch (navError) {
          // Silently handle navigation errors - don't show on UI
          // This can happen if user is already logged in and tries to log in again
          console.log('[SignIn] Navigation error handled silently:', navError);
        }
      }, 200);
    } catch (err: any) {
      console.error('Login error:', err);
      
      // Check if this is a session conflict error
      if (err.response && err.response.status === 409 && err.response.data.code === 'SESSION_CONFLICT') {
        console.log('Session conflict detected - retrying with force=true');
        // Retry with force=true if we haven't already
        try {
          const authResponse = await authService.authenticate(AuthType.local, {
            username: email,
            password: password,
          });
          if (authResponse.authToken) {
            await session.start(authResponse.authToken, true);
            feedback.success(`Welcome! Signed in as ${authResponse.user?.name || email}`);
            setTimeout(() => {
              try {
                navigation.reset({
                  index: 0,
                  routes: [{ name: "AppTabs", params: { screen: "home" } }],
                });
              } catch (navError) {
                // Silently handle navigation errors - don't show on UI
                // This can happen if user is already logged in and tries to log in again
                console.log('[SignIn] Navigation error handled silently:', navError);
              }
            }, 200);
            return;
          }
        } catch (retryError: any) {
          feedback.error("Session conflict. Please try again.");
          return;
        }
      }

      // Also check for the custom error when user chose to stay logged in elsewhere
      if (err.name === 'SESSION_CONFLICT_USER_CHOICE') {
        return; // Don't show the credentials error message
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
  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);

      // Authenticate with Google
      const googleUser = await authenticateWithGoogle();
      console.log("Google user info:", googleUser);

      // Try to authenticate with Google authType
      // Note: The backend expects an authToken, but we'll try to work around this
      // by first checking if user exists, then creating if needed for SignIn flow
      try {
        // Try to create user first - if it fails with "already exists", user exists
        const userDetail = {
          role: UserRole.OWNER,
          name: googleUser.name,
          email: googleUser.email,
          auth: {
            googleId: googleUser.id,
          },
        };

        // Clear any existing session before signing in to avoid conflicts
        try {
          await session.end();
        } catch (sessionError: any) {
          // Ignore session errors - might not have an active session
          console.log("[GoogleSignIn] No existing session to clear or error clearing:", sessionError?.message);
        }

        try {
          // Try to create - if user exists, this will fail
          const createResponse = await userService.add(userDetail);
          
          // If creation succeeds, user didn't exist - sign them in
          // The response structure from backend is { authToken, user }
          const authToken = (createResponse as any).authToken;
          const user = createResponse.user || (createResponse as any).user;
          
          if (authToken && user) {
            // Use force=true to avoid session conflicts
            await session.start(authToken, true);
            
            const hasLoggedInKey = `user_${user._id}_has_logged_in`;
            const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));

            if (isFirstLogin) {
              await AsyncStorage.setItem(hasLoggedInKey, 'true');
            }

            feedback.success(`Welcome! Signed in as ${user.name || googleUser.email}`);

            setTimeout(() => {
              try {
                navigation.reset({
                  index: 0,
                  routes: [{ name: "AppTabs", params: { screen: "home" } }],
                });
              } catch (navError) {
                // Silently handle navigation errors - don't show on UI
                // This can happen if user is already logged in and tries to log in again
                console.log('[SignIn] Navigation error handled silently:', navError);
              }
            }, 200);
          }
        } catch (createError: any) {
          // If user already exists, check the error message
          const errorMessage = createError?.response?.data?.message || createError?.message || '';
          
          if (errorMessage.toLowerCase().includes('already exists') || 
              (errorMessage.toLowerCase().includes('email') && 
               errorMessage.toLowerCase().includes('phone'))) {
            // User exists - this could be a Google user or a local user
            // For now, inform the user to try email/password or contact support
            // In a production app, you'd want to check the authType and handle accordingly
            feedback.error("This email is already registered. If you signed up with Google before, please try again. Otherwise, please sign in with your email and password.");
          } else {
            throw createError;
          }
        }
      } catch (authError: any) {
        console.error('Google signin error:', authError);
        throw authError;
      }
    } catch (err: any) {
      console.error('Google signin error:', err);
      const errorMessage = err?.message || "Google sign in failed";
      if (!errorMessage.includes("cancelled")) {
        feedback.error(`Google Sign In Failed: ${errorMessage}`);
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
                <Ionicons name="flash" size={40} color="#8B5CF6" />
              </View>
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
              onPress={() =>  navigation.navigate("forget-password")}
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
              <TouchableOpacity onPress={() =>  navigation.navigate("sign-up")}>
                <Text style={styles.linkText}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    </View>
  );
};

export default SignIn;
