// import React, { useState, useRef } from "react";
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   StyleSheet,
//   ScrollView,
//   SafeAreaView,
//   KeyboardAvoidingView,
//   Platform,
//   StatusBar,
//   Dimensions,
//   Image,
// } from "react-native";
// import { Ionicons } from "@expo/vector-icons";
// import { LinearGradient } from "expo-linear-gradient";
// import { useNavigation } from "@react-navigation/native";
// import {styles} from "./styles"

// const { width } = Dimensions.get("window");

// const StaticDecoration = () => {
//   const circles = [
//     { size: 120, top: -20, left: -40, opacity: 0.08 },
//     { size: 180, top: 80, right: -60, opacity: 0.06 },
//     { size: 90, top: 200, left: 30, opacity: 0.05 },
//     { size: 150, bottom: 50, right: 20, opacity: 0.07 },
//     { size: 100, bottom: -30, left: -30, opacity: 0.06 },
//   ];

//   return (
//     <View style={StyleSheet.absoluteFill} pointerEvents="none">
//       {circles.map((circle, index) => (
//         <View
//           key={index}
//           style={[
//             styles.decorCircle,
//             {
//               width: circle.size,
//               height: circle.size,
//               borderRadius: circle.size / 2,
//               top: circle.top,
//               left: circle.left,
//               right: circle.right,
//               bottom: circle.bottom,
//               opacity: circle.opacity,
//             },
//           ]}
//         />
//       ))}
//     </View>
//   );
// };

// const AuthScreens = () => {
//   const [screen, setScreen] = useState("login");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [name, setName] = useState("");
//   const [otp, setOtp] = useState(["", "", "", ""]);
//   const [showPassword, setShowPassword] = useState(false);
//   const [emailFocused, setEmailFocused] = useState(false);
//   const [passwordFocused, setPasswordFocused] = useState(false);
//   const [nameFocused, setNameFocused] = useState(false);
//   const otpRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
//   const navigation = useNavigation();
//   const handleOtpChange = (value, index) => {
//     if (value.length <= 1 && /^\d*$/.test(value)) {
//       const newOtp = [...otp];
//       newOtp[index] = value;
//       setOtp(newOtp);

//       if (value && index < 3) {
//         otpRefs[index + 1].current?.focus();
//       }
//     }
//   };

//   const handleOtpKeyPress = (e, index) => {
//     if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
//       otpRefs[index - 1].current?.focus();
//     }
//   };

//   const handleLogin = () => {
//     // Navigate to main app screen
//     navigation.navigate("AppTabs", { screen: "home" });
//   };

//   // Login Screen
//   const renderLoginScreen = () => (
//     <KeyboardAvoidingView
//       behavior={Platform.OS === "ios" ? "padding" : "height"}
//       style={styles.flex1}
//     >
//       <ScrollView
//         contentContainerStyle={styles.scrollContent}
//         showsVerticalScrollIndicator={false}
//       >
//         <LinearGradient
//           colors={["#15803d", "#166534", "#14532d"]}
//           start={{ x: 0, y: 0 }}
//           end={{ x: 1, y: 1 }}
//           style={styles.gradientHeader}
//         >
//           <StaticDecoration />
//           <View style={styles.headerContent}>
//             <View style={styles.logoCircle}>
//               <View style={styles.logoInner}>
//                 <Ionicons name="flash" size={40} color="#15803d" />
//               </View>
//             </View>
//             <Text style={styles.headerTitle}>Welcome Back</Text>
//             <Text style={styles.headerSubtitle}>Sign in to continue</Text>
//           </View>
//         </LinearGradient>

//         <View style={styles.formContainer}>
//           <View style={styles.formCard}>
//             <View
//               style={[styles.inputWrapper, emailFocused && styles.inputFocused]}
//             >
//               <View style={styles.inputIconContainer}>
//                 <Ionicons
//                   name="mail-outline"
//                   size={20}
//                   color={emailFocused ? "#15803d" : "#94a3b8"}
//                 />
//               </View>
//               <TextInput
//                 style={styles.input}
//                 placeholder="Email"
//                 placeholderTextColor="#94a3b8"
//                 value={email}
//                 onChangeText={setEmail}
//                 onFocus={() => setEmailFocused(true)}
//                 onBlur={() => setEmailFocused(false)}
//                 keyboardType="email-address"
//                 autoCapitalize="none"
//               />
//             </View>

