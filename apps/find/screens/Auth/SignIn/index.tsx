import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
// import AsyncStorage from "@react-native-async-storage/async-storage"; // optional

// Mock API service
const userService = {
  login: async (email: string, password: string) => {
    // Replace this with real API call
    if (email === "customer@test.com" && password === "123456") {
      return { token: "fake-jwt-token", role: "CUSTOMER" };
    } else {
      throw new Error("Invalid credentials");
    }
  },
};

const SignIn = () => {
  const navigation = useNavigation<any>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

 const handleLogin = () => {
    // Navigate to main app screen
    navigation.navigate("AppTabs");
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.flex1}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <LinearGradient
          colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientHeader}
        >
          <View style={styles.headerContent}>
            <View style={styles.logoCircle}>
              <Ionicons name="flash" size={40} color="#8B5CF6" />
            </View>
            <Text style={styles.headerTitle}>Welcome Back</Text>
            <Text style={styles.headerSubtitle}>Sign in to continue</Text>
          </View>
        </LinearGradient>

        <View style={styles.formContainer}>
          <View style={styles.formCard}>
            <View style={[styles.inputWrapper, emailFocused && styles.inputFocused]}>
              <Ionicons name="mail-outline" size={20} color={emailFocused ? "#8B5CF6" : "#94a3b8"} />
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

            <View style={[styles.inputWrapper, passwordFocused && styles.inputFocused]}>
              <Ionicons name="lock-closed-outline" size={20} color={passwordFocused ? "#8B5CF6" : "#94a3b8"} />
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
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.primaryButton} onPress={handleLogin}>
              <LinearGradient colors={["#8B5CF6", "#7C3AED", "#6D28D9"]} style={styles.gradientButton}>
                <Text style={styles.primaryButtonText}>Sign In</Text>
              </LinearGradient>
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
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  gradientHeader: { paddingVertical: 60, alignItems: "center", borderBottomLeftRadius: 40, borderBottomRightRadius: 40 },
  headerContent: { alignItems: "center" },
  logoCircle: { width: 80, height: 80, backgroundColor: "#fff", borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 15 },
  headerTitle: { fontSize: 28, color: "#fff", fontWeight: "bold" },
  headerSubtitle: { fontSize: 16, color: "#f3e8ff", marginTop: 4 },
  formContainer: { padding: 20, marginTop: 20 },
  formCard: { backgroundColor: "#fff", padding: 20, borderRadius: 20, elevation: 4 },
  inputWrapper: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#d1d5db", borderRadius: 12, paddingHorizontal: 10, marginBottom: 18 },
  inputFocused: { borderColor: "#8B5CF6" },
  input: { flex: 1, height: 45, fontSize: 15, marginLeft: 8 },
  primaryButton: { marginTop: 10 },
  gradientButton: { paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  primaryButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 10 },
  footerText: { color: "#6b7280" },
  linkText: { color: "#7C3AED", fontWeight: "bold" },
});

export default SignIn;
