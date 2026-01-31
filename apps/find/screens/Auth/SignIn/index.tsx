import React, { useState } from "react";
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
  // Alert, // Removed native alert
} from "react-native";
import CustomAlert from "../../../components/CustomAlert";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { styles } from "../styles"
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { authService, session } from "../../../services";
import { AuthType, UserRole } from "@adipeli/shared-types/src/user";
import AsyncStorage from '@react-native-async-storage/async-storage';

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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation<NavProp>();

  /* Custom Alert State */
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
    showAlert(
      type === 'success' ? 'Success' : 'Error',
      message,
      type
    );
  };

  const handleSubmit = async () => {
    let authToken: string | null = null;
    let user: any = null;
    try {
      if (!email || !password) {
        showFeedback('error', "Please fill all fields");
        return;
      }

      setIsLoading(true);

      // Adjust the input data to match the server's expected format
      const inputParams = {
        username: email,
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
      console.log("This is the user object", user);
      const hasLoggedInKey = `user_${user._id}_has_logged_in`;
      const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));

      if (isFirstLogin) {
        await AsyncStorage.setItem(hasLoggedInKey, 'true');
      }

      // Show success notification
      showFeedback('success', `Welcome! Signed in as ${user.name || email}`);

      // Navigate immediately with reset to prevent flash
      // Small delay ensures session state is fully updated
      setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [{ name: "AppTabs", params: { screen: "home" } }],
        });
      }, 1500); // Increased delay slightly to let user see success popup
    } catch (err: any) {
      console.error('Login error:', err);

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
              // after forcing login, mark first login and navigate
              const hasLoggedInKey = `user_${user?._id}_has_logged_in`;
              if (user && !(await AsyncStorage.getItem(hasLoggedInKey))) {
                await AsyncStorage.setItem(hasLoggedInKey, 'true');
              }
              showFeedback('success', `Welcome! Signed in as ${user?.name || email}`);
              setTimeout(() => {
                navigation.reset({ index: 0, routes: [{ name: 'AppTabs', params: { screen: 'home' } }] });
              }, 1500);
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

      showFeedback('error', `${errorText1}: ${errorText2}`);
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
                onPress={() => navigation.navigate("forgot-password" as any)}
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
      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={hideAlert}
        onConfirm={alertConfig.onConfirm}
        confirmText="Yes, Force Login"
        cancelText="Cancel"
      />
    </View>
  );
};

export default SignIn;