//             <View
//               style={[
//                 styles.inputWrapper,
//                 passwordFocused && styles.inputFocused,
//               ]}
//             >
//               <View style={styles.inputIconContainer}>
//                 <Ionicons
//                   name="lock-closed-outline"
//                   size={20}
//                   color={passwordFocused ? "#15803d" : "#94a3b8"}
//                 />
//               </View>
//               <TextInput
//                 style={styles.input}
//                 placeholder="Password"
//                 placeholderTextColor="#94a3b8"
//                 value={password}
//                 onChangeText={setPassword}
//                 onFocus={() => setPasswordFocused(true)}
//                 onBlur={() => setPasswordFocused(false)}
//                 secureTextEntry={!showPassword}
//               />
//               <TouchableOpacity
//                 onPress={() => setShowPassword(!showPassword)}
//                 style={styles.eyeIcon}
//               >
//                 <Ionicons
//                   name={showPassword ? "eye-outline" : "eye-off-outline"}
//                   size={20}
//                   color="#94a3b8"
//                 />
//               </TouchableOpacity>
//             </View>

//             <TouchableOpacity
//               onPress={() => setScreen("forgot")}
//               style={styles.forgotButton}
//             >
//               <Text style={styles.forgotText}>Forgot Password?</Text>
//             </TouchableOpacity>

//             <TouchableOpacity
//               style={styles.primaryButton}
//               onPress={handleLogin}
//               activeOpacity={0.9}
//             >
//               <LinearGradient
//                 colors={["#15803d", "#166534", "#14532d"]}
//                 start={{ x: 0, y: 0 }}
//                 end={{ x: 1, y: 0 }}
//                 style={styles.gradientButton}
//               >
//                 <Text style={styles.primaryButtonText}>Sign In</Text>
//               </LinearGradient>
//             </TouchableOpacity>

//             <View style={styles.divider}>
//               <View style={styles.dividerLine} />
//               <Text style={styles.dividerText}>OR</Text>
//               <View style={styles.dividerLine} />
//             </View>

//             <TouchableOpacity style={styles.googleButton} activeOpacity={0.9}>
//               <Image
//                 source={{
//                   uri: "https://cdn-icons-png.flaticon.com/512/300/300221.png",
//                 }}
//                 style={styles.googleLogo}
//               />
//               <Text style={styles.googleButtonText}>Continue with Google</Text>
//             </TouchableOpacity>

//             <View style={styles.footer}>
//               <Text style={styles.footerText}>Don't have an account? </Text>
//               <TouchableOpacity onPress={() => setScreen("signup")}>
//                 <Text style={styles.linkText}>Sign Up</Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         </View>
//       </ScrollView>
//     </KeyboardAvoidingView>
//   );

//   // Sign Up Screen
//   const renderSignUpScreen = () => (
//     <KeyboardAvoidingView
//       behavior={Platform.OS === "ios" ? "padding" : "height"}
//       style={styles.flex1}
//     >
//       <ScrollView
//         contentContainerStyle={styles.scrollContent}
//         showsVerticalScrollIndicator={false}
//       >
//         <LinearGradient
//           colors={["#15803d", "#166534", "#14532d"]}
//           start={{ x: 0, y: 0 }}
//           end={{ x: 1, y: 1 }}
//           style={styles.gradientHeader}
//         >
//           <StaticDecoration />
//           <View style={styles.headerContent}>
//             <View style={styles.logoCircle}>
//               <View style={styles.logoInner}>
//                 <Ionicons name="person-add" size={40} color="#15803d" />
//               </View>
//             </View>
//             <Text style={styles.headerTitle}>Create Account</Text>
//             <Text style={styles.headerSubtitle}>Join us today</Text>
//           </View>
//         </LinearGradient>

//         <View style={styles.formContainer}>
//           <View style={styles.formCard}>
//             <View
//               style={[styles.inputWrapper, nameFocused && styles.inputFocused]}
//             >
//               <View style={styles.inputIconContainer}>
//                 <Ionicons
//                   name="person-outline"
//                   size={20}
//                   color={nameFocused ? "#15803d" : "#94a3b8"}
//                 />
//               </View>
//               <TextInput
//                 style={styles.input}
//                 placeholder="Full Name"
//                 placeholderTextColor="#94a3b8"
//                 value={name}
//                 onChangeText={setName}
//                 onFocus={() => setNameFocused(true)}
//                 onBlur={() => setNameFocused(false)}
//                 autoCapitalize="words"
//               />
//             </View>

