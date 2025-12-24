"use client";
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

type ForgotScreenProps = {
  setScreen: (screen: string) => void;
};

const ForgotScreen: React.FC<ForgotScreenProps> = ({ setScreen }) => {
  const [email, setEmail] = useState("");
  const [emailFocused, setEmailFocused] = useState(false);

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        {/* Static Decoration */}
        <View style={styles.decorationContainer}>
          <View style={[styles.circle, styles.circle1]} />
          <View style={[styles.circle, styles.circle2]} />
          <View style={[styles.circle, styles.circle3]} />
        </View>

        {/* Back Button */}
        <TouchableOpacity
          style={styles.backButtonHeader}
          onPress={() => setScreen("login")}
        >
          <Ionicons name="arrow-back" size={22} color="#8B5CF6" />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <View style={styles.logoCircle}>
            <View style={styles.logoInner}>
              <Ionicons name="key" size={40} color="#8B5CF6" />
            </View>
          </View>
          <Text style={styles.headerTitle}>Reset Password</Text>
          <Text style={styles.headerSubtitle}>Enter your email to reset</Text>
        </View>
      </LinearGradient>

      <View style={styles.formContainer}>
        <View style={styles.formCard}>
          {/* Email Input */}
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

          {/* Send Code Button */}
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setScreen("otp")}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={["#8B5CF6", "#7C3AED", "#6D28D9"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Text style={styles.primaryButtonText}>Send Code</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Remember password? </Text>
            <TouchableOpacity onPress={() => setScreen("login")}>
              <Text style={styles.linkText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

export default ForgotScreen;


// 🔥 STYLES
const styles = StyleSheet.create({
  flex1: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  gradientHeader: {
    paddingVertical: 60,
    alignItems: "center",
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    position: "relative",
  },

  // Decoration
  decorationContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  circle: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  circle1: { top: -40, left: -40 },
  circle2: { bottom: -50, right: -30 },
  circle3: { top: 150, right: -20 },

  backButtonHeader: {
    position: "absolute",
    top: 40,
    left: 20,
    padding: 5,
    zIndex: 10,
  },

  headerContent: { alignItems: "center" },
  logoCircle: {
    width: 80,
    height: 80,
    backgroundColor: "#fff",
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  logoInner: {
    width: 60,
    height: 60,
    backgroundColor: "#fff",
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 28, color: "#fff", fontWeight: "bold" },
  headerSubtitle: { fontSize: 16, color: "#f3e8ff", marginTop: 4 },

  formContainer: { padding: 20, marginTop: 20 },
  formCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 20,
    elevation: 4,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingHorizontal: 10,
    marginBottom: 18,
  },
  inputFocused: { borderColor: "#8B5CF6" },
  inputIconContainer: { paddingRight: 8 },
  input: { flex: 1, height: 45, fontSize: 15 },

  primaryButton: { marginBottom: 20 },
  gradientButton: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },

  footer: { flexDirection: "row", justifyContent: "center", marginTop: 10 },
  footerText: { color: "#6b7280" },
  linkText: { color: "#7C3AED", fontWeight: "bold" },
});
