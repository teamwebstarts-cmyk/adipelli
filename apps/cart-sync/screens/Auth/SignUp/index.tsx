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
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { userService, authService, session } from "../../../services";
import {styles} from "../styles"
import { UserRole, AuthType } from "@adipeli/shared-types/src/user";
import { useFeedback } from "../../../components/FeedbackSystem";
import { authenticateWithGoogle } from "../../../utils/googleAuth";
import AsyncStorage from '@react-native-async-storage/async-storage';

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

const SignUp = () => {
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


  const handleRegister = async () => {
    console.log("handle register called")
    try {
        if (!name || !email || !password) {
          feedback.error("Please fill all fields");
          return;
        }

        setIsLoading(true);

        const userDetail = {
          role: UserRole.OWNER,
          name,
          email,
          auth : {
            password
          }
        };

        const response = await userService.add(userDetail);

        console.log("response", response)
        
        // Show success notification
        feedback.success(`Account Created! Welcome ${name}! Please sign in to continue.`);

        // Navigate to login screen after a short delay
        setTimeout(() => {
          navigation.navigate("sign-in");
        }, 1000);

    } catch (err: any) {
        feedback.error(`Registration Failed: ${err?.message || "Unable to create account"}`);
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

      try {
        const response = await userService.add(userDetail);
        console.log("Google signup response:", response);

        // If user creation is successful, we get authToken and user
        // The response structure from backend is { authToken, user }
        const authToken = (response as any).authToken || response.user?._id;
        const user = response.user || (response as any).user;
        
        if (authToken && user) {
          await session.start(authToken);
          
          const hasLoggedInKey = `user_${user._id}_has_logged_in`;
          const isFirstLogin = !(await AsyncStorage.getItem(hasLoggedInKey));

          if (isFirstLogin) {
            await AsyncStorage.setItem(hasLoggedInKey, 'true');
          }

          feedback.success(`Welcome! Account created and signed in as ${user.name || googleUser.email}`);

          setTimeout(() => {
            navigation.reset({
              index: 0,
              routes: [{ name: "AppTabs", params: { screen: "home" } }],
            });
          }, 200);
        } else {
          // If no authToken in response, navigate to sign in
          feedback.success(`Account Created! Welcome ${googleUser.name}! Please sign in to continue.`);
          setTimeout(() => {
            navigation.navigate("sign-in");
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
            navigation.navigate("sign-in");
          }, 1500);
        } else {
          throw createError;
        }
      }
    } catch (err: any) {
      console.error('Google signup error:', err);
      const errorMessage = err?.message || "Google sign up failed";
      if (!errorMessage.includes("cancelled")) {
        feedback.error(`Google Sign Up Failed: ${errorMessage}`);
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
                  style={[styles.inputWrapper, nameFocused && styles.inputFocused]}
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
                  />
                </View>
    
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
                  style={[styles.primaryButton, isLoading && styles.buttonDisabled]}
                  onPress={()=>handleRegister()}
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
    </View>
  );
};

export default SignUp;