//             <View
//               style={[styles.inputWrapper, emailFocused && styles.inputFocused]}
//             >
//               <View style={styles.inputIconContainer}>
//                 <Ionicons
//                   name="mail-outline"
//                   size={20}
//                   color={emailFocused ? "#15803d" : "#94a3b8"}
//                 />
//               </View>
//               <TextInput
//                 style={styles.input}
//                 placeholder="Email"
//                 placeholderTextColor="#94a3b8"
//                 value={email}
//                 onChangeText={setEmail}
//                 onFocus={() => setEmailFocused(true)}
//                 onBlur={() => setEmailFocused(false)}
//                 keyboardType="email-address"
//                 autoCapitalize="none"
//               />
//             </View>

//             <View
//               style={[
//                 styles.inputWrapper,
//                 passwordFocused && styles.inputFocused,
//               ]}
//             >
//               <View style={styles.inputIconContainer}>
//                 <Ionicons
//                   name="lock-closed-outline"
//                   size={20}
//                   color={passwordFocused ? "#15803d" : "#94a3b8"}
//                 />
//               </View>
//               <TextInput
//                 style={styles.input}
//                 placeholder="Password"
//                 placeholderTextColor="#94a3b8"
//                 value={password}
//                 onChangeText={setPassword}
//                 onFocus={() => setPasswordFocused(true)}
//                 onBlur={() => setPasswordFocused(false)}
//                 secureTextEntry={!showPassword}
//               />
//               <TouchableOpacity
//                 onPress={() => setShowPassword(!showPassword)}
//                 style={styles.eyeIcon}
//               >
//                 <Ionicons
//                   name={showPassword ? "eye-outline" : "eye-off-outline"}
//                   size={20}
//                   color="#94a3b8"
//                 />
//               </TouchableOpacity>
//             </View>

//             <TouchableOpacity
//               style={styles.primaryButton}
//               onPress={() => setScreen("otp")}
//               activeOpacity={0.9}
//             >
//               <LinearGradient
//                 colors={["#15803d", "#166534", "#14532d"]}
//                 start={{ x: 0, y: 0 }}
//                 end={{ x: 1, y: 0 }}
//                 style={styles.gradientButton}
//               >
//                 <Text style={styles.primaryButtonText}>Create Account</Text>
//               </LinearGradient>
//             </TouchableOpacity>

//             <View style={styles.divider}>
//               <View style={styles.dividerLine} />
//               <Text style={styles.dividerText}>OR</Text>
//               <View style={styles.dividerLine} />
//             </View>

//             <TouchableOpacity style={styles.googleButton} activeOpacity={0.9}>
//               <Image
//                 source={{
//                   uri: "https://cdn-icons-png.flaticon.com/512/300/300221.png",
//                 }}
//                 style={styles.googleLogo}
//               />
//               <Text style={styles.googleButtonText}>Continue with Google</Text>
//             </TouchableOpacity>

//             <View style={styles.footer}>
//               <Text style={styles.footerText}>Already have an account? </Text>
//               <TouchableOpacity onPress={() => setScreen("login")}>
//                 <Text style={styles.linkText}>Sign In</Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         </View>
//       </ScrollView>
//     </KeyboardAvoidingView>
//   );

//   // Forgot Password Screen
//   const renderForgotScreen = () => (
//     <ScrollView
//       contentContainerStyle={styles.scrollContent}
//       showsVerticalScrollIndicator={false}
//     >
//       <LinearGradient
//         colors={["#15803d", "#166534", "#14532d"]}
//         start={{ x: 0, y: 0 }}
//         end={{ x: 1, y: 1 }}
//         style={styles.gradientHeader}
//       >
//         <StaticDecoration />
//         <TouchableOpacity
//           style={styles.backButtonHeader}
//           onPress={() => setScreen("login")}
//         >
//           <Ionicons name="arrow-back" size={22} color="#15803d" />
//         </TouchableOpacity>

//         <View style={styles.headerContent}>
//           <View style={styles.logoCircle}>
//             <View style={styles.logoInner}>
//               <Ionicons name="key" size={40} color="#15803d" />
//             </View>
//           </View>
//           <Text style={styles.headerTitle}>Reset Password</Text>
//           <Text style={styles.headerSubtitle}>Enter your email to reset</Text>
//         </View>
//       </LinearGradient>

//       <View style={styles.formContainer}>
//         <View style={styles.formCard}>
//           <View
//             style={[styles.inputWrapper, emailFocused && styles.inputFocused]}
//           >
//             <View style={styles.inputIconContainer}>
//               <Ionicons
//                 name="mail-outline"
//                 size={20}
//                 color={emailFocused ? "#15803d" : "#94a3b8"}
//               />
//             </View>
//             <TextInput
//               style={styles.input}
//               placeholder="Email"
//               placeholderTextColor="#94a3b8"
//               value={email}
//               onChangeText={setEmail}
//               onFocus={() => setEmailFocused(true)}
//               onBlur={() => setEmailFocused(false)}
//               keyboardType="email-address"
//               autoCapitalize="none"
//             />
//           </View>

//           <TouchableOpacity
//             style={styles.primaryButton}
//             onPress={() => setScreen("otp")}
//             activeOpacity={0.9}
//           >
//             <LinearGradient
//               colors={["#15803d", "#166534", "#14532d"]}
//               start={{ x: 0, y: 0 }}
//               end={{ x: 1, y: 0 }}
//               style={styles.gradientButton}
//             >
//               <Text style={styles.primaryButtonText}>Send Code</Text>
//             </LinearGradient>
//           </TouchableOpacity>

//           <View style={styles.footer}>
//             <Text style={styles.footerText}>Remember password? </Text>
//             <TouchableOpacity onPress={() => setScreen("login")}>
//               <Text style={styles.linkText}>Sign In</Text>
//             </TouchableOpacity>
//           </View>
//         </View>
//       </View>
//     </ScrollView>
//   );

//   // OTP Screen
//   const renderOTPScreen = () => (
//     <ScrollView
//       contentContainerStyle={styles.scrollContent}
//       showsVerticalScrollIndicator={false}
//     >
//       <LinearGradient
//         colors={["#15803d", "#166534", "#14532d"]}
//         start={{ x: 0, y: 0 }}
//         end={{ x: 1, y: 1 }}
//         style={styles.gradientHeader}
//       >
//         <StaticDecoration />
//         <TouchableOpacity
//           style={styles.backButtonHeader}
//           onPress={() => setScreen("forgot")}
//         >
//           <Ionicons name="arrow-back" size={22} color="#15803d" />
//         </TouchableOpacity>

//         <View style={styles.headerContent}>
//           <View style={styles.logoCircle}>
//             <View style={styles.logoInner}>
//               <Ionicons name="shield-checkmark" size={40} color="#15803d" />
//             </View>
//           </View>
//           <Text style={styles.headerTitle}>Verification</Text>
//           <Text style={styles.headerSubtitle}>Code sent to</Text>
//           <Text style={styles.emailHighlight}>{email || "your email"}</Text>
//         </View>
//       </LinearGradient>

//       <View style={styles.formContainer}>
//         <View style={styles.formCard}>
//           <View style={styles.otpContainer}>
//             {otp.map((digit, index) => (
//               <TextInput
//                 key={index}
//                 ref={otpRefs[index]}
//                 style={[styles.otpInput, digit && styles.otpInputFilled]}
//                 value={digit}
//                 onChangeText={(value) => handleOtpChange(value, index)}
//                 onKeyPress={(e) => handleOtpKeyPress(e, index)}
//                 keyboardType="number-pad"
//                 maxLength={1}
//               />
//             ))}
//           </View>

//           <TouchableOpacity
//             style={styles.primaryButton}
//             onPress={() => setScreen("login")}
//             activeOpacity={0.9}
//           >
//             <LinearGradient
//               colors={["#15803d", "#166534", "#14532d"]}
//               start={{ x: 0, y: 0 }}
//               end={{ x: 1, y: 0 }}
//               style={styles.gradientButton}
//             >
//               <Text style={styles.primaryButtonText}>Verify</Text>
//             </LinearGradient>
//           </TouchableOpacity>

//           <View style={styles.footer}>
//             <Text style={styles.footerText}>Didn't receive code? </Text>
//             <TouchableOpacity>
//               <Text style={styles.linkText}>Resend</Text>
//             </TouchableOpacity>
//           </View>
//         </View>
//       </View>
//     </ScrollView>
//   );

//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar barStyle="light-content" backgroundColor="#15803d" />

//       {screen === "login" && renderLoginScreen()}
//       {screen === "signup" && renderSignUpScreen()}
//       {screen === "forgot" && renderForgotScreen()}
//       {screen === "otp" && renderOTPScreen()}

//       {/* Demo Navigation */}
//       <View style={styles.navBar}>
//         {["login", "signup", "forgot", "otp"].map((item) => (
//           <TouchableOpacity
//             key={item}
//             onPress={() => setScreen(item)}
//             style={[styles.navItem, screen === item && styles.navItemActive]}
//           >
//             <View
//               style={[styles.navDot, screen === item && styles.navDotActive]}
//             />
//           </TouchableOpacity>
//         ))}
//       </View>
//     </SafeAreaView>
//   );
// };

// export default AuthScreens;
