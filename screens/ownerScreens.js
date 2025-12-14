// Owner App Screens 

// Onboarding Screen 

import React, { useState, useRef } from 'react';
import {
 View,
 Text,
 TouchableOpacity,
 ScrollView,
 Dimensions,
 Animated,
 StyleSheet,
 StatusBar,
 SafeAreaView,
} from 'react-native';


const { width, height } = Dimensions.get('window');


// Custom Icon Components (since lucide-react doesn't work in React Native)
const PackageIcon = ({ size = 70, color = '#8B7FFF' }) => (
 <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
   <View style={{ width: size * 0.8, height: size * 0.8, borderWidth: 3, borderColor: color, borderRadius: 8 }}>
     <View style={{ position: 'absolute', top: -3, left: '25%', right: '25%', height: 3, backgroundColor: color }} />
     <View style={{ position: 'absolute', top: '40%', left: 0, right: 0, height: 3, backgroundColor: color }} />
   </View>
 </View>
);


const RefreshIcon = ({ size = 70, color = '#FF8B9E' }) => (
 <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
   <View style={{ width: size * 0.7, height: size * 0.7, borderWidth: 3, borderColor: color, borderRadius: size * 0.35, borderTopColor: 'transparent', transform: [{ rotate: '45deg' }] }} />
   <View style={{ position: 'absolute', top: size * 0.15, right: size * 0.28, width: 12, height: 12, borderTopWidth: 3, borderRightWidth: 3, borderColor: color, transform: [{ rotate: '45deg' }] }} />
 </View>
);


const TrendingIcon = ({ size = 70, color = '#5EC4FF' }) => (
 <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
   <View style={{ width: size * 0.8, height: size * 0.6 }}>
     <View style={{ position: 'absolute', bottom: 0, left: 0, width: 3, height: '40%', backgroundColor: color }} />
     <View style={{ position: 'absolute', bottom: 0, left: '30%', width: 3, height: '70%', backgroundColor: color }} />
     <View style={{ position: 'absolute', bottom: 0, left: '60%', width: 3, height: '90%', backgroundColor: color }} />
     <View style={{ position: 'absolute', top: 5, right: 0, width: 12, height: 12, borderTopWidth: 3, borderRightWidth: 3, borderColor: color, transform: [{ rotate: '45deg' }] }} />
   </View>
 </View>
);


const ChevronRightIcon = ({ size = 32, color = '#FFFFFF' }) => (
 <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
   <View style={{ width: size * 0.4, height: size * 0.4, borderRightWidth: 3, borderTopWidth: 3, borderColor: color, transform: [{ rotate: '45deg' }] }} />
 </View>
);


const OnboardingScreen = () => {
 const [currentIndex, setCurrentIndex] = useState(0);
 const scrollViewRef = useRef(null);
 const fadeAnim = useRef(new Animated.Value(1)).current;


 const slides = [
   {
     id: 1,
     title: 'Manage Store Inventory',
     description: 'Track all your products in one place with real-time inventory updates and easy management',
     icon: 'package',
     color: '#8B7FFF',
     bgColor: '#F0EEFF',
   },
   {
     id: 2,
     title: 'Restock Easily',
     description: 'Quick reorder with just a few taps. Never run out of stock with automated alerts',
     icon: 'refresh',
     color: '#FF8B9E',
     bgColor: '#FFF0F3',
   },
   {
     id: 3,
     title: 'Smart Insights',
     description: 'Get intelligent reorder suggestions based on sales trends and inventory patterns',
     icon: 'trending',
     color: '#5EC4FF',
     bgColor: '#EFF9FF',
   },
 ];


 const handleNext = () => {
   if (currentIndex < slides.length - 1) {
     Animated.sequence([
       Animated.timing(fadeAnim, {
         toValue: 0.3,
         duration: 150,
         useNativeDriver: true,
       }),
       Animated.timing(fadeAnim, {
         toValue: 1,
         duration: 150,
         useNativeDriver: true,
       }),
     ]).start();


     const nextIndex = currentIndex + 1;
     setCurrentIndex(nextIndex);
     scrollViewRef.current?.scrollTo({
       x: width * nextIndex,
       animated: true,
     });
   }
 };


 const handleSkip = () => {
   const lastIndex = slides.length - 1;
   setCurrentIndex(lastIndex);
   scrollViewRef.current?.scrollTo({
     x: width * lastIndex,
     animated: true,
   });
 };


 const handleGetStarted = () => {
   console.log('Get Started pressed!');
   // Navigate to main app screen
   // navigation.navigate('MainApp');
 };


 const renderIcon = (iconType, color) => {
   switch (iconType) {
     case 'package':
       return <PackageIcon size={70} color={color} />;
     case 'refresh':
       return <RefreshIcon size={70} color={color} />;
     case 'trending':
       return <TrendingIcon size={70} color={color} />;
     default:
       return null;
   }
 };


 const currentSlide = slides[currentIndex];
 const isLastSlide = currentIndex === slides.length - 1;


 return (
   <SafeAreaView style={styles.container}>
     <StatusBar barStyle="dark-content" backgroundColor="#F5F3FF" />
    
     {/* Scrollable Content */}
     <ScrollView
       ref={scrollViewRef}
       horizontal
       pagingEnabled
       showsHorizontalScrollIndicator={false}
       scrollEnabled={false}
       style={styles.scrollView}
     >
       {slides.map((slide, index) => (
         <View key={slide.id} style={[styles.slide, { width }]}>
           <Animated.View
             style={[
               styles.slideContent,
               { opacity: index === currentIndex ? fadeAnim : 0.3 },
             ]}
           >
             {/* Illustration Container */}
             <View style={styles.illustrationContainer}>
               <View
                 style={[
                   styles.illustrationCircle,
                   { backgroundColor: slide.bgColor },
                 ]}
               >
                 {/* Decorative circles */}
                 <View
                   style={[
                     styles.decorCircle1,
                     { backgroundColor: slide.color, opacity: 0.3 },
                   ]}
                 />
                 <View
                   style={[
                     styles.decorCircle2,
                     { backgroundColor: slide.color, opacity: 0.2 },
                   ]}
                 />
                 <View
                   style={[
                     styles.decorCircle3,
                     { backgroundColor: slide.color, opacity: 0.4 },
                   ]}
                 />


                 {/* Main Icon */}
                 <View style={styles.mainIconContainer}>
                   {renderIcon(slide.icon, slide.color)}
                 </View>


                 {/* Small floating element */}
                 <View style={styles.floatingCard}>
                   <View style={{ transform: [{ scale: 0.35 }] }}>
                     {renderIcon(slide.icon, slide.color)}
                   </View>
                 </View>
               </View>
             </View>


             {/* Content */}
             <View style={styles.textContent}>
               {/* Progress Indicators */}
               <View style={styles.progressContainer}>
                 {slides.map((_, idx) => (
                   <View
                     key={idx}
                     style={[
                       styles.progressDot,
                       {
                         width: idx === currentIndex ? 32 : 8,
                         backgroundColor:
                           idx === currentIndex ? slide.color : '#D1D5DB',
                       },
                     ]}
                   />
                 ))}
               </View>


               <Text style={styles.title}>{slide.title}</Text>


               <Text style={styles.description}>{slide.description}</Text>
             </View>
           </Animated.View>
         </View>
       ))}
     </ScrollView>


     {/* Bottom Navigation */}
     <View style={styles.bottomNav}>
       {isLastSlide ? (
         <TouchableOpacity
           onPress={handleGetStarted}
           style={[
             styles.getStartedButton,
             { backgroundColor: currentSlide.color },
           ]}
           activeOpacity={0.8}
         >
           <Text style={styles.getStartedText}>Get Started</Text>
         </TouchableOpacity>
       ) : (
         <View style={styles.navContainer}>
           <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
             <Text style={styles.skipText}>Skip</Text>
           </TouchableOpacity>


           <TouchableOpacity
             onPress={handleNext}
             style={[
               styles.nextButton,
               { backgroundColor: currentSlide.color },
             ]}
             activeOpacity={0.8}
           >
             <ChevronRightIcon size={32} color="#FFFFFF" />
           </TouchableOpacity>
         </View>
       )}
     </View>
   </SafeAreaView>
 );
};


const styles = StyleSheet.create({
 container: {
   flex: 1,
   backgroundColor: '#F5F3FF',
 },
 scrollView: {
   flex: 1,
 },
 slide: {
   flex: 1,
 },
 slideContent: {
   flex: 1,
   paddingHorizontal: 30,
   paddingTop: 40,
 },
 illustrationContainer: {
   flex: 1,
   justifyContent: 'center',
   alignItems: 'center',
   marginBottom: 40,
 },
 illustrationCircle: {
   width: 300,
   height: 300,
   borderRadius: 150,
   justifyContent: 'center',
   alignItems: 'center',
   position: 'relative',
 },
 decorCircle1: {
   position: 'absolute',
   top: 20,
   left: 20,
   width: 60,
   height: 60,
   borderRadius: 30,
 },
 decorCircle2: {
   position: 'absolute',
   bottom: 40,
   right: 30,
   width: 40,
   height: 40,
   borderRadius: 20,
 },
 decorCircle3: {
   position: 'absolute',
   top: 60,
   right: 40,
   width: 20,
   height: 20,
   borderRadius: 10,
 },
 mainIconContainer: {
   width: 140,
   height: 140,
   borderRadius: 70,
   backgroundColor: '#FFFFFF',
   justifyContent: 'center',
   alignItems: 'center',
   shadowColor: '#000',
   shadowOffset: { width: 0, height: 10 },
   shadowOpacity: 0.2,
   shadowRadius: 20,
   elevation: 10,
 },
 floatingCard: {
   position: 'absolute',
   top: 30,
   right: 60,
   backgroundColor: '#FFFFFF',
   padding: 12,
   borderRadius: 12,
   shadowColor: '#000',
   shadowOffset: { width: 0, height: 4 },
   shadowOpacity: 0.1,
   shadowRadius: 8,
   elevation: 5,
 },
 textContent: {
   paddingBottom: 120,
 },
 progressContainer: {
   flexDirection: 'row',
   justifyContent: 'center',
   gap: 8,
   marginBottom: 32,
 },
 progressDot: {
   height: 8,
   borderRadius: 4,
 },
 title: {
   fontSize: 28,
   fontWeight: '700',
   textAlign: 'center',
   color: '#1F2937',
   marginBottom: 16,
   letterSpacing: -0.5,
 },
 description: {
   fontSize: 16,
   textAlign: 'center',
   color: '#6B7280',
   lineHeight: 24,
   paddingHorizontal: 10,
 },
 bottomNav: {
   position: 'absolute',
   bottom: 0,
   left: 0,
   right: 0,
   paddingHorizontal: 30,
   paddingBottom: 50,
   paddingTop: 20,
 },
 navContainer: {
   flexDirection: 'row',
   justifyContent: 'space-between',
   alignItems: 'center',
 },
 skipButton: {
   padding: 12,
 },
 skipText: {
   color: '#9CA3AF',
   fontSize: 16,
   fontWeight: '500',
 },
 nextButton: {
   width: 64,
   height: 64,
   borderRadius: 32,
   justifyContent: 'center',
   alignItems: 'center',
   shadowColor: '#000',
   shadowOffset: { width: 0, height: 8 },
   shadowOpacity: 0.3,
   shadowRadius: 16,
   elevation: 8,
 },
 getStartedButton: {
   paddingVertical: 18,
   borderRadius: 30,
   shadowColor: '#000',
   shadowOffset: { width: 0, height: 8 },
   shadowOpacity: 0.3,
   shadowRadius: 16,
   elevation: 8,
 },
 getStartedText: {
   color: '#FFFFFF',
   textAlign: 'center',
   fontSize: 18,
   fontWeight: '600',
   letterSpacing: 0.5,
 },
});


export default OnboardingScreen;



// Authentication Screens

// AuthScreens.js
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Dimensions,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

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

const AuthScreens = () => {
  const [screen, setScreen] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const otpRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  const handleOtpChange = (value, index) => {
    if (value.length <= 1 && /^\d*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);
      
      if (value && index < 3) {
        otpRefs[index + 1].current?.focus();
      }
    }
  };

  const handleOtpKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  // Login Screen
  const renderLoginScreen = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.flex1}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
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
            <Text style={styles.headerTitle}>Welcome Back</Text>
            <Text style={styles.headerSubtitle}>Sign in to continue</Text>
          </View>
        </LinearGradient>

        <View style={styles.formContainer}>
          <View style={styles.formCard}>
            <View style={[styles.inputWrapper, emailFocused && styles.inputFocused]}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="mail-outline" size={20} color={emailFocused ? '#8B5CF6' : '#94a3b8'} />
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

            <View style={[styles.inputWrapper, passwordFocused && styles.inputFocused]}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="lock-closed-outline" size={20} color={passwordFocused ? '#8B5CF6' : '#94a3b8'} />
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
              onPress={() => setScreen('forgot')}
              style={styles.forgotButton}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => console.log('Login')}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                <Text style={styles.primaryButtonText}>Sign In</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity style={styles.googleButton} activeOpacity={0.9}>
              <Image
                source={{ uri: 'https://cdn-icons-png.flaticon.com/512/300/300221.png' }}
                style={styles.googleLogo}
              />
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => setScreen('signup')}>
                <Text style={styles.linkText}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Sign Up Screen
  const renderSignUpScreen = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.flex1}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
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
            <View style={[styles.inputWrapper, nameFocused && styles.inputFocused]}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="person-outline" size={20} color={nameFocused ? '#8B5CF6' : '#94a3b8'} />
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

            <View style={[styles.inputWrapper, emailFocused && styles.inputFocused]}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="mail-outline" size={20} color={emailFocused ? '#8B5CF6' : '#94a3b8'} />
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

            <View style={[styles.inputWrapper, passwordFocused && styles.inputFocused]}>
              <View style={styles.inputIconContainer}>
                <Ionicons name="lock-closed-outline" size={20} color={passwordFocused ? '#8B5CF6' : '#94a3b8'} />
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
              style={styles.primaryButton}
              onPress={() => setScreen('otp')}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                <Text style={styles.primaryButtonText}>Create Account</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity style={styles.googleButton} activeOpacity={0.9}>
              <Image
                source={{ uri: 'https://cdn-icons-png.flaticon.com/512/300/300221.png' }}
                style={styles.googleLogo}
              />
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => setScreen('login')}>
                <Text style={styles.linkText}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Forgot Password Screen
  const renderForgotScreen = () => (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        <StaticDecoration />
        <TouchableOpacity
          style={styles.backButtonHeader}
          onPress={() => setScreen('login')}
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
          <View style={[styles.inputWrapper, emailFocused && styles.inputFocused]}>
            <View style={styles.inputIconContainer}>
              <Ionicons name="mail-outline" size={20} color={emailFocused ? '#8B5CF6' : '#94a3b8'} />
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

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setScreen('otp')}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Text style={styles.primaryButtonText}>Send Code</Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Remember password? </Text>
            <TouchableOpacity onPress={() => setScreen('login')}>
              <Text style={styles.linkText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  // OTP Screen
  const renderOTPScreen = () => (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        <StaticDecoration />
        <TouchableOpacity
          style={styles.backButtonHeader}
          onPress={() => setScreen('forgot')}
        >
          <Ionicons name="arrow-back" size={22} color="#8B5CF6" />
        </TouchableOpacity>
        
        <View style={styles.headerContent}>
          <View style={styles.logoCircle}>
            <View style={styles.logoInner}>
              <Ionicons name="shield-checkmark" size={40} color="#8B5CF6" />
            </View>
          </View>
          <Text style={styles.headerTitle}>Verification</Text>
          <Text style={styles.headerSubtitle}>Code sent to</Text>
          <Text style={styles.emailHighlight}>{email || 'your email'}</Text>
        </View>
      </LinearGradient>

      <View style={styles.formContainer}>
        <View style={styles.formCard}>
          <View style={styles.otpContainer}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={otpRefs[index]}
                style={[styles.otpInput, digit && styles.otpInputFilled]}
                value={digit}
                onChangeText={(value) => handleOtpChange(value, index)}
                onKeyPress={(e) => handleOtpKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
              />
            ))}
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setScreen('login')}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#8B5CF6', '#7C3AED', '#6D28D9']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Text style={styles.primaryButtonText}>Verify</Text>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Didn't receive code? </Text>
            <TouchableOpacity>
              <Text style={styles.linkText}>Resend</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />
      
      {screen === 'login' && renderLoginScreen()}
      {screen === 'signup' && renderSignUpScreen()}
      {screen === 'forgot' && renderForgotScreen()}
      {screen === 'otp' && renderOTPScreen()}

      {/* Demo Navigation */}
      <View style={styles.navBar}>
        {['login', 'signup', 'forgot', 'otp'].map((item) => (
          <TouchableOpacity
            key={item}
            onPress={() => setScreen(item)}
            style={[styles.navItem, screen === item && styles.navItemActive]}
          >
            <View style={[styles.navDot, screen === item && styles.navDotActive]} />
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    flexGrow: 1,
  },
  gradientHeader: {
    paddingTop: 60,
    paddingBottom: 80,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  decorCircle: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
  headerContent: {
    alignItems: 'center',
    zIndex: 1,
  },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  emailHighlight: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
    marginTop: 6,
  },
  backButtonHeader: {
    position: 'absolute',
    top: 60,
    left: 24,
    zIndex: 10,
    width: 40,
    height: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  formContainer: {
    paddingHorizontal: 24,
    marginTop: -50,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    height: 54,
    paddingHorizontal: 4,
  },
  inputFocused: {
    borderColor: '#8B5CF6',
    backgroundColor: '#FFFFFF',
  },
  inputIconContainer: {
    width: 46,
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0f172a',
    fontWeight: '500',
  },
  eyeIcon: {
    width: 46,
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
  forgotButton: {
    alignSelf: 'flex-end',
    marginBottom: 20,
    marginTop: 2,
  },
  forgotText: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '600',
  },
  primaryButton: {
    marginBottom: 20,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  gradientButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  dividerText: {
    color: '#94a3b8',
    fontSize: 12,
    marginHorizontal: 16,
    fontWeight: '600',
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    marginBottom: 20,
    gap: 10,
  },
  googleLogo: {
    width: 20,
    height: 20,
  },
  googleButtonText: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  footerText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '500',
  },
  linkText: {
    color: '#8B5CF6',
    fontSize: 14,
    fontWeight: '600',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 28,
    gap: 10,
  },
  otpInput: {
    flex: 1,
    height: 62,
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    color: '#0f172a',
  },
  otpInputFilled: {
    borderColor: '#8B5CF6',
    backgroundColor: '#FFFFFF',
  },
  navBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingVertical: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
    gap: 12,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  navItemActive: {
    backgroundColor: '#f3e8ff',
  },
  navDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#cbd5e1',
  },
  navDotActive: {
    backgroundColor: '#8B5CF6',
    width: 24,
    height: 8,
    borderRadius: 4,
  },
});

export default AuthScreens;

// Store setup 

import React, { useState } from 'react';
import {
 View,
 Text,
 TextInput,
 TouchableOpacity,
 ScrollView,
 StyleSheet,
 Platform,
 ActivityIndicator
} from 'react-native';
// import { Camera, MapPin, Upload, CheckCircle, Clock, ChevronRight, Store, FileText } from 'lucide-react';
import { Camera, MapPin, Upload, CheckCircle, Clock, ChevronRight, Store, FileText } from 'lucide-react-native';
const StoreSetupWizard = () => {
 const [currentStep, setCurrentStep] = useState(1);
 const [formData, setFormData] = useState({
   storeName: '',
   category: '',
   description: '',
   address: '',
   zipCode: '',
   latitude: '',
   longitude: '',
   storePhotos: [],
   gstDocument: null,
   licenseDocument: null
 });
 const [uploadProgress, setUploadProgress] = useState(0);
 const [isSubmitted, setIsSubmitted] = useState(false);


 const categories = ['Restaurant', 'Grocery', 'Fashion', 'Electronics', 'Pharmacy', 'Other'];


 const updateField = (field, value) => {
   setFormData(prev => ({ ...prev, [field]: value }));
 };


 const simulateUpload = () => {
   setUploadProgress(0);
   const interval = setInterval(() => {
     setUploadProgress(prev => {
       if (prev >= 100) {
         clearInterval(interval);
         return 100;
       }
       return prev + 10;
     });
   }, 200);
 };


 const handleFileUpload = (type) => {
   simulateUpload();
   if (type === 'photo') {
     updateField('storePhotos', [...formData.storePhotos, { id: Date.now(), name: `photo_${Date.now()}.jpg` }]);
   } else if (type === 'gst') {
     updateField('gstDocument', { name: 'GST_Certificate.pdf', uploaded: true });
   } else if (type === 'license') {
     updateField('licenseDocument', { name: 'Business_License.pdf', uploaded: true });
   }
 };


 const nextStep = () => {
   if (currentStep < 4) setCurrentStep(currentStep + 1);
 };


 const prevStep = () => {
   if (currentStep > 1) setCurrentStep(currentStep - 1);
 };


 const handleSubmit = () => {
   setIsSubmitted(true);
 };


 const ProgressBar = () => (
   <View style={styles.progressContainer}>
     {[1, 2, 3, 4].map((step) => (
       <View key={step} style={styles.progressStep}>
         <View style={[
           styles.progressCircle,
           currentStep >= step && styles.progressCircleActive
         ]}>
           {currentStep > step ? (
             <CheckCircle size={16} color="#fff" />
           ) : (
             <Text style={styles.progressNumber}>{step}</Text>
           )}
         </View>
         {step < 4 && (
           <View style={[
             styles.progressLine,
             currentStep > step && styles.progressLineActive
           ]} />
         )}
       </View>
     ))}
   </View>
 );


 const Step1 = () => (
   <View style={styles.stepContainer}>
     <View style={styles.iconHeader}>
       <View style={styles.iconCircle}>
         <Store size={32} color="#7C3AED" />
       </View>
       <Text style={styles.stepTitle}>Store Information</Text>
       <Text style={styles.stepSubtitle}>Tell us about your store</Text>
     </View>


     <View style={styles.inputGroup}>
       <Text style={styles.label}>Store Name *</Text>
       <TextInput
         style={styles.input}
         placeholder="Enter your store name"
         value={formData.storeName}
         onChangeText={(text) => updateField('storeName', text)}
         placeholderTextColor="#9CA3AF"
       />
     </View>


     <View style={styles.inputGroup}>
       <Text style={styles.label}>Category *</Text>
       <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
         {categories.map((cat) => (
           <TouchableOpacity
             key={cat}
             style={[
               styles.categoryChip,
               formData.category === cat && styles.categoryChipActive
             ]}
             onPress={() => updateField('category', cat)}
           >
             <Text style={[
               styles.categoryText,
               formData.category === cat && styles.categoryTextActive
             ]}>{cat}</Text>
           </TouchableOpacity>
         ))}
       </ScrollView>
     </View>


     <View style={styles.inputGroup}>
       <Text style={styles.label}>Description *</Text>
       <TextInput
         style={[styles.input, styles.textArea]}
         placeholder="Describe your store and what you offer"
         value={formData.description}
         onChangeText={(text) => updateField('description', text)}
         multiline
         numberOfLines={4}
         placeholderTextColor="#9CA3AF"
       />
     </View>
   </View>
 );


 const Step2 = () => (
   <View style={styles.stepContainer}>
     <View style={styles.iconHeader}>
       <View style={styles.iconCircle}>
         <MapPin size={32} color="#7C3AED" />
       </View>
       <Text style={styles.stepTitle}>Location Details</Text>
       <Text style={styles.stepSubtitle}>Where is your store located?</Text>
     </View>


     <View style={styles.inputGroup}>
       <Text style={styles.label}>Store Address *</Text>
       <TextInput
         style={[styles.input, styles.textArea]}
         placeholder="Enter full address"
         value={formData.address}
         onChangeText={(text) => updateField('address', text)}
         multiline
         numberOfLines={3}
         placeholderTextColor="#9CA3AF"
       />
     </View>


     <View style={styles.inputGroup}>
       <Text style={styles.label}>Zip Code *</Text>
       <TextInput
         style={styles.input}
         placeholder="Enter zip code"
         value={formData.zipCode}
         onChangeText={(text) => updateField('zipCode', text)}
         keyboardType="numeric"
         placeholderTextColor="#9CA3AF"
       />
     </View>


     <View style={styles.mapContainer}>
       <MapPin size={24} color="#7C3AED" style={styles.mapIcon} />
       <View style={styles.mapPlaceholder}>
         <Text style={styles.mapText}>Tap to set location on map</Text>
       </View>
     </View>


     <View style={styles.coordinatesRow}>
       <View style={styles.coordinateInput}>
         <Text style={styles.label}>Latitude</Text>
         <TextInput
           style={styles.input}
           placeholder="0.000000"
           value={formData.latitude}
           onChangeText={(text) => updateField('latitude', text)}
           keyboardType="decimal-pad"
           placeholderTextColor="#9CA3AF"
         />
       </View>
       <View style={styles.coordinateInput}>
         <Text style={styles.label}>Longitude</Text>
         <TextInput
           style={styles.input}
           placeholder="0.000000"
           value={formData.longitude}
           onChangeText={(text) => updateField('longitude', text)}
           keyboardType="decimal-pad"
           placeholderTextColor="#9CA3AF"
         />
       </View>
     </View>
   </View>
 );


 const Step3 = () => (
   <View style={styles.stepContainer}>
     <View style={styles.iconHeader}>
       <View style={styles.iconCircle}>
         <Upload size={32} color="#7C3AED" />
       </View>
       <Text style={styles.stepTitle}>Upload Documents</Text>
       <Text style={styles.stepSubtitle}>Add photos and verification documents</Text>
     </View>


     <View style={styles.inputGroup}>
       <Text style={styles.label}>Store Photos *</Text>
       <Text style={styles.helperText}>Upload at least 3 photos of your store</Text>
      
       <View style={styles.photoGrid}>
         {formData.storePhotos.map((photo, index) => (
           <View key={photo.id} style={styles.photoItem}>
             <Camera size={24} color="#7C3AED" />
             <Text style={styles.photoName}>Photo {index + 1}</Text>
           </View>
         ))}
         <TouchableOpacity
           style={styles.uploadButton}
           onPress={() => handleFileUpload('photo')}
         >
           <Upload size={24} color="#7C3AED" />
           <Text style={styles.uploadButtonText}>Add Photo</Text>
         </TouchableOpacity>
       </View>
     </View>


     {uploadProgress > 0 && uploadProgress < 100 && (
       <View style={styles.progressBarContainer}>
         <View style={styles.progressBarBg}>
           <View style={[styles.progressBarFill, { width: `${uploadProgress}%` }]} />
         </View>
         <Text style={styles.progressText}>{uploadProgress}%</Text>
       </View>
     )}


     <View style={styles.inputGroup}>
       <Text style={styles.label}>GST Certificate *</Text>
       <TouchableOpacity
         style={styles.documentUpload}
         onPress={() => handleFileUpload('gst')}
       >
         <FileText size={24} color={formData.gstDocument ? "#10B981" : "#7C3AED"} />
         <View style={styles.documentInfo}>
           <Text style={styles.documentText}>
             {formData.gstDocument ? formData.gstDocument.name : 'Upload GST Certificate'}
           </Text>
           <Text style={styles.documentSubtext}>PDF, JPG or PNG (Max 5MB)</Text>
         </View>
         {formData.gstDocument && <CheckCircle size={20} color="#10B981" />}
       </TouchableOpacity>
     </View>


     <View style={styles.inputGroup}>
       <Text style={styles.label}>Business License *</Text>
       <TouchableOpacity
         style={styles.documentUpload}
         onPress={() => handleFileUpload('license')}
       >
         <FileText size={24} color={formData.licenseDocument ? "#10B981" : "#7C3AED"} />
         <View style={styles.documentInfo}>
           <Text style={styles.documentText}>
             {formData.licenseDocument ? formData.licenseDocument.name : 'Upload Business License'}
           </Text>
           <Text style={styles.documentSubtext}>PDF, JPG or PNG (Max 5MB)</Text>
         </View>
         {formData.licenseDocument && <CheckCircle size={20} color="#10B981" />}
       </TouchableOpacity>
     </View>
   </View>
 );


 const Step4 = () => (
   <View style={styles.stepContainer}>
     <View style={styles.iconHeader}>
       <View style={styles.iconCircle}>
         <CheckCircle size={32} color="#7C3AED" />
       </View>
       <Text style={styles.stepTitle}>Review & Submit</Text>
       <Text style={styles.stepSubtitle}>Please review your information</Text>
     </View>


     <View style={styles.reviewSection}>
       <Text style={styles.reviewSectionTitle}>Store Information</Text>
       <View style={styles.reviewItem}>
         <Text style={styles.reviewLabel}>Store Name</Text>
         <Text style={styles.reviewValue}>{formData.storeName || 'Not provided'}</Text>
       </View>
       <View style={styles.reviewItem}>
         <Text style={styles.reviewLabel}>Category</Text>
         <Text style={styles.reviewValue}>{formData.category || 'Not selected'}</Text>
       </View>
       <View style={styles.reviewItem}>
         <Text style={styles.reviewLabel}>Description</Text>
         <Text style={styles.reviewValue}>{formData.description || 'Not provided'}</Text>
       </View>
     </View>


     <View style={styles.reviewSection}>
       <Text style={styles.reviewSectionTitle}>Location</Text>
       <View style={styles.reviewItem}>
         <Text style={styles.reviewLabel}>Address</Text>
         <Text style={styles.reviewValue}>{formData.address || 'Not provided'}</Text>
       </View>
       <View style={styles.reviewItem}>
         <Text style={styles.reviewLabel}>Zip Code</Text>
         <Text style={styles.reviewValue}>{formData.zipCode || 'Not provided'}</Text>
       </View>
     </View>


     <View style={styles.reviewSection}>
       <Text style={styles.reviewSectionTitle}>Documents</Text>
       <View style={styles.reviewItem}>
         <Text style={styles.reviewLabel}>Store Photos</Text>
         <Text style={styles.reviewValue}>{formData.storePhotos.length} photos uploaded</Text>
       </View>
       <View style={styles.reviewItem}>
         <Text style={styles.reviewLabel}>GST Certificate</Text>
         <Text style={styles.reviewValue}>{formData.gstDocument ? '✓ Uploaded' : 'Not uploaded'}</Text>
       </View>
       <View style={styles.reviewItem}>
         <Text style={styles.reviewLabel}>Business License</Text>
         <Text style={styles.reviewValue}>{formData.licenseDocument ? '✓ Uploaded' : 'Not uploaded'}</Text>
       </View>
     </View>


     <View style={styles.disclaimer}>
       <Text style={styles.disclaimerText}>
         By submitting, you agree to our Terms of Service and confirm that all information provided is accurate.
       </Text>
     </View>
   </View>
 );


 const ApprovalPending = () => (
   <View style={styles.approvalContainer}>
     <View style={styles.approvalIcon}>
       <Clock size={64} color="#7C3AED" />
     </View>
     <Text style={styles.approvalTitle}>Verification Pending</Text>
     <Text style={styles.approvalSubtitle}>
       Your store setup has been submitted successfully. Our team will review your information and documents.
     </Text>
     <View style={styles.approvalInfo}>
       <View style={styles.approvalInfoItem}>
         <Text style={styles.approvalInfoLabel}>Status</Text>
         <View style={styles.statusBadge}>
           <Text style={styles.statusText}>Under Review</Text>
         </View>
       </View>
       <View style={styles.approvalInfoItem}>
         <Text style={styles.approvalInfoLabel}>Expected Time</Text>
         <Text style={styles.approvalInfoValue}>24-48 hours</Text>
       </View>
     </View>
     <Text style={styles.approvalNote}>
       You'll receive an email notification once your store is approved. You can check the status anytime in your dashboard.
     </Text>
   </View>
 );


 if (isSubmitted) {
   return (
     <View style={styles.container}>
       <ApprovalPending />
     </View>
   );
 }


 return (
   <View style={styles.container}>
     <View style={styles.header}>
       <Text style={styles.headerTitle}>Store Setup</Text>
       <Text style={styles.headerSubtitle}>Step {currentStep} of 4</Text>
     </View>


     <ProgressBar />


     <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
       {currentStep === 1 && <Step1 />}
       {currentStep === 2 && <Step2 />}
       {currentStep === 3 && <Step3 />}
       {currentStep === 4 && <Step4 />}
     </ScrollView>


     <View style={styles.buttonContainer}>
       {currentStep > 1 && (
         <TouchableOpacity style={styles.backButton} onPress={prevStep}>
           <Text style={styles.backButtonText}>Back</Text>
         </TouchableOpacity>
       )}
       <TouchableOpacity
         style={[styles.nextButton, currentStep === 1 && styles.nextButtonFull]}
         onPress={currentStep === 4 ? handleSubmit : nextStep}
       >
         <Text style={styles.nextButtonText}>
           {currentStep === 4 ? 'Submit for Review' : 'Continue'}
         </Text>
         <ChevronRight size={20} color="#fff" />
       </TouchableOpacity>
     </View>
   </View>
 );
};


const styles = StyleSheet.create({
 container: {
   flex: 1,
   backgroundColor: '#F9FAFB',
 },
 header: {
   backgroundColor: '#fff',
   paddingTop: Platform.OS === 'ios' ? 60 : 40,
   paddingBottom: 20,
   paddingHorizontal: 20,
   borderBottomWidth: 1,
   borderBottomColor: '#E5E7EB',
 },
 headerTitle: {
   fontSize: 28,
   fontWeight: '700',
   color: '#111827',
   marginBottom: 4,
 },
 headerSubtitle: {
   fontSize: 14,
   color: '#6B7280',
 },
 progressContainer: {
   flexDirection: 'row',
   alignItems: 'center',
   justifyContent: 'center',
   paddingVertical: 24,
   backgroundColor: '#fff',
   marginBottom: 8,
 },
 progressStep: {
   flexDirection: 'row',
   alignItems: 'center',
 },
 progressCircle: {
   width: 36,
   height: 36,
   borderRadius: 18,
   backgroundColor: '#E5E7EB',
   alignItems: 'center',
   justifyContent: 'center',
 },
 progressCircleActive: {
   backgroundColor: '#7C3AED',
 },
 progressNumber: {
   color: '#6B7280',
   fontSize: 14,
   fontWeight: '600',
 },
 progressLine: {
   width: 40,
   height: 2,
   backgroundColor: '#E5E7EB',
   marginHorizontal: 4,
 },
 progressLineActive: {
   backgroundColor: '#7C3AED',
 },
 scrollView: {
   flex: 1,
 },
 stepContainer: {
   padding: 20,
 },
 iconHeader: {
   alignItems: 'center',
   marginBottom: 32,
 },
 iconCircle: {
   width: 80,
   height: 80,
   borderRadius: 40,
   backgroundColor: '#EDE9FE',
   alignItems: 'center',
   justifyContent: 'center',
   marginBottom: 16,
 },
 stepTitle: {
   fontSize: 24,
   fontWeight: '700',
   color: '#111827',
   marginBottom: 8,
 },
 stepSubtitle: {
   fontSize: 14,
   color: '#6B7280',
   textAlign: 'center',
 },
 inputGroup: {
   marginBottom: 24,
 },
 label: {
   fontSize: 14,
   fontWeight: '600',
   color: '#374151',
   marginBottom: 8,
 },
 input: {
   backgroundColor: '#fff',
   borderWidth: 1,
   borderColor: '#D1D5DB',
   borderRadius: 12,
   padding: 16,
   fontSize: 16,
   color: '#111827',
 },
 textArea: {
   minHeight: 100,
   textAlignVertical: 'top',
 },
 categoryScroll: {
   flexDirection: 'row',
 },
 categoryChip: {
   backgroundColor: '#fff',
   borderWidth: 1,
   borderColor: '#D1D5DB',
   borderRadius: 20,
   paddingVertical: 10,
   paddingHorizontal: 20,
   marginRight: 12,
 },
 categoryChipActive: {
   backgroundColor: '#7C3AED',
   borderColor: '#7C3AED',
 },
 categoryText: {
   fontSize: 14,
   color: '#374151',
   fontWeight: '500',
 },
 categoryTextActive: {
   color: '#fff',
 },
 mapContainer: {
   marginTop: 16,
   marginBottom: 24,
   position: 'relative',
 },
 mapPlaceholder: {
   height: 200,
   backgroundColor: '#EDE9FE',
   borderRadius: 12,
   alignItems: 'center',
   justifyContent: 'center',
   borderWidth: 2,
   borderColor: '#7C3AED',
   borderStyle: 'dashed',
 },
 mapIcon: {
   position: 'absolute',
   top: '50%',
   left: '50%',
   marginTop: -32,
   marginLeft: -12,
   zIndex: 1,
 },
 mapText: {
   marginTop: 40,
   fontSize: 14,
   color: '#7C3AED',
   fontWeight: '500',
 },
 coordinatesRow: {
   flexDirection: 'row',
   gap: 12,
 },
 coordinateInput: {
   flex: 1,
 },
 helperText: {
   fontSize: 12,
   color: '#6B7280',
   marginBottom: 12,
 },
 photoGrid: {
   flexDirection: 'row',
   flexWrap: 'wrap',
   gap: 12,
 },
 photoItem: {
   width: 100,
   height: 100,
   backgroundColor: '#EDE9FE',
   borderRadius: 12,
   alignItems: 'center',
   justifyContent: 'center',
 },
 photoName: {
   marginTop: 8,
   fontSize: 12,
   color: '#7C3AED',
 },
 uploadButton: {
   width: 100,
   height: 100,
   backgroundColor: '#fff',
   borderRadius: 12,
   borderWidth: 2,
   borderColor: '#7C3AED',
   borderStyle: 'dashed',
   alignItems: 'center',
   justifyContent: 'center',
 },
 uploadButtonText: {
   marginTop: 8,
   fontSize: 12,
   color: '#7C3AED',
   fontWeight: '500',
 },
 progressBarContainer: {
   marginBottom: 24,
 },
 progressBarBg: {
   height: 8,
   backgroundColor: '#E5E7EB',
   borderRadius: 4,
   overflow: 'hidden',
 },
 progressBarFill: {
   height: '100%',
   backgroundColor: '#7C3AED',
 },
 progressText: {
   textAlign: 'right',
   marginTop: 4,
   fontSize: 12,
   color: '#6B7280',
 },
 documentUpload: {
   flexDirection: 'row',
   alignItems: 'center',
   backgroundColor: '#fff',
   borderWidth: 1,
   borderColor: '#D1D5DB',
   borderRadius: 12,
   padding: 16,
 },
 documentInfo: {
   flex: 1,
   marginLeft: 12,
 },
 documentText: {
   fontSize: 14,
   fontWeight: '500',
   color: '#111827',
   marginBottom: 4,
 },
 documentSubtext: {
   fontSize: 12,
   color: '#6B7280',
 },
 reviewSection: {
   backgroundColor: '#fff',
   borderRadius: 12,
   padding: 16,
   marginBottom: 16,
 },
 reviewSectionTitle: {
   fontSize: 16,
   fontWeight: '700',
   color: '#111827',
   marginBottom: 16,
 },
 reviewItem: {
   marginBottom: 12,
 },
 reviewLabel: {
   fontSize: 12,
   color: '#6B7280',
   marginBottom: 4,
 },
 reviewValue: {
   fontSize: 14,
   color: '#111827',
   fontWeight: '500',
 },
 disclaimer: {
   backgroundColor: '#FEF3C7',
   borderRadius: 12,
   padding: 16,
   marginTop: 8,
 },
 disclaimerText: {
   fontSize: 12,
   color: '#92400E',
   lineHeight: 18,
 },
 buttonContainer: {
   flexDirection: 'row',
   padding: 20,
   backgroundColor: '#fff',
   borderTopWidth: 1,
   borderTopColor: '#E5E7EB',
   gap: 12,
 },
 backButton: {
   flex: 1,
   backgroundColor: '#fff',
   borderWidth: 1,
   borderColor: '#D1D5DB',
   borderRadius: 12,
   padding: 16,
   alignItems: 'center',
 },
 backButtonText: {
   fontSize: 16,
   fontWeight: '600',
   color: '#374151',
 },
 nextButton: {
   flex: 2,
   backgroundColor: '#7C3AED',
   borderRadius: 12,
   padding: 16,
   flexDirection: 'row',
   alignItems: 'center',
   justifyContent: 'center',
 },
 nextButtonFull: {
   flex: 1,
 },
 nextButtonText: {
   fontSize: 16,
   fontWeight: '600',
   color: '#fff',
   marginRight: 8,
 },
 approvalContainer: {
   flex: 1,
   alignItems: 'center',
   justifyContent: 'center',
   padding: 20,
 },
 approvalIcon: {
   marginBottom: 24,
 },
 approvalTitle: {
   fontSize: 24,
   fontWeight: '700',
   color: '#111827',
   marginBottom: 12,
   textAlign: 'center',
 },
 approvalSubtitle: {
   fontSize: 16,
   color: '#6B7280',
   textAlign: 'center',
   marginBottom: 32,
   lineHeight: 24,
 },
 approvalInfo: {
   width: '100%',
   backgroundColor: '#fff',
   borderRadius: 12,
   padding: 20,
   marginBottom: 24,
 },
 approvalInfoItem: {
   marginBottom: 16,
 },
 approvalInfoLabel: {
   fontSize: 12,
   color: '#6B7280',
   marginBottom: 8,
 },
 statusBadge: {
   backgroundColor: '#FEF3C7',
   paddingVertical: 6,
   paddingHorizontal: 12,
   borderRadius: 16,
   alignSelf: 'flex-start',
 },
 statusText: {
   fontSize: 14,
   fontWeight: '600',
   color: '#92400E',
 },
 approvalInfoValue: {
   fontSize: 16,
   fontWeight: '600',
   color: '#111827',
 },
 approvalNote: {
   fontSize: 14,
   color: '#6B7280',
   textAlign: 'center',
   lineHeight: 20,
 },
});


export default StoreSetupWizard;

// Store Verification Status

import React, { useState } from 'react';
import {
 View,
 Text,
 StyleSheet,
 TouchableOpacity,
 ScrollView,
 StatusBar,
} from 'react-native';


const StoreVerificationScreen = () => {
 // Change this to 'pending', 'approved', or 'rejected' to see different states
 const [verificationStatus, setVerificationStatus] = useState('pending');
 const [feedbackMessage, setFeedbackMessage] = useState(
   'Your business license document is unclear. Please upload a high-quality image showing all details clearly.'
 );


 const renderStatusIcon = () => {
   if (verificationStatus === 'pending') {
     return (
       <View style={styles.iconContainer}>
         <View style={styles.pendingIcon}>
           <Text style={styles.iconText}>⏱️</Text>
         </View>
       </View>
     );
   } else if (verificationStatus === 'approved') {
     return (
       <View style={styles.iconContainer}>
         <View style={styles.approvedIcon}>
           <Text style={styles.iconText}>✓</Text>
         </View>
       </View>
     );
   } else {
     return (
       <View style={styles.iconContainer}>
         <View style={styles.rejectedIcon}>
           <Text style={styles.iconText}>✕</Text>
         </View>
       </View>
     );
   }
 };


 const getStatusTitle = () => {
   if (verificationStatus === 'pending') {
     return 'Verification Pending';
   } else if (verificationStatus === 'approved') {
     return 'Store Approved!';
   } else {
     return 'Verification Rejected';
   }
 };


 const getStatusDescription = () => {
   if (verificationStatus === 'pending') {
     return 'Your store verification is currently under review. This process typically takes 24-48 hours. We will notify you once the review is complete.';
   } else if (verificationStatus === 'approved') {
     return 'Congratulations! Your store has been successfully verified. You can now start selling on our platform.';
   } else {
     return 'Unfortunately, your store verification was not approved. Please review the feedback below and resubmit your documents.';
   }
 };


 const handleResubmit = () => {
   console.log('Resubmit documents');
   // Navigate to document upload screen
 };


 const changeStatus = (status) => {
   setVerificationStatus(status);
 };


 return (
   <View style={styles.container}>
     <StatusBar barStyle="dark-content" backgroundColor="#F5F5FF" />
    
     {/* Header */}
     <View style={styles.header}>
       <TouchableOpacity style={styles.backButton}>
         <Text style={styles.backIcon}>←</Text>
       </TouchableOpacity>
       <Text style={styles.headerTitle}>Verification Status</Text>
       <View style={styles.placeholder} />
     </View>


     <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
       {/* Status Icon */}
       {renderStatusIcon()}


       {/* Status Title */}
       <Text style={styles.statusTitle}>{getStatusTitle()}</Text>


       {/* Status Description */}
       <Text style={styles.statusDescription}>{getStatusDescription()}</Text>


       {/* Feedback Message (Only for Rejected) */}
       {verificationStatus === 'rejected' && (
         <View style={styles.feedbackContainer}>
           <View style={styles.feedbackHeader}>
             <Text style={styles.feedbackIcon}>ℹ️</Text>
             <Text style={styles.feedbackTitle}>Feedback</Text>
           </View>
           <Text style={styles.feedbackMessage}>{feedbackMessage}</Text>
         </View>
       )}


       {/* Status Timeline */}
       <View style={styles.timelineContainer}>
         <View style={styles.timelineItem}>
           <View style={[styles.timelineDot, styles.timelineDotActive]} />
           <View style={styles.timelineContent}>
             <Text style={styles.timelineTitle}>Documents Submitted</Text>
             <Text style={styles.timelineDate}>Nov 14, 2025 - 10:30 AM</Text>
           </View>
         </View>


         <View style={styles.timelineLine} />


         <View style={styles.timelineItem}>
           <View
             style={[
               styles.timelineDot,
               verificationStatus !== 'pending' && styles.timelineDotActive,
             ]}
           />
           <View style={styles.timelineContent}>
             <Text
               style={[
                 styles.timelineTitle,
                 verificationStatus === 'pending' && styles.timelineTitleInactive,
               ]}>
               Under Review
             </Text>
             <Text style={styles.timelineDate}>
               {verificationStatus !== 'pending'
                 ? 'Nov 15, 2025 - 02:15 PM'
                 : 'Pending'}
             </Text>
           </View>
         </View>


         <View style={styles.timelineLine} />


         <View style={styles.timelineItem}>
           <View
             style={[
               styles.timelineDot,
               verificationStatus === 'approved' && styles.timelineDotActive,
             ]}
           />
           <View style={styles.timelineContent}>
             <Text
               style={[
                 styles.timelineTitle,
                 verificationStatus !== 'approved' && styles.timelineTitleInactive,
               ]}>
               {verificationStatus === 'approved' ? 'Approved' : 'Final Decision'}
             </Text>
             <Text style={styles.timelineDate}>
               {verificationStatus === 'approved'
                 ? 'Nov 15, 2025 - 04:30 PM'
                 : 'Pending'}
             </Text>
           </View>
         </View>
       </View>


       {/* Demo Buttons (Remove in production) */}
       <View style={styles.demoContainer}>
         <Text style={styles.demoTitle}>Demo: Switch Status</Text>
         <View style={styles.demoButtons}>
           <TouchableOpacity
             style={[styles.demoButton, styles.demoButtonPending]}
             onPress={() => changeStatus('pending')}>
             <Text style={styles.demoButtonText}>Pending</Text>
           </TouchableOpacity>
           <TouchableOpacity
             style={[styles.demoButton, styles.demoButtonApproved]}
             onPress={() => changeStatus('approved')}>
             <Text style={styles.demoButtonText}>Approved</Text>
           </TouchableOpacity>
           <TouchableOpacity
             style={[styles.demoButton, styles.demoButtonRejected]}
             onPress={() => changeStatus('rejected')}>
             <Text style={styles.demoButtonText}>Rejected</Text>
           </TouchableOpacity>
         </View>
       </View>
     </ScrollView>


     {/* Action Button */}
     {verificationStatus === 'rejected' && (
       <View style={styles.buttonContainer}>
         <TouchableOpacity style={styles.resubmitButton} onPress={handleResubmit}>
           <Text style={styles.resubmitButtonText}>Resubmit Documents</Text>
           <Text style={styles.buttonIcon}>→</Text>
         </TouchableOpacity>
       </View>
     )}


     {verificationStatus === 'approved' && (
       <View style={styles.buttonContainer}>
         <TouchableOpacity style={styles.resubmitButton}>
           <Text style={styles.resubmitButtonText}>Go to Dashboard</Text>
           <Text style={styles.buttonIcon}>→</Text>
         </TouchableOpacity>
       </View>
     )}
   </View>
 );
};


const styles = StyleSheet.create({
 container: {
   flex: 1,
   backgroundColor: '#F5F5FF',
 },
 header: {
   flexDirection: 'row',
   alignItems: 'center',
   justifyContent: 'space-between',
   paddingHorizontal: 20,
   paddingVertical: 16,
   backgroundColor: '#FFFFFF',
 },
 backButton: {
   width: 40,
   height: 40,
   alignItems: 'center',
   justifyContent: 'center',
 },
 backIcon: {
   fontSize: 24,
   color: '#333',
 },
 headerTitle: {
   fontSize: 18,
   fontWeight: '600',
   color: '#333',
 },
 placeholder: {
   width: 40,
 },
 scrollView: {
   flex: 1,
 },
 iconContainer: {
   alignItems: 'center',
   marginTop: 40,
   marginBottom: 24,
 },
 pendingIcon: {
   width: 100,
   height: 100,
   borderRadius: 50,
   backgroundColor: '#FFF4E6',
   alignItems: 'center',
   justifyContent: 'center',
 },
 approvedIcon: {
   width: 100,
   height: 100,
   borderRadius: 50,
   backgroundColor: '#E8F5E9',
   alignItems: 'center',
   justifyContent: 'center',
 },
 rejectedIcon: {
   width: 100,
   height: 100,
   borderRadius: 50,
   backgroundColor: '#FFEBEE',
   alignItems: 'center',
   justifyContent: 'center',
 },
 iconText: {
   fontSize: 48,
 },
 statusTitle: {
   fontSize: 28,
   fontWeight: '700',
   color: '#333',
   textAlign: 'center',
   marginBottom: 12,
   paddingHorizontal: 20,
 },
 statusDescription: {
   fontSize: 15,
   color: '#666',
   textAlign: 'center',
   lineHeight: 22,
   paddingHorizontal: 32,
   marginBottom: 32,
 },
 feedbackContainer: {
   backgroundColor: '#FFF3CD',
   marginHorizontal: 20,
   padding: 16,
   borderRadius: 12,
   marginBottom: 32,
   borderLeftWidth: 4,
   borderLeftColor: '#FF9800',
 },
 feedbackHeader: {
   flexDirection: 'row',
   alignItems: 'center',
   marginBottom: 8,
 },
 feedbackIcon: {
   fontSize: 20,
   marginRight: 8,
 },
 feedbackTitle: {
   fontSize: 16,
   fontWeight: '600',
   color: '#856404',
 },
 feedbackMessage: {
   fontSize: 14,
   color: '#856404',
   lineHeight: 20,
 },
 timelineContainer: {
   backgroundColor: '#FFFFFF',
   marginHorizontal: 20,
   padding: 20,
   borderRadius: 16,
   marginBottom: 24,
 },
 timelineItem: {
   flexDirection: 'row',
   alignItems: 'flex-start',
 },
 timelineDot: {
   width: 16,
   height: 16,
   borderRadius: 8,
   backgroundColor: '#E0E0E0',
   marginTop: 2,
   marginRight: 12,
 },
 timelineDotActive: {
   backgroundColor: '#7C3AED',
 },
 timelineContent: {
   flex: 1,
 },
 timelineTitle: {
   fontSize: 15,
   fontWeight: '600',
   color: '#333',
   marginBottom: 4,
 },
 timelineTitleInactive: {
   color: '#999',
 },
 timelineDate: {
   fontSize: 13,
   color: '#999',
 },
 timelineLine: {
   width: 2,
   height: 24,
   backgroundColor: '#E0E0E0',
   marginLeft: 7,
   marginVertical: 4,
 },
 buttonContainer: {
   padding: 20,
   backgroundColor: '#FFFFFF',
   borderTopWidth: 1,
   borderTopColor: '#F0F0F0',
 },
 resubmitButton: {
   backgroundColor: '#7C3AED',
   paddingVertical: 16,
   borderRadius: 12,
   flexDirection: 'row',
   alignItems: 'center',
   justifyContent: 'center',
 },
 resubmitButtonText: {
   color: '#FFFFFF',
   fontSize: 16,
   fontWeight: '600',
   marginRight: 8,
 },
 buttonIcon: {
   color: '#FFFFFF',
   fontSize: 18,
 },
 demoContainer: {
   backgroundColor: '#FFFFFF',
   marginHorizontal: 20,
   padding: 20,
   borderRadius: 16,
   marginBottom: 24,
 },
 demoTitle: {
   fontSize: 14,
   fontWeight: '600',
   color: '#666',
   marginBottom: 12,
 },
 demoButtons: {
   flexDirection: 'row',
   justifyContent: 'space-between',
 },
 demoButton: {
   flex: 1,
   paddingVertical: 10,
   borderRadius: 8,
   alignItems: 'center',
   marginHorizontal: 4,
 },
 demoButtonPending: {
   backgroundColor: '#FFF4E6',
 },
 demoButtonApproved: {
   backgroundColor: '#E8F5E9',
 },
 demoButtonRejected: {
   backgroundColor: '#FFEBEE',
 },
 demoButtonText: {
   fontSize: 13,
   fontWeight: '600',
   color: '#333',
 },
});


export default StoreVerificationScreen;


// Dashboard 
// React Native Seller Dashboard - Purple Theme
// Install: npm install lucide-react-native react-native-svg

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import {
  Bell,
  User,
  Package,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  Archive,
  TrendingDown,
  Tag,
  ArrowUpRight,
} from 'lucide-react-native';

export default function SellerDashboard() {
  const inventoryStats = [
    { 
      label: 'Total Products', 
      value: '1,248', 
      trend: '+12.5%',
      icon: Package, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
    { 
      label: 'Out of Stock', 
      value: '23', 
      trend: 'Critical',
      icon: AlertTriangle, 
      color: '#EF4444',
      lightBg: '#FEE2E2',
    },
    { 
      label: 'Low Stock', 
      value: '87', 
      trend: 'Action Needed',
      icon: TrendingDown, 
      color: '#F59E0B',
      lightBg: '#FEF3C7',
    },
    { 
      label: 'Categories', 
      value: '42', 
      trend: 'Active',
      icon: Archive, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
  ];

  const quickActions = [
    { 
      label: 'Manage Inventory', 
      description: 'Update stock levels',
      icon: Package, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
    { 
      label: 'Manage Cart', 
      description: 'View active carts',
      icon: ShoppingCart, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
    { 
      label: 'View Purchases', 
      description: 'Track order history',
      icon: TrendingUp, 
      color: '#7C3AED',
      lightBg: '#F3E8FF',
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      <View style={styles.container}>
        {/* Purple Header with Rounded Bottom */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Dashboard</Text>
            <Text style={styles.headerSubtitle}>My Awesome Store</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.notificationBtn}>
              <Bell size={22} color="#FFFFFF" strokeWidth={2} />
              <View style={styles.notificationDot} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileBtn}>
              <User size={20} color="#7C3AED" strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Inventory Overview */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Inventory Overview</Text>
            
            <View style={styles.statsGrid}>
              {inventoryStats.map((stat, index) => {
                const IconComponent = stat.icon;
                return (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.statCard}
                    activeOpacity={0.7}
                  >
                    <View style={styles.statTop}>
                      <View style={[styles.iconWrapper, { backgroundColor: stat.lightBg }]}>
                        <IconComponent size={22} color={stat.color} strokeWidth={2} />
                      </View>
                    </View>
                    
                    <Text style={styles.statValue}>{stat.value}</Text>
                    <Text style={styles.statLabel}>{stat.label}</Text>
                    
                    <View style={styles.statFooter}>
                      <Text style={[styles.statTrend, { color: stat.color }]}>
                        {stat.trend}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Critical Alerts */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Critical Alerts</Text>
              <TouchableOpacity>
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.alertCard}>
              <View style={styles.alertLeft}>
                <View style={styles.alertIconWrapper}>
                  <AlertTriangle size={20} color="#EF4444" strokeWidth={2.5} />
                </View>
                <View style={styles.alertContent}>
                  <Text style={styles.alertTitle}>Out of Stock Items</Text>
                  <Text style={styles.alertDescription}>23 products need immediate restock</Text>
                </View>
              </View>
              <ChevronRight size={20} color="#9CA3AF" strokeWidth={2} />
            </View>

            <View style={styles.alertCard}>
              <View style={styles.alertLeft}>
                <View style={[styles.alertIconWrapper, { backgroundColor: '#FEF3C7' }]}>
                  <TrendingDown size={20} color="#F59E0B" strokeWidth={2.5} />
                </View>
                <View style={styles.alertContent}>
                  <Text style={styles.alertTitle}>Low Stock Warning</Text>
                  <Text style={styles.alertDescription}>87 items below threshold level</Text>
                </View>
              </View>
              <ChevronRight size={20} color="#9CA3AF" strokeWidth={2} />
            </View>
          </View>

          {/* Promotional Banner */}
          <View style={styles.section}>
            <TouchableOpacity style={styles.promoBanner} activeOpacity={0.9}>
              <View style={styles.promoContent}>
                <View style={styles.promoBadge}>
                  <Tag size={14} color="#7C3AED" strokeWidth={2.5} />
                  <Text style={styles.promoBadgeText}>SPECIAL OFFER</Text>
                </View>
                
                <Text style={styles.promoTitle}>Bulk Order Discount</Text>
                <Text style={styles.promoDescription}>
                  Save up to 35% on bulk inventory orders. Free shipping on orders above $500.
                </Text>
                
                <View style={styles.promoFooter}>
                  <View style={styles.promoDiscount}>
                    <Text style={styles.promoDiscountText}>35% OFF</Text>
                  </View>
                  <View style={styles.promoButton}>
                    <Text style={styles.promoButtonText}>Learn More</Text>
                    <ArrowUpRight size={16} color="#7C3AED" strokeWidth={2.5} />
                  </View>
                </View>
              </View>
              
              <View style={styles.promoDecoration}>
                <View style={styles.promoCircle1} />
                <View style={styles.promoCircle2} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Quick Actions */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            
            <View style={styles.actionsContainer}>
              {quickActions.map((action, index) => {
                const IconComponent = action.icon;
                return (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.actionCard}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.actionIcon, { backgroundColor: action.lightBg }]}>
                      <IconComponent size={24} color={action.color} strokeWidth={2} />
                    </View>
                    <View style={styles.actionContent}>
                      <Text style={styles.actionLabel}>{action.label}</Text>
                      <Text style={styles.actionDescription}>{action.description}</Text>
                    </View>
                    <ChevronRight size={20} color="#D1D5DB" strokeWidth={2} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={{ height: 20 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#7C3AED',
  },
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    paddingTop: 50,
    paddingBottom: 30,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#7C3AED',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E9D5FF',
    fontWeight: '500',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notificationBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7C3AED',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 8,
  },
  statFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statTrend: {
    fontSize: 12,
    fontWeight: '600',
  },
  alertCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  alertLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  alertIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  alertDescription: {
    fontSize: 13,
    color: '#6B7280',
  },
  promoBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  promoContent: {
    padding: 20,
    zIndex: 1,
  },
  promoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
    marginBottom: 12,
  },
  promoBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
    letterSpacing: 0.5,
  },
  promoTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  promoDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  promoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  promoDiscount: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  promoDiscountText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#D97706',
  },
  promoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  promoButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#7C3AED',
  },
  promoDecoration: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 100,
    zIndex: 0,
  },
  promoCircle1: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F3E8FF',
    top: -30,
    right: -40,
    opacity: 0.6,
  },
  promoCircle2: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E9D5FF',
    bottom: -20,
    right: 20,
    opacity: 0.5,
  },
  actionsContainer: {
    gap: 12,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionContent: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  actionDescription: {
    fontSize: 13,
    color: '#6B7280',
  },
});

// Product Management


import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Modal,
  StyleSheet,
  StatusBar,
  Alert
} from 'react-native';
import { 
  Search, 
  SlidersHorizontal, 
  Grid3x3, 
  List, 
  Plus, 
  Edit2, 
  Trash2, 
  Camera, 
  X, 
  Check, 
  ChevronLeft,
  Package,
  ShoppingCart,
  TrendingUp,
  Filter,
  Download,
  Minus,
  PackagePlus,
  PackageMinus,
  Zap,
  Layers
} from 'lucide-react-native';

// Pre-created products from backend
const PRE_CREATED_PRODUCTS = {
  Electronics: [
    { name: 'Wireless Headphones', brand: 'SoundMax', price: '149.99', image: '🎧' },
    { name: 'Smart Watch Pro', brand: 'TechWear', price: '299.99', image: '⌚' },
    { name: 'Bluetooth Speaker', brand: 'AudioTech', price: '79.99', image: '🔊' },
    { name: 'Laptop Stand', brand: 'DeskPro', price: '49.99', image: '💻' },
    { name: 'Wireless Mouse', brand: 'ClickMaster', price: '29.99', image: '🖱️' },
  ],
  Fashion: [
    { name: 'Leather Backpack', brand: 'UrbanStyle', price: '89.99', image: '🎒' },
    { name: 'Designer Sunglasses', brand: 'LuxVision', price: '129.99', image: '🕶️' },
    { name: 'Leather Wallet', brand: 'ClassicLeather', price: '45.99', image: '👛' },
    { name: 'Canvas Tote Bag', brand: 'EcoStyle', price: '34.99', image: '👜' },
    { name: 'Baseball Cap', brand: 'StreetWear', price: '24.99', image: '🧢' },
  ],
  Sports: [
    { name: 'Running Shoes', brand: 'RunFast', price: '79.99', image: '👟' },
    { name: 'Yoga Mat', brand: 'FlexFit', price: '39.99', image: '🧘' },
    { name: 'Water Bottle', brand: 'HydroLife', price: '19.99', image: '💧' },
    { name: 'Gym Bag', brand: 'FitGear', price: '54.99', image: '🎽' },
    { name: 'Resistance Bands', brand: 'PowerFlex', price: '29.99', image: '💪' },
  ],
  Home: [
    { name: 'Desk Lamp', brand: 'BrightLight', price: '44.99', image: '💡' },
    { name: 'Coffee Maker', brand: 'BrewMaster', price: '89.99', image: '☕' },
    { name: 'Wall Clock', brand: 'TimeStyle', price: '34.99', image: '🕐' },
    { name: 'Throw Pillow', brand: 'ComfyHome', price: '24.99', image: '🛋️' },
    { name: 'Plant Pot', brand: 'GreenSpace', price: '19.99', image: '🌱' },
  ]
};

const ProductManagementApp = () => {
  const [currentScreen, setCurrentScreen] = useState('list');
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [quickAddVisible, setQuickAddVisible] = useState(false);
  const [autoPopulateVisible, setAutoPopulateVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [stockAdjustment, setStockAdjustment] = useState('');
  
  const [products, setProducts] = useState([
    {
      id: '1',
      name: 'Wireless Headphones',
      description: 'Premium noise-cancelling wireless headphones with 30h battery life',
      category: 'Electronics',
      brand: 'SoundMax',
      price: '149.99',
      stock: '45',
      sku: 'WH-001',
      barcode: '1234567890123',
      image: '🎧',
      status: 'In Stock',
      variants: 'Black, White, Blue'
    },
    {
      id: '2',
      name: 'Smart Watch Pro',
      description: 'Fitness tracker with heart rate monitor and GPS tracking',
      category: 'Electronics',
      brand: 'TechWear',
      price: '299.99',
      stock: '12',
      sku: 'SW-002',
      barcode: '1234567890124',
      image: '⌚',
      status: 'Low Stock',
      variants: 'Silver, Gold, Black'
    }
  ]);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    brand: '',
    price: '',
    costPrice: '',
    stock: '',
    minStock: '',
    maxStock: '',
    sku: '',
    barcode: '',
    variants: '',
    weight: '',
    dimensions: '',
    manufacturer: '',
    supplier: '',
    warranty: '',
    tags: '',
    notes: '',
    image: '📦'
  });

  const categories = ['All', 'Electronics', 'Fashion', 'Sports', 'Home'];
  const statuses = ['All', 'In Stock', 'Low Stock', 'Out of Stock'];

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || product.status === selectedStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleSaveProduct = () => {
    if (selectedProduct) {
      setProducts(products.map(p => p.id === selectedProduct.id ? { ...formData, id: p.id, status: getStatus(formData.stock) } : p));
    } else {
      const newProduct = {
        ...formData,
        id: Date.now().toString(),
        status: getStatus(formData.stock),
        sku: `SKU-${Date.now()}`,
        barcode: `${Math.floor(Math.random() * 9000000000000) + 1000000000000}`,
        description: formData.description || `High-quality ${formData.name}`,
        variants: formData.variants || 'Standard'
      };
      setProducts([...products, newProduct]);
    }
    resetForm();
    setCurrentScreen('list');
  };

  const getStatus = (stock) => {
    const s = parseInt(stock);
    return s > 20 ? 'In Stock' : s > 0 ? 'Low Stock' : 'Out of Stock';
  };

  const handleEditProduct = (product) => {
    setSelectedProduct(product);
    setFormData(product);
    setCurrentScreen('form');
  };

  const handleDeleteProduct = (id) => {
    Alert.alert(
      'Delete Product',
      'Are you sure you want to delete this product?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            setProducts(products.filter(p => p.id !== id));
            if (currentScreen === 'detail') {
              setCurrentScreen('list');
            }
          }
        }
      ]
    );
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      brand: '',
      price: '',
      costPrice: '',
      stock: '',
      minStock: '',
      maxStock: '',
      sku: '',
      barcode: '',
      variants: '',
      weight: '',
      dimensions: '',
      manufacturer: '',
      supplier: '',
      warranty: '',
      tags: '',
      notes: '',
      image: '📦'
    });
    setSelectedProduct(null);
  };

  // Quick Stock Adjustment
  const handleQuickStockUpdate = (productId, adjustment) => {
    setProducts(products.map(p => {
      if (p.id === productId) {
        const newStock = Math.max(0, parseInt(p.stock) + adjustment).toString();
        return { ...p, stock: newStock, status: getStatus(newStock) };
      }
      return p;
    }));
  };

  // Auto-populate products from backend
  const handleAutoPopulate = (category) => {
    const categoryProducts = PRE_CREATED_PRODUCTS[category];
    if (!categoryProducts) return;

    const newProducts = categoryProducts.map(product => ({
      id: Date.now().toString() + Math.random(),
      name: product.name,
      description: `Premium ${product.name} from ${product.brand}`,
      category: category,
      brand: product.brand,
      price: product.price,
      stock: '0',
      sku: `${category.substring(0, 3).toUpperCase()}-${Math.floor(Math.random() * 1000)}`,
      barcode: `${Math.floor(Math.random() * 9000000000000) + 1000000000000}`,
      image: product.image,
      status: 'Out of Stock',
      variants: 'Standard'
    }));

    setProducts([...products, ...newProducts]);
    setAutoPopulateVisible(false);
    Alert.alert('Success', `Added ${newProducts.length} products from ${category} category!`);
  };

  // Product List Screen
  const ProductListScreen = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6C2BD9" />
      
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>Inventory</Text>
            <Text style={styles.headerSubtitle}>{products.length} products • Quick Actions</Text>
          </View>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={() => setAutoPopulateVisible(true)}
          >
            <Zap color="#FFFFFF" size={24} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Search color="#9CA3AF" size={20} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products or SKU..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={styles.filterButton}
            onPress={() => setFilterVisible(true)}
          >
            <Filter color="#6C2BD9" size={20} />
            <Text style={styles.filterButtonText}>Filters</Text>
            {(selectedCategory !== 'All' || selectedStatus !== 'All') && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>•</Text>
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.viewToggle}>
            <TouchableOpacity 
              style={[styles.viewButton, viewMode === 'grid' && styles.viewButtonActive]}
              onPress={() => setViewMode('grid')}
            >
              <Grid3x3 color={viewMode === 'grid' ? '#FFFFFF' : '#6B7280'} size={20} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.viewButton, viewMode === 'list' && styles.viewButtonActive]}
              onPress={() => setViewMode('list')}
            >
              <List color={viewMode === 'list' ? '#FFFFFF' : '#6B7280'} size={20} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.productList} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.productListContent}
      >
        {viewMode === 'grid' ? (
          <View style={styles.gridContainer}>
            {filteredProducts.map(product => (
              <View key={product.id} style={styles.gridCard}>
                <TouchableOpacity 
                  activeOpacity={0.7}
                  onPress={() => {
                    setSelectedProduct(product);
                    setCurrentScreen('detail');
                  }}
                >
                  <View style={styles.cardImageContainer}>
                    <Text style={styles.productEmoji}>{product.image}</Text>
                    <View style={[styles.statusBadge, 
                      product.status === 'In Stock' && styles.statusInStock,
                      product.status === 'Low Stock' && styles.statusLowStock,
                      product.status === 'Out of Stock' && styles.statusOutStock
                    ]}>
                      <View style={[styles.statusDot,
                        product.status === 'In Stock' && styles.dotInStock,
                        product.status === 'Low Stock' && styles.dotLowStock,
                        product.status === 'Out of Stock' && styles.dotOutStock
                      ]} />
                      <Text style={styles.statusText}>{product.status}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.cardContent}>
                    <Text style={styles.cardTitle} numberOfLines={2}>{product.name}</Text>
                    <Text style={styles.cardCategory}>{product.category}</Text>
                    <View style={styles.cardFooter}>
                      <Text style={styles.cardPrice}>${product.price}</Text>
                      <Text style={styles.cardStock}>{product.stock} units</Text>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Quick Stock Controls */}
                <View style={styles.quickControls}>
                  <TouchableOpacity 
                    style={styles.quickControlButton}
                    onPress={() => handleQuickStockUpdate(product.id, -1)}
                  >
                    <Minus color="#EF4444" size={16} strokeWidth={2.5} />
                  </TouchableOpacity>
                  <View style={styles.quickControlDivider} />
                  <TouchableOpacity 
                    style={styles.quickControlButton}
                    onPress={() => handleQuickStockUpdate(product.id, 1)}
                  >
                    <Plus color="#10B981" size={16} strokeWidth={2.5} />
                  </TouchableOpacity>
                  <View style={styles.quickControlDivider} />
                  <TouchableOpacity 
                    style={styles.quickControlButton}
                    onPress={() => {
                      setSelectedProduct(product);
                      setQuickAddVisible(true);
                    }}
                  >
                    <PackagePlus color="#6C2BD9" size={16} strokeWidth={2.5} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.listContainer}>
            {filteredProducts.map(product => (
              <View key={product.id} style={styles.listCard}>
                <TouchableOpacity 
                  activeOpacity={0.7}
                  style={styles.listCardMain}
                  onPress={() => {
                    setSelectedProduct(product);
                    setCurrentScreen('detail');
                  }}
                >
                  <View style={styles.listCardImage}>
                    <Text style={styles.listEmoji}>{product.image}</Text>
                  </View>
                  
                  <View style={styles.listCardContent}>
                    <Text style={styles.listCardTitle}>{product.name}</Text>
                    <Text style={styles.listCardSKU}>SKU: {product.sku}</Text>
                    <Text style={styles.listCardPrice}>${product.price}</Text>
                  </View>
                  
                  <View style={styles.listCardRight}>
                    <View style={[styles.statusBadge, styles.statusBadgeList,
                      product.status === 'In Stock' && styles.statusInStock,
                      product.status === 'Low Stock' && styles.statusLowStock,
                      product.status === 'Out of Stock' && styles.statusOutStock
                    ]}>
                      <View style={[styles.statusDot,
                        product.status === 'In Stock' && styles.dotInStock,
                        product.status === 'Low Stock' && styles.dotLowStock,
                        product.status === 'Out of Stock' && styles.dotOutStock
                      ]} />
                      <Text style={styles.statusText}>{product.status}</Text>
                    </View>
                    <Text style={styles.listCardStock}>{product.stock} units</Text>
                  </View>
                </TouchableOpacity>

                {/* Quick Stock Controls for List View */}
                <View style={styles.listQuickControls}>
                  <TouchableOpacity 
                    style={styles.listQuickButton}
                    onPress={() => handleQuickStockUpdate(product.id, -5)}
                  >
                    <PackageMinus color="#EF4444" size={18} />
                    <Text style={styles.listQuickText}>-5</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.listQuickButton}
                    onPress={() => handleQuickStockUpdate(product.id, 5)}
                  >
                    <PackagePlus color="#10B981" size={18} />
                    <Text style={styles.listQuickText}>+5</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.listQuickButton, styles.listQuickButtonPrimary]}
                    onPress={() => {
                      setSelectedProduct(product);
                      setQuickAddVisible(true);
                    }}
                  >
                    <Edit2 color="#FFFFFF" size={16} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity 
        style={styles.fab}
        activeOpacity={0.8}
        onPress={() => {
          resetForm();
          setCurrentScreen('form');
        }}
      >
        <Plus color="#FFFFFF" size={28} strokeWidth={2.5} />
      </TouchableOpacity>

      {/* Quick Stock Adjustment Modal */}
      <Modal visible={quickAddVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.quickAddModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Quick Stock Update</Text>
              <TouchableOpacity 
                onPress={() => {
                  setQuickAddVisible(false);
                  setStockAdjustment('');
                }}
                style={styles.closeButton}
              >
                <X color="#6B7280" size={24} />
              </TouchableOpacity>
            </View>

            {selectedProduct && (
              <View style={styles.quickAddContent}>
                <Text style={styles.quickAddProductName}>{selectedProduct.name}</Text>
                <Text style={styles.quickAddCurrentStock}>
                  Current Stock: <Text style={styles.quickAddStockValue}>{selectedProduct.stock} units</Text>
                </Text>

                <View style={styles.quickAddInputSection}>
                  <Text style={styles.quickAddLabel}>Add/Remove Stock</Text>
                  <View style={styles.quickAddInputRow}>
                    <TouchableOpacity 
                      style={styles.quickAddPreset}
                      onPress={() => setStockAdjustment('-10')}
                    >
                      <Text style={styles.quickAddPresetText}>-10</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.quickAddPreset}
                      onPress={() => setStockAdjustment('-5')}
                    >
                      <Text style={styles.quickAddPresetText}>-5</Text>
                    </TouchableOpacity>
                    <TextInput
                      style={styles.quickAddInput}
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      value={stockAdjustment}
                      onChangeText={setStockAdjustment}
                    />
                    <TouchableOpacity 
                      style={styles.quickAddPreset}
                      onPress={() => setStockAdjustment('+5')}
                    >
                      <Text style={styles.quickAddPresetText}>+5</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.quickAddPreset}
                      onPress={() => setStockAdjustment('+10')}
                    >
                      <Text style={styles.quickAddPresetText}>+10</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity 
                  style={styles.quickAddConfirm}
                  onPress={() => {
                    if (stockAdjustment) {
                      handleQuickStockUpdate(selectedProduct.id, parseInt(stockAdjustment));
                      setQuickAddVisible(false);
                      setStockAdjustment('');
                    }
                  }}
                >
                  <Check color="#FFFFFF" size={20} />
                  <Text style={styles.quickAddConfirmText}>Update Stock</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Auto-populate Modal */}
      <Modal visible={autoPopulateVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.autoPopulateModal}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Layers color="#6C2BD9" size={24} />
                <Text style={styles.modalTitle}>Quick Add Products</Text>
              </View>
              <TouchableOpacity 
                onPress={() => setAutoPopulateVisible(false)}
                style={styles.closeButton}
              >
                <X color="#6B7280" size={24} />
              </TouchableOpacity>
            </View>

            <Text style={styles.autoPopulateSubtitle}>
              Select a category to instantly add pre-configured products to your inventory
            </Text>

            <ScrollView style={styles.categoryList} showsVerticalScrollIndicator={false}>
              {Object.keys(PRE_CREATED_PRODUCTS).map(category => (
                <TouchableOpacity
                  key={category}
                  style={styles.categoryCard}
                  activeOpacity={0.7}
                  onPress={() => handleAutoPopulate(category)}
                >
                  <View style={styles.categoryCardLeft}>
                    <View style={styles.categoryIcon}>
                      <Package color="#6C2BD9" size={24} />
                    </View>
                    <View>
                      <Text style={styles.categoryCardTitle}>{category}</Text>
                      <Text style={styles.categoryCardCount}>
                        {PRE_CREATED_PRODUCTS[category].length} products available
                      </Text>
                    </View>
                  </View>
                  <Download color="#6C2BD9" size={20} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Filter Modal */}
      <Modal visible={filterVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.filterModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Products</Text>
              <TouchableOpacity 
                onPress={() => setFilterVisible(false)}
                style={styles.closeButton}
              >
                <X color="#6B7280" size={24} />
              </TouchableOpacity>
            </View>

            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Category</Text>
              <View style={styles.chipContainer}>
                {categories.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, selectedCategory === cat && styles.chipActive]}
                    onPress={() => setSelectedCategory(cat)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Status</Text>
              <View style={styles.chipContainer}>
                {statuses.map(status => (
                  <TouchableOpacity
                    key={status}
                    style={[styles.chip, selectedStatus === status && styles.chipActive]}
                    onPress={() => setSelectedStatus(status)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedStatus === status && styles.chipTextActive]}>
                      {status}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.resetButton}
                onPress={() => {
                  setSelectedCategory('All');
                  setSelectedStatus('All');
                }}
              >
                <Text style={styles.resetButtonText}>Reset</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.applyButton}
                onPress={() => setFilterVisible(false)}
              >
                <Check color="#FFFFFF" size={20} />
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );

  // Add/Edit Product Form Screen
  const ProductFormScreen = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6C2BD9" />
      
      <View style={styles.formHeader}>
        <TouchableOpacity 
          onPress={() => {
            resetForm();
            setCurrentScreen('list');
          }}
          style={styles.backButton}
        >
          <ChevronLeft color="#FFFFFF" size={28} />
        </TouchableOpacity>
        <Text style={styles.formHeaderTitle}>
          {selectedProduct ? 'Edit Product' : 'Add New Product'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView 
        style={styles.formScroll} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.formScrollContent}
      >
        {/* Image Upload Section */}
        <TouchableOpacity style={styles.imageUploadSection} activeOpacity={0.7}>
          <View style={styles.imageUploadIcon}>
            <Camera color="#6C2BD9" size={32} />
          </View>
          <Text style={styles.imageUploadTitle}>Upload Product Image</Text>
          <Text style={styles.imageUploadSubtitle}>JPG, PNG or WEBP (Max 5MB)</Text>
          <Text style={styles.imageUploadHint}>Tap to select image from gallery</Text>
        </TouchableOpacity>

        {/* Basic Information */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <Package color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Basic Information</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Product Name *</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Enter product name"
              placeholderTextColor="#9CA3AF"
              value={formData.name}
              onChangeText={(text) => setFormData({...formData, name: text})}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Description *</Text>
            <TextInput
              style={[styles.formInput, styles.textArea]}
              placeholder="Enter detailed product description"
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={formData.description}
              onChangeText={(text) => setFormData({...formData, description: text})}
            />
          </View>

          <View style={styles.formRow}>
            <View style={styles.formHalf}>
              <Text style={styles.inputLabel}>Category *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g., Electronics"
                placeholderTextColor="#9CA3AF"
                value={formData.category}
                onChangeText={(text) => setFormData({...formData, category: text})}
              />
            </View>

            <View style={styles.formHalf}>
              <Text style={styles.inputLabel}>Brand *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter brand name"
                placeholderTextColor="#9CA3AF"
                value={formData.brand}
                onChangeText={(text) => setFormData({...formData, brand: text})}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Tags</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., wireless, premium, bestseller"
              placeholderTextColor="#9CA3AF"
              value={formData.tags}
              onChangeText={(text) => setFormData({...formData, tags: text})}
            />
            <Text style={styles.inputHint}>Separate tags with commas</Text>
          </View>
        </View>

        {/* Pricing Information */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <TrendingUp color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Pricing Information</Text>
          </View>

          <View style={styles.formRow}>
            <View style={styles.formHalf}>
              <Text style={styles.inputLabel}>Selling Price *</Text>
              <View style={styles.inputWithIcon}>
                <Text style={styles.inputIcon}>$</Text>
                <TextInput
                  style={[styles.formInput, styles.inputWithPadding]}
                  placeholder="0.00"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="decimal-pad"
                  value={formData.price}
                  onChangeText={(text) => setFormData({...formData, price: text})}
                />
              </View>
            </View>

            <View style={styles.formHalf}>
              <Text style={styles.inputLabel}>Cost Price</Text>
              <View style={styles.inputWithIcon}>
                <Text style={styles.inputIcon}>$</Text>
                <TextInput
                  style={[styles.formInput, styles.inputWithPadding]}
                  placeholder="0.00"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="decimal-pad"
                  value={formData.costPrice}
                  onChangeText={(text) => setFormData({...formData, costPrice: text})}
                />
              </View>
            </View>
          </View>

          {formData.price && formData.costPrice && (
            <View style={styles.profitMarginCard}>
              <Text style={styles.profitMarginLabel}>Profit Margin</Text>
              <Text style={styles.profitMarginValue}>
                ${(parseFloat(formData.price || 0) - parseFloat(formData.costPrice || 0)).toFixed(2)} 
                ({(((parseFloat(formData.price || 0) - parseFloat(formData.costPrice || 0)) / parseFloat(formData.price || 1)) * 100).toFixed(1)}%)
              </Text>
            </View>
          )}
        </View>

        {/* Inventory Management */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <Package color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Inventory Management</Text>
          </View>

          <View style={styles.formRow}>
            <View style={styles.formHalf}>
              <Text style={styles.inputLabel}>Current Stock *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="0"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                value={formData.stock}
                onChangeText={(text) => setFormData({...formData, stock: text})}
              />
            </View>

            <View style={styles.formHalf}>
              <Text style={styles.inputLabel}>Min Stock Alert</Text>
              <TextInput
                style={styles.formInput}
                placeholder="0"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                value={formData.minStock}
                onChangeText={(text) => setFormData({...formData, minStock: text})}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Max Stock Capacity</Text>
            <TextInput
              style={styles.formInput}
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              value={formData.maxStock}
              onChangeText={(text) => setFormData({...formData, maxStock: text})}
            />
          </View>
        </View>

        {/* Product Identification */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <Filter color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Product Identification</Text>
          </View>

          <View style={styles.formRow}>
            <View style={styles.formHalf}>
              <Text style={styles.inputLabel}>SKU *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g., WH-001"
                placeholderTextColor="#9CA3AF"
                value={formData.sku}
                onChangeText={(text) => setFormData({...formData, sku: text})}
              />
            </View>

            <View style={styles.formHalf}>
              <Text style={styles.inputLabel}>Barcode/EAN</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter barcode"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                value={formData.barcode}
                onChangeText={(text) => setFormData({...formData, barcode: text})}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Variants</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., Small, Medium, Large OR Black, White, Blue"
              placeholderTextColor="#9CA3AF"
              value={formData.variants}
              onChangeText={(text) => setFormData({...formData, variants: text})}
            />
            <Text style={styles.inputHint}>Separate variants with commas</Text>
          </View>
        </View>

        {/* Physical Properties */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <Layers color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Physical Properties</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Weight</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., 500g or 1.5kg"
              placeholderTextColor="#9CA3AF"
              value={formData.weight}
              onChangeText={(text) => setFormData({...formData, weight: text})}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Dimensions (L × W × H)</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., 20cm × 15cm × 10cm"
              placeholderTextColor="#9CA3AF"
              value={formData.dimensions}
              onChangeText={(text) => setFormData({...formData, dimensions: text})}
            />
          </View>
        </View>

        {/* Supplier & Manufacturer */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <ShoppingCart color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Supplier & Manufacturer</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Manufacturer</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Enter manufacturer name"
              placeholderTextColor="#9CA3AF"
              value={formData.manufacturer}
              onChangeText={(text) => setFormData({...formData, manufacturer: text})}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Supplier</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Enter supplier name"
              placeholderTextColor="#9CA3AF"
              value={formData.supplier}
              onChangeText={(text) => setFormData({...formData, supplier: text})}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Warranty Period</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., 1 year, 6 months, No warranty"
              placeholderTextColor="#9CA3AF"
              value={formData.warranty}
              onChangeText={(text) => setFormData({...formData, warranty: text})}
            />
          </View>
        </View>

        {/* Additional Notes */}
        <View style={styles.formCard}>
          <View style={styles.formSectionHeader}>
            <Edit2 color="#6C2BD9" size={20} />
            <Text style={styles.formSectionTitle}>Additional Notes</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Internal Notes</Text>
            <TextInput
              style={[styles.formInput, styles.textArea]}
              placeholder="Add any internal notes or special instructions..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={formData.notes}
              onChangeText={(text) => setFormData({...formData, notes: text})}
            />
          </View>
        </View>

        {/* Form Actions */}
        <View style={styles.formActions}>
          <TouchableOpacity 
            style={styles.cancelButton}
            activeOpacity={0.7}
            onPress={() => {
              resetForm();
              setCurrentScreen('list');
            }}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.saveButton}
            activeOpacity={0.8}
            onPress={handleSaveProduct}
          >
            <Check color="#FFFFFF" size={20} />
            <Text style={styles.saveButtonText}>
              {selectedProduct ? 'Update Product' : 'Save Product'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );

  const ProductDetailScreen = () => {
    if (!selectedProduct) return null;

    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#6C2BD9" />
        
        <View style={styles.detailHeader}>
          <TouchableOpacity 
            onPress={() => setCurrentScreen('list')}
            style={styles.backButton}
          >
            <ChevronLeft color="#FFFFFF" size={28} />
          </TouchableOpacity>
          <Text style={styles.detailHeaderTitle}>Product Details</Text>
          <View style={styles.detailHeaderActions}>
            <TouchableOpacity 
              style={styles.headerActionButton}
              onPress={() => handleEditProduct(selectedProduct)}
            >
              <Edit2 color="#FFFFFF" size={20} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.headerActionButton}
              onPress={() => handleDeleteProduct(selectedProduct.id)}
            >
              <Trash2 color="#FFFFFF" size={20} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView 
          style={styles.detailScroll} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.detailScrollContent}
        >
          <View style={styles.detailImageCard}>
            <Text style={styles.detailEmoji}>{selectedProduct.image}</Text>
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailTitleRow}>
              <View style={styles.detailTitleContainer}>
                <Text style={styles.detailProductName}>{selectedProduct.name}</Text>
                <Text style={styles.detailProductCategory}>{selectedProduct.category}</Text>
              </View>
              <View style={[styles.statusBadge, styles.detailStatusBadge,
                selectedProduct.status === 'In Stock' && styles.statusInStock,
                selectedProduct.status === 'Low Stock' && styles.statusLowStock,
                selectedProduct.status === 'Out of Stock' && styles.statusOutStock
              ]}>
                <View style={[styles.statusDot,
                  selectedProduct.status === 'In Stock' && styles.dotInStock,
                  selectedProduct.status === 'Low Stock' && styles.dotLowStock,
                  selectedProduct.status === 'Out of Stock' && styles.dotOutStock
                ]} />
                <Text style={styles.statusText}>{selectedProduct.status}</Text>
              </View>
            </View>

            <View style={styles.statsContainer}>
              <View style={styles.statBox}>
                <View style={styles.statIcon}>
                  <TrendingUp color="#6C2BD9" size={24} />
                </View>
                <Text style={styles.statLabel}>Price</Text>
                <Text style={styles.statValue}>${selectedProduct.price}</Text>
              </View>
              
              <View style={styles.statBox}>
                <View style={styles.statIcon}>
                  <Package color="#6C2BD9" size={24} />
                </View>
                <Text style={styles.statLabel}>In Stock</Text>
                <Text style={styles.statValue}>{selectedProduct.stock}</Text>
              </View>
            </View>

            {/* Quick Stock Management */}
            <View style={styles.detailQuickStock}>
              <Text style={styles.detailQuickStockTitle}>Quick Stock Management</Text>
              <View style={styles.detailQuickButtons}>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.id, -10)}
                >
                  <PackageMinus color="#EF4444" size={20} />
                  <Text style={styles.detailStockButtonText}>-10</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.id, -5)}
                >
                  <PackageMinus color="#EF4444" size={20} />
                  <Text style={styles.detailStockButtonText}>-5</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.id, 5)}
                >
                  <PackagePlus color="#10B981" size={20} />
                  <Text style={styles.detailStockButtonText}>+5</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.detailStockButton}
                  onPress={() => handleQuickStockUpdate(selectedProduct.id, 10)}
                >
                  <PackagePlus color="#10B981" size={20} />
                  <Text style={styles.detailStockButtonText}>+10</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.detailCard}>
            <Text style={styles.sectionTitle}>Product Information</Text>
            
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Brand</Text>
              <Text style={styles.infoValue}>{selectedProduct.brand}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>SKU</Text>
              <Text style={styles.infoValue}>{selectedProduct.sku}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Price</Text>
              <Text style={styles.infoValue}>${selectedProduct.price}</Text>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  };

  return (
    <View style={styles.app}>
      {currentScreen === 'list' && <ProductListScreen />}
      {currentScreen === 'form' && <ProductFormScreen />}
      {currentScreen === 'detail' && <ProductDetailScreen />}
    </View>
  );
};

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  
  header: {
    backgroundColor: '#6C2BD9',
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  headerButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  searchSection: {
    paddingHorizontal: 24,
    marginTop: 24,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  filterButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  filterBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    marginLeft: 8,
  },
  filterBadgeText: {
    color: '#EF4444',
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  viewButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  viewButtonActive: {
    backgroundColor: '#6C2BD9',
  },
  
  productList: {
    flex: 1,
    marginTop: 20,
  },
  productListContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  cardImageContainer: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 24,
    alignItems: 'center',
    position: 'relative',
  },
  productEmoji: {
    fontSize: 48,
  },
  statusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBadgeList: {
    position: 'relative',
    top: 0,
    right: 0,
  },
  statusInStock: {
    backgroundColor: '#D1FAE5',
  },
  statusLowStock: {
    backgroundColor: '#FEF3C7',
  },
  statusOutStock: {
    backgroundColor: '#FEE2E2',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  dotInStock: {
    backgroundColor: '#10B981',
  },
  dotLowStock: {
    backgroundColor: '#F59E0B',
  },
  dotOutStock: {
    backgroundColor: '#EF4444',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#111827',
  },
  cardContent: {
    padding: 16,
    paddingBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
    lineHeight: 20,
    height: 40,
  },
  cardCategory: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  cardPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#6C2BD9',
  },
  cardStock: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  
  quickControls: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  quickControlButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickControlDivider: {
    width: 1,
    backgroundColor: '#F3F4F6',
  },
  
  listContainer: {
    gap: 12,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  listCardMain: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  listCardImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  listEmoji: {
    fontSize: 28,
  },
  listCardContent: {
    flex: 1,
  },
  listCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  listCardSKU: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  listCardPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6C2BD9',
  },
  listCardRight: {
    alignItems: 'flex-end',
  },
  listCardStock: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 6,
  },
  
  listQuickControls: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    padding: 12,
    gap: 8,
  },
  listQuickButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  listQuickButtonPrimary: {
    backgroundColor: '#6C2BD9',
    flex: 0.6,
  },
  listQuickText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#6C2BD9',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#6C2BD9',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
  },
  quickAddModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
  },
  autoPopulateModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  quickAddContent: {
    gap: 20,
  },
  quickAddProductName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  quickAddCurrentStock: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
  },
  quickAddStockValue: {
    fontWeight: '700',
    color: '#6C2BD9',
  },
  quickAddInputSection: {
    gap: 12,
  },
  quickAddLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  quickAddInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  quickAddPreset: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  quickAddPresetText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  quickAddInput: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#111827',
    borderWidth: 1.5,
    borderColor: '#6C2BD9',
    textAlign: 'center',
    fontWeight: '600',
  },
  quickAddConfirm: {
    flexDirection: 'row',
    backgroundColor: '#6C2BD9',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#6C2BD9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  quickAddConfirmText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  
  autoPopulateSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  categoryList: {
    maxHeight: 400,
  },
  categoryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  categoryCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  categoryCardCount: {
    fontSize: 13,
    color: '#6B7280',
  },
  
  filterSection: {
    marginBottom: 24,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  chipActive: {
    backgroundColor: '#EDE9FE',
    borderColor: '#6C2BD9',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  chipTextActive: {
    color: '#6C2BD9',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
  },
  applyButton: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#6C2BD9',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#6C2BD9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#6C2BD9',
    paddingTop: 50,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  formHeaderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  
  formScroll: {
    flex: 1,
  },
  formScrollContent: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  imageUploadSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  imageUploadIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  imageUploadTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  imageUploadSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  imageUploadHint: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  formSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#F3F4F6',
  },
  formSectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  formGroup: {
    marginBottom: 20,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  formHalf: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 10,
  },
  formInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#111827',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  textArea: {
    height: 100,
    paddingTop: 14,
  },
  inputHint: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 6,
    fontStyle: 'italic',
  },
  profitMarginCard: {
    backgroundColor: '#EDE9FE',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profitMarginLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6C2BD9',
  },
  profitMarginValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6C2BD9',
  },
  inputWithIcon: {
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: 16,
    top: 14,
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
    zIndex: 1,
  },
  inputWithPadding: {
    paddingLeft: 32,
  },
  formActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#6C2BD9',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#6C2BD9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#6C2BD9',
    paddingTop: 50,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  detailHeaderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  detailHeaderActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerActionButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailScroll: {
    flex: 1,
  },
  detailScrollContent: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  detailImageCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 24,
    padding: 60,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  detailEmoji: {
    fontSize: 100,
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  detailTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  detailTitleContainer: {
    flex: 1,
    marginRight: 12,
  },
  detailProductName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
    lineHeight: 32,
  },
  detailProductCategory: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6C2BD9',
  },
  detailStatusBadge: {
    position: 'relative',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  
  detailQuickStock: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 20,
  },
  detailQuickStockTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  detailQuickButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  detailStockButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  detailStockButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
});

export default ProductManagementApp;




// Self Cart Screens
import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, StatusBar, Platform } from 'react-native';
import { Plus, Minus, ShoppingCart, Check, X, AlertCircle, ArrowLeft, Search, Package, Clock, Grid, List, ChevronRight, TrendingUp } from 'lucide-react-native';

const STATUSBAR_HEIGHT = Platform.OS === 'ios' ? 44 : StatusBar.currentHeight || 0;

const SelfCartSystem = () => {
  const [currentScreen, setCurrentScreen] = useState('create');
  const [cartItems, setCartItems] = useState([]);
  const [shoppingItems, setShoppingItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [showCartModal, setShowCartModal] = useState(false);
  const scrollViewRef = useRef(null);

  const catalogItems = [
    { id: 1, name: 'Wireless Headphones', category: 'Electronics', price: 149.99, sku: 'WH-001' },
    { id: 2, name: 'Smart Watch Pro', category: 'Electronics', price: 299.99, sku: 'SW-002' },
    { id: 3, name: 'Laptop Stand', category: 'Accessories', price: 45.99, sku: 'LS-003' },
    { id: 4, name: 'USB-C Cable', category: 'Accessories', price: 19.99, sku: 'UC-004' },
    { id: 5, name: 'Bluetooth Speaker', category: 'Electronics', price: 89.99, sku: 'BS-005' },
    { id: 6, name: 'Phone Case', category: 'Accessories', price: 29.99, sku: 'PC-006' },
  ];

  const addToCart = (item) => {
    const existingItem = cartItems.find(i => i.id === item.id);
    if (existingItem) {
      setCartItems(cartItems.map(i => 
        i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
      ));
    } else {
      setCartItems([...cartItems, { ...item, quantity: 1 }]);
    }
  };

  const updateCartQuantity = (id, delta) => {
    setCartItems(cartItems.map(item => {
      if (item.id === id) {
        const newQuantity = Math.max(0, item.quantity + delta);
        return newQuantity === 0 ? null : { ...item, quantity: newQuantity };
      }
      return item;
    }).filter(Boolean));
  };

  const removeFromCart = (id) => {
    setCartItems(cartItems.filter(item => item.id !== id));
  };

  const startShopping = () => {
    setShoppingItems(cartItems.map(item => ({
      ...item,
      status: 'unmarked',
      takenQuantity: 0
    })));
    setShowCartModal(false);
    setCurrentScreen('shopping');
  };

  const updateItemStatus = (id, status) => {
    setShoppingItems(shoppingItems.map(item =>
      item.id === id ? { ...item, status } : item
    ));
  };

  const updateTakenQuantity = (id, delta) => {
    setShoppingItems(shoppingItems.map(item => {
      if (item.id === id) {
        const newTaken = Math.max(0, Math.min(item.quantity, item.takenQuantity + delta));
        return { ...item, takenQuantity: newTaken };
      }
      return item;
    }));
  };

  const proceedToCheckout = () => {
    setCurrentScreen('checkout');
  };

  const getTakenItems = () => shoppingItems.filter(item => item.status === 'available' && item.takenQuantity > 0);
  const getNotAvailableItems = () => shoppingItems.filter(item => item.status === 'notAvailable');
  const getForgottenItems = () => shoppingItems.filter(item => item.status === 'unmarked' || (item.status === 'available' && item.takenQuantity === 0));

  const getTotalCartItems = () => cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const saveHistory = () => {
    alert('Order history saved successfully!');
  };

  const reorder = () => {
    setCurrentScreen('create');
    setCartItems([]);
    setShoppingItems([]);
  };

  const retryLater = () => {
    alert('Items marked for retry later!');
  };

  // Cart Modal Component
  const CartModal = () => (
    <View style={styles.modalFullScreen}>
      <StatusBar barStyle="light-content" backgroundColor="rgba(0,0,0,0.5)" translucent={true} />
      <TouchableOpacity 
        style={styles.modalBackdrop} 
        activeOpacity={1}
        onPress={() => setShowCartModal(false)}
      />
      <View style={[styles.modalContentNew, { paddingTop: STATUSBAR_HEIGHT + 8 }]}>
        {/* Modal Header */}
        <View style={styles.modalHeader}>
          <View style={styles.modalHeaderLeft}>
            <View style={styles.modalHeaderIconContainer}>
              <ShoppingCart color="#7C3AED" size={28} />
            </View>
            <View style={styles.modalHeaderText}>
              <Text style={styles.modalTitle}>Shopping Cart</Text>
              <Text style={styles.modalSubtitle}>
                {cartItems.length > 0 
                  ? `${cartItems.length} product${cartItems.length > 1 ? 's' : ''} • ${getTotalCartItems()} item${getTotalCartItems() > 1 ? 's' : ''}`
                  : 'Ready to start shopping'
                }
              </Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.modalCloseBtn}
            onPress={() => setShowCartModal(false)}
          >
            <X color="#6B7280" size={24} />
          </TouchableOpacity>
        </View>

        {cartItems.length > 0 ? (
          <>
            {/* Cart Summary Cards */}
            <View style={styles.cartModalSummary}>
              <View style={styles.cartModalSummaryItem}>
                <View style={styles.summaryIconContainer}>
                  <Package color="#7C3AED" size={24} />
                </View>
                <Text style={styles.cartModalSummaryValue}>{getTotalCartItems()}</Text>
                <Text style={styles.cartModalSummaryLabel}>Total Items</Text>
              </View>
              <View style={styles.cartModalSummaryItem}>
                <View style={[styles.summaryIconContainer, { backgroundColor: '#D1FAE5' }]}>
                  <Grid color="#10B981" size={24} />
                </View>
                <Text style={styles.cartModalSummaryValue}>{cartItems.length}</Text>
                <Text style={styles.cartModalSummaryLabel}>Products</Text>
              </View>
            </View>

            {/* Cart Items List */}
            <ScrollView 
              style={styles.cartModalList}
              showsVerticalScrollIndicator={true}
              contentContainerStyle={styles.cartModalListContent}
              nestedScrollEnabled={true}
              bounces={true}
              scrollEnabled={true}
            >
              {cartItems.map(item => (
                <View key={item.id} style={styles.cartModalItem}>
                  <View style={styles.cartModalItemTop}>
                    <View style={styles.cartModalItemIcon}>
                      <Package color="#7C3AED" size={24} />
                    </View>
                    <View style={styles.cartModalItemDetails}>
                      <Text style={styles.cartModalItemName}>{item.name}</Text>
                      <Text style={styles.cartModalItemMeta}>{item.category}</Text>
                      <View style={styles.cartModalItemPriceRow}>
                        <Text style={styles.cartModalItemPrice}>${item.price}</Text>
                        <Text style={styles.cartModalItemPriceLabel}>per unit</Text>
                      </View>
                    </View>
                    <TouchableOpacity 
                      style={styles.cartModalRemoveBtn}
                      onPress={() => removeFromCart(item.id)}
                    >
                      <X color="#EF4444" size={20} />
                    </TouchableOpacity>
                  </View>
                  
                  <View style={styles.cartModalItemBottom}>
                    <View style={styles.cartModalQuantitySection}>
                      <Text style={styles.quantityLabelSmall}>Quantity</Text>
                      <View style={styles.cartModalQuantity}>
                        <TouchableOpacity 
                          style={styles.cartModalQtyBtn}
                          onPress={() => updateCartQuantity(item.id, -1)}
                        >
                          <Minus color="#7C3AED" size={16} />
                        </TouchableOpacity>
                        <Text style={styles.cartModalQtyValue}>{item.quantity}</Text>
                        <TouchableOpacity 
                          style={styles.cartModalQtyBtn}
                          onPress={() => updateCartQuantity(item.id, 1)}
                        >
                          <Plus color="#7C3AED" size={16} />
                        </TouchableOpacity>
                      </View>
                    </View>
                    
                    <View style={styles.cartModalItemTotalSection}>
                      <Text style={styles.itemTotalLabel}>Subtotal</Text>
                      <Text style={styles.itemTotalValue}>${(item.price * item.quantity).toFixed(2)}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>

            {/* Start Shopping Button */}
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.modalStartShoppingBtn}
                onPress={startShopping}
              >
                <View style={styles.startShoppingBtnContent}>
                  <Text style={styles.modalStartShoppingBtnText}>Start Shopping</Text>
                  <Text style={styles.modalStartShoppingBtnSubtext}>{cartItems.length} products ready</Text>
                </View>
                <ChevronRight color="#FFF" size={24} />
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.emptyCartContainer}>
            <View style={styles.emptyCartIconContainer}>
              <View style={styles.emptyCartIconCircle}>
                <ShoppingCart color="#7C3AED" size={48} />
              </View>
              <View style={styles.emptyCartDots}>
                <View style={[styles.emptyCartDot, { backgroundColor: '#7C3AED' }]} />
                <View style={[styles.emptyCartDot, { backgroundColor: '#A78BFA' }]} />
                <View style={[styles.emptyCartDot, { backgroundColor: '#C4B5FD' }]} />
              </View>
            </View>
            <Text style={styles.emptyCartTitle}>Your cart is empty</Text>
            <Text style={styles.emptyCartSubtitle}>
              Start adding products from our catalog to see them here. Build your perfect shopping list!
            </Text>
            <View style={styles.emptyCartSteps}>
              <View style={styles.emptyCartStep}>
                <View style={styles.emptyCartStepNumber}>
                  <Text style={styles.emptyCartStepNumberText}>1</Text>
                </View>
                <Text style={styles.emptyCartStepText}>Browse products</Text>
              </View>
              <View style={styles.emptyCartStep}>
                <View style={styles.emptyCartStepNumber}>
                  <Text style={styles.emptyCartStepNumberText}>2</Text>
                </View>
                <Text style={styles.emptyCartStepText}>Add to cart</Text>
              </View>
              <View style={styles.emptyCartStep}>
                <View style={styles.emptyCartStepNumber}>
                  <Text style={styles.emptyCartStepNumberText}>3</Text>
                </View>
                <Text style={styles.emptyCartStepText}>Start shopping</Text>
              </View>
            </View>
            <TouchableOpacity 
              style={styles.emptyCartBtn}
              onPress={() => setShowCartModal(false)}
            >
              <Package color="#FFF" size={20} />
              <Text style={styles.emptyCartBtnText}>Browse Catalog</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );

  // Create Cart Screen
  const CreateCartScreen = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* App Bar */}
      <View style={styles.appBar}>
        <View style={styles.appBarContent}>
          <View style={styles.appBarLeft}>
            <Text style={styles.appBarTitle}>Self Cart</Text>
            <Text style={styles.appBarSubtitle}>Browse and add to cart</Text>
          </View>
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={() => setSearchQuery('')}
          >
            <Package color="#FFF" size={24} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search and Filter Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Search color="#9CA3AF" size={20} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products or SKU..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        
        <View style={styles.viewToggle}>
          <TouchableOpacity 
            style={[styles.viewButton, viewMode === 'grid' && styles.viewButtonActive]}
            onPress={() => setViewMode('grid')}
          >
            <Grid color={viewMode === 'grid' ? '#7C3AED' : '#6B7280'} size={20} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.viewButton, viewMode === 'list' && styles.viewButtonActive]}
            onPress={() => setViewMode('list')}
          >
            <List color={viewMode === 'list' ? '#7C3AED' : '#6B7280'} size={20} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        ref={scrollViewRef}
        style={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContentContainer}
      >
        {/* Catalog Section */}
        <View style={styles.section}>
          <Text style={styles.catalogTitle}>Available Products</Text>
          
          {/* Grid View */}
          {viewMode === 'grid' && (
            <View style={styles.catalogGrid}>
              {catalogItems.filter(item => 
                item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.sku.toLowerCase().includes(searchQuery.toLowerCase())
              ).map(item => (
                <View key={item.id} style={styles.productCardGrid}>
                  <View style={styles.productImagePlaceholder}>
                    <Package color="#7C3AED" size={32} />
                  </View>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                    <Text style={styles.productCategory}>{item.category}</Text>
                    <View style={styles.productFooter}>
                      <Text style={styles.productPrice}>${item.price}</Text>
                      <TouchableOpacity 
                        style={styles.addToCartBtn}
                        onPress={() => addToCart(item)}
                      >
                        <Plus color="#FFF" size={18} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <View style={styles.catalogList}>
              {catalogItems.filter(item => 
                item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.sku.toLowerCase().includes(searchQuery.toLowerCase())
              ).map(item => (
                <View key={item.id} style={styles.productCardList}>
                  <View style={styles.productImagePlaceholderList}>
                    <Package color="#7C3AED" size={28} />
                  </View>
                  <View style={styles.productInfoList}>
                    <Text style={styles.productNameList}>{item.name}</Text>
                    <Text style={styles.productCategoryList}>{item.category} • {item.sku}</Text>
                    <Text style={styles.productPriceList}>${item.price}</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.addToCartBtnList}
                    onPress={() => addToCart(item)}
                  >
                    <Plus color="#FFF" size={20} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Cart Button */}
      {!showCartModal && (
        <TouchableOpacity 
          style={styles.floatingCartBtn}
          onPress={() => setShowCartModal(true)}
          activeOpacity={0.9}
        >
          <View style={styles.floatingCartIcon}>
            <ShoppingCart color="#FFF" size={26} />
            {cartItems.length > 0 && (
              <View style={styles.floatingCartBadge}>
                <Text style={styles.floatingCartBadgeText}>{getTotalCartItems()}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      )}
    </View>
  );

  // Shopping Mode Screen
  const ShoppingModeScreen = () => {
    const totalItems = shoppingItems.reduce((sum, item) => sum + item.takenQuantity, 0);
    const checkedItems = shoppingItems.filter(item => item.status !== 'unmarked').length;
    const progress = shoppingItems.length > 0 ? (checkedItems / shoppingItems.length) * 100 : 0;

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        
        {/* App Bar */}
        <View style={styles.appBar}>
          <View style={styles.appBarContent}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => setCurrentScreen('create')}
            >
              <ArrowLeft color="#FFF" size={24} />
            </TouchableOpacity>
            <View style={styles.appBarLeft}>
              <Text style={styles.appBarTitle}>Shopping Mode</Text>
              <Text style={styles.appBarSubtitle}>Mark items as you collect</Text>
            </View>
          </View>
          
          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{checkedItems}/{shoppingItems.length} checked • {totalItems} collected</Text>
          </View>
        </View>

        <ScrollView 
          style={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContentContainer}
        >
          {shoppingItems.map(item => (
            <View key={item.id} style={styles.shoppingItem}>
              <View style={styles.shoppingItemHeader}>
                <View style={styles.shoppingItemLeft}>
                  <View style={styles.shoppingItemIcon}>
                    <Package color="#7C3AED" size={28} />
                  </View>
                  <View style={styles.shoppingItemInfo}>
                    <Text style={styles.shoppingItemName}>{item.name}</Text>
                    <Text style={styles.shoppingItemMeta}>{item.category}</Text>
                    <Text style={styles.shoppingItemQty}>Need: {item.quantity} units</Text>
                  </View>
                </View>
                
                {/* Status Badge */}
                <View style={styles.statusBadgeContainer}>
                  {item.status === 'available' && (
                    <View style={styles.statusBadgeGreen}>
                      <Check color="#10B981" size={16} />
                    </View>
                  )}
                  {item.status === 'notAvailable' && (
                    <View style={styles.statusBadgeRed}>
                      <X color="#EF4444" size={16} />
                    </View>
                  )}
                  {item.status === 'unmarked' && (
                    <View style={styles.statusBadgeGray}>
                      <AlertCircle color="#9CA3AF" size={16} />
                    </View>
                  )}
                </View>
              </View>

              {/* Status Buttons */}
              <View style={styles.statusButtons}>
                <TouchableOpacity 
                  style={[
                    styles.statusBtn,
                    styles.statusBtnGreen,
                    item.status === 'available' && styles.statusBtnActiveGreen
                  ]}
                  onPress={() => updateItemStatus(item.id, 'available')}
                >
                  <Check color={item.status === 'available' ? '#FFF' : '#10B981'} size={18} />
                  <Text style={[
                    styles.statusBtnText,
                    item.status === 'available' && styles.statusBtnTextActive
                  ]}>Available</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[
                    styles.statusBtn,
                    styles.statusBtnRed,
                    item.status === 'notAvailable' && styles.statusBtnActiveRed
                  ]}
                  onPress={() => updateItemStatus(item.id, 'notAvailable')}
                >
                  <X color={item.status === 'notAvailable' ? '#FFF' : '#EF4444'} size={18} />
                  <Text style={[
                    styles.statusBtnText,
                    item.status === 'notAvailable' && styles.statusBtnTextActive
                  ]}>Not Avail.</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[
                    styles.statusBtn,
                    styles.statusBtnGray,
                    item.status === 'unmarked' && styles.statusBtnActiveGray
                  ]}
                  onPress={() => updateItemStatus(item.id, 'unmarked')}
                >
                  <AlertCircle color={item.status === 'unmarked' ? '#FFF' : '#9CA3AF'} size={18} />
                  <Text style={[
                    styles.statusBtnText,
                    item.status === 'unmarked' && styles.statusBtnTextActive
                  ]}>Skip</Text>
                </TouchableOpacity>
              </View>

              {/* Quantity Picker for Available Items */}
              {item.status === 'available' && (
                <View style={styles.quantityPicker}>
                  <Text style={styles.quantityLabel}>Collected:</Text>
                  <View style={styles.quantitySelector}>
                    <TouchableOpacity 
                      style={styles.quantityBtn}
                      onPress={() => updateTakenQuantity(item.id, -1)}
                    >
                      <Minus color="#7C3AED" size={16} />
                    </TouchableOpacity>
                    <Text style={styles.quantityValue}>{item.takenQuantity}</Text>
                    <TouchableOpacity 
                      style={styles.quantityBtn}
                      onPress={() => updateTakenQuantity(item.id, 1)}
                    >
                      <Plus color="#7C3AED" size={16} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          ))}

          <View style={{ height: 180 }} />
        </ScrollView>

        {/* Bottom Summary Panel */}
        <View style={styles.bottomPanel}>
          <View style={styles.summaryStats}>
            <View style={styles.statItem}>
              <Package color="#7C3AED" size={24} />
              <Text style={styles.statValue}>{totalItems}</Text>
              <Text style={styles.statLabel}>Collected</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <TrendingUp color="#10B981" size={24} />
              <Text style={styles.statValue}>{Math.round(progress)}%</Text>
              <Text style={styles.statLabel}>Progress</Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.checkoutBtn}
            onPress={proceedToCheckout}
          >
            <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
            <ChevronRight color="#FFF" size={24} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  };

  // Checkout Summary Screen
  const CheckoutSummaryScreen = () => {
    const takenItems = getTakenItems();
    const notAvailableItems = getNotAvailableItems();
    const forgottenItems = getForgottenItems();

    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
        
        {/* App Bar */}
        <View style={styles.appBar}>
          <View style={styles.appBarContent}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => setCurrentScreen('shopping')}
            >
              <ArrowLeft color="#FFF" size={24} />
            </TouchableOpacity>
            <View style={styles.appBarLeft}>
              <Text style={styles.appBarTitle}>Checkout Summary</Text>
              <Text style={styles.appBarSubtitle}>Review your shopping results</Text>
            </View>
          </View>
        </View>

        <ScrollView 
          style={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContentContainer}
        >
          {/* Summary Cards */}
          <View style={styles.summaryCardsContainer}>
            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#D1FAE5' }]}>
                <Check color="#10B981" size={24} />
              </View>
              <Text style={styles.summaryCardValue}>{takenItems.length}</Text>
              <Text style={styles.summaryCardLabel}>Items Taken</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#FEE2E2' }]}>
                <X color="#EF4444" size={24} />
              </View>
              <Text style={styles.summaryCardValue}>{notAvailableItems.length}</Text>
              <Text style={styles.summaryCardLabel}>Not Available</Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={[styles.summaryCardIcon, { backgroundColor: '#FEF3C7' }]}>
                <AlertCircle color="#F59E0B" size={24} />
              </View>
              <Text style={styles.summaryCardValue}>{forgottenItems.length}</Text>
              <Text style={styles.summaryCardLabel}>Forgotten</Text>
            </View>
          </View>

          {/* Taken Items Section */}
          {takenItems.length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.checkoutSectionHeader}>
                <View style={[styles.checkoutSectionIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Check color="#10B981" size={20} />
                </View>
                <Text style={styles.checkoutSectionTitle}>Taken Items</Text>
              </View>
              {takenItems.map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={[styles.checkoutItemDot, { backgroundColor: '#10B981' }]} />
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{item.name}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category}</Text>
                    </View>
                  </View>
                  <View style={[styles.checkoutItemBadge, { backgroundColor: '#D1FAE5' }]}>
                    <Text style={[styles.checkoutItemBadgeText, { color: '#10B981' }]}>{item.takenQuantity}/{item.quantity}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Not Available Section */}
          {notAvailableItems.length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.checkoutSectionHeader}>
                <View style={[styles.checkoutSectionIcon, { backgroundColor: '#FEE2E2' }]}>
                  <X color="#EF4444" size={20} />
                </View>
                <Text style={styles.checkoutSectionTitle}>Not Available</Text>
              </View>
              {notAvailableItems.map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={[styles.checkoutItemDot, { backgroundColor: '#EF4444' }]} />
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{item.name}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category}</Text>
                    </View>
                  </View>
                  <View style={[styles.checkoutItemBadge, { backgroundColor: '#FEE2E2' }]}>
                    <Text style={[styles.checkoutItemBadgeText, { color: '#EF4444' }]}>Out of stock</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Forgotten Section */}
          {forgottenItems.length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.checkoutSectionHeader}>
                <View style={[styles.checkoutSectionIcon, { backgroundColor: '#FEF3C7' }]}>
                  <AlertCircle color="#F59E0B" size={20} />
                </View>
                <Text style={styles.checkoutSectionTitle}>Forgotten Items</Text>
              </View>
              {forgottenItems.map(item => (
                <View key={item.id} style={styles.checkoutItem}>
                  <View style={styles.checkoutItemLeft}>
                    <View style={[styles.checkoutItemDot, { backgroundColor: '#F59E0B' }]} />
                    <View style={styles.checkoutItemDetails}>
                      <Text style={styles.checkoutItemName}>{item.name}</Text>
                      <Text style={styles.checkoutItemMeta}>{item.category}</Text>
                    </View>
                  </View>
                  <View style={[styles.checkoutItemBadge, { backgroundColor: '#FEF3C7' }]}>
                    <Text style={[styles.checkoutItemBadgeText, { color: '#F59E0B' }]}>Not collected</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={saveHistory}
          >
            <View style={styles.actionBtnIcon}>
              <Package color="#7C3AED" size={20} />
            </View>
            <Text style={styles.actionBtnText}>Save History</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={reorder}
          >
            <View style={styles.actionBtnIcon}>
              <ShoppingCart color="#7C3AED" size={20} />
            </View>
            <Text style={styles.actionBtnText}>Reorder</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={retryLater}
          >
            <View style={styles.actionBtnIcon}>
              <Clock color="#7C3AED" size={20} />
            </View>
            <Text style={styles.actionBtnText}>Retry Later</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  };

  return (
    <>
      {currentScreen === 'create' && <CreateCartScreen />}
      {currentScreen === 'shopping' && <ShoppingModeScreen />}
      {currentScreen === 'checkout' && <CheckoutSummaryScreen />}
      
      {/* Global Cart Modal */}
      {showCartModal && <CartModal />}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  
  // App Bar Styles
  appBar: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 30,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 1,
  },
  appBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  appBarLeft: {
    flex: 1,
  },
  appBarTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#FFF',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  appBarSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '500',
  },
  quickActionButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  progressContainer: {
    marginTop: 20,
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFF',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 8,
    fontWeight: '600',
  },

  // Search Section
  searchSection: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 4,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  viewButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewButtonActive: {
    backgroundColor: '#F3F4F6',
  },

  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    paddingBottom: 20,
    paddingTop: 20,
  },

  // Section Styles
  section: {
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 24,
  },
  catalogTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
    letterSpacing: -0.3,
  },

  // Product Card - Grid View
  catalogGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  productCardGrid: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  productImagePlaceholder: {
    height: 120,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    padding: 14,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    minHeight: 36,
  },
  productCategory: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 10,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#7C3AED',
  },
  addToCartBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },

  // Product Card - List View
  catalogList: {
    gap: 12,
  },
  productCardList: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  productImagePlaceholderList: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  productInfoList: {
    flex: 1,
  },
  productNameList: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  productCategoryList: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 6,
  },
  productPriceList: {
    fontSize: 16,
    fontWeight: '700',
    color: '#7C3AED',
  },
  addToCartBtnList: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },

  // Floating Cart Button
  floatingCartBtn: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  floatingCartIcon: {
    position: 'relative',
  },
  floatingCartBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderWidth: 2,
    borderColor: '#FFF',
  },
  floatingCartBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },

  // Cart Modal - New Full Screen Design
  modalFullScreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContentNew: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    height: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 20,
  },

  // Cart Modal (Old - Keep for reference)
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 8,
    paddingBottom: 32,
    height: '95%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  modalHeaderIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  modalCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartModalSummary: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginTop: 20,
    marginBottom: 20,
    gap: 12,
  },
  cartModalSummaryItem: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  summaryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cartModalSummaryValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  cartModalSummaryLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  cartModalList: {
    flex: 1,
    paddingHorizontal: 24,
  },
  cartModalListContent: {
    paddingBottom: 20,
    flexGrow: 1,
  },
  cartModalItem: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cartModalItemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cartModalItemIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  cartModalItemDetails: {
    flex: 1,
  },
  cartModalItemName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  cartModalItemMeta: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 8,
  },
  cartModalItemPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  cartModalItemPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#7C3AED',
  },
  cartModalItemPriceLabel: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  cartModalRemoveBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  cartModalItemBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  cartModalQuantitySection: {
    flex: 1,
  },
  quantityLabelSmall: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 8,
  },
  cartModalQuantity: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 4,
    alignSelf: 'flex-start',
  },
  cartModalQtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cartModalQtyValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    minWidth: 40,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  cartModalItemTotalSection: {
    alignItems: 'flex-end',
  },
  itemTotalLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  itemTotalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalFooter: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom:20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  modalStartShoppingBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  startShoppingBtnContent: {
    flex: 1,
  },
  modalStartShoppingBtnText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  modalStartShoppingBtnSubtext: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '500',
  },

  // Empty Cart State
  emptyCartContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
    minHeight: 400,
  },
  emptyCartIconContainer: {
    position: 'relative',
    marginBottom: 32,
  },
  emptyCartIconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 8,
    borderColor: '#FFF',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  emptyCartDots: {
    position: 'absolute',
    bottom: -10,
    right: -10,
    flexDirection: 'row',
    gap: 6,
  },
  emptyCartDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  emptyCartTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  emptyCartSubtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  emptyCartSteps: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 36,
  },
  emptyCartStep: {
    alignItems: 'center',
    flex: 1,
  },
  emptyCartStepNumber: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 3,
    borderColor: '#7C3AED',
  },
  emptyCartStepNumberText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#7C3AED',
  },
  emptyCartStepText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyCartBtn: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  emptyCartBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Quantity Selector (Shopping Mode)
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 4,
  },
  quantityBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  quantityValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    minWidth: 36,
    textAlign: 'center',
    marginHorizontal: 8,
  },

  // Shopping Item
  shoppingItem: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  shoppingItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  shoppingItemLeft: {
    flex: 1,
    flexDirection: 'row',
    marginRight: 12,
  },
  shoppingItemIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  shoppingItemInfo: {
    flex: 1,
  },
  shoppingItemName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  shoppingItemMeta: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 6,
  },
  shoppingItemQty: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7C3AED',
  },

  // Status Badges
  statusBadgeContainer: {
    alignSelf: 'flex-start',
  },
  statusBadgeGreen: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadgeRed: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadgeGray: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Status Buttons
  statusButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
  },
  statusBtnGreen: {
    backgroundColor: '#F0FDF4',
    borderColor: '#D1FAE5',
  },
  statusBtnActiveGreen: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  statusBtnRed: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FEE2E2',
  },
  statusBtnActiveRed: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  statusBtnGray: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  statusBtnActiveGray: {
    backgroundColor: '#6B7280',
    borderColor: '#6B7280',
  },
  statusBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
    marginLeft: 6,
  },
  statusBtnTextActive: {
    color: '#FFF',
  },

  // Quantity Picker
  quantityPicker: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  quantityLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },

  // Bottom Panel
  bottomPanel: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  summaryStats: {
    flexDirection: 'row',
    marginBottom: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 20,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginTop: 10,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  checkoutBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  checkoutBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginRight: 8,
  },

  // Checkout Summary
  summaryCardsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryCardIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryCardValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  summaryCardLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    textAlign: 'center',
  },

  // Checkout Section
  checkoutSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  checkoutSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  checkoutSectionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkoutSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.3,
  },
  checkoutItem: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  checkoutItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  checkoutItemDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  checkoutItemDetails: {
    flex: 1,
  },
  checkoutItemName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  checkoutItemMeta: {
    fontSize: 12,
    color: '#6B7280',
  },
  checkoutItemBadge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#D1FAE5',
  },
  checkoutItemBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#10B981',
  },

  // Action Buttons
  actionButtonsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  actionBtnIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3AED',
    textAlign: 'center',
  },
});

export default SelfCartSystem;


// Offline & Sync Mode

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Wifi, WifiOff, RefreshCw, Check, AlertCircle } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const OfflineSyncScreen = () => {
  const [isOnline, setIsOnline] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncItems, setSyncItems] = useState([
    { id: 1, name: 'Cart items', status: 'pending' },
    { id: 2, name: 'Inventory updates', status: 'pending' },
    { id: 3, name: 'Product details', status: 'pending' },
    { id: 4, name: 'Order history', status: 'pending' },
  ]);

  const pulseAnim = new Animated.Value(1);
  const rotateAnim = new Animated.Value(0);
  const progressAnim = new Animated.Value(0);

  useEffect(() => {
    // Pulse animation for offline indicator
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    if (isSyncing) {
      // Rotate animation for sync icon
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        })
      ).start();

      // Progress animation
      Animated.timing(progressAnim, {
        toValue: syncProgress,
        duration: 500,
        useNativeDriver: false,
      }).start();
    }
  }, [isSyncing, syncProgress]);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const handleGoOnline = () => {
    setIsOnline(true);
    setIsSyncing(true);
    setSyncProgress(0);

    // Simulate sync process
    const items = [...syncItems];
    let progress = 0;
    const interval = setInterval(() => {
      progress += 25;
      setSyncProgress(progress);

      const currentIndex = Math.floor(progress / 25) - 1;
      if (currentIndex >= 0 && currentIndex < items.length) {
        items[currentIndex].status = 'completed';
        setSyncItems([...items]);
      }

      if (progress >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          setIsSyncing(false);
        }, 500);
      }
    }, 1200);
  };

  const handleGoOffline = () => {
    setIsOnline(false);
    setIsSyncing(false);
    setSyncProgress(0);
    setSyncItems(syncItems.map(item => ({ ...item, status: 'pending' })));
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Connection Status</Text>
          <Text style={styles.headerSubtitle}>Manage offline & sync</Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Banner */}
        {!isOnline && (
          <Animated.View
            style={[
              styles.offlineBanner,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <View style={styles.bannerIcon}>
              <WifiOff color="#fff" size={20} />
            </View>
            <View style={styles.bannerContent}>
              <Text style={styles.bannerTitle}>You're Offline</Text>
              <Text style={styles.bannerText}>
                Changes will sync when you're back online
              </Text>
            </View>
          </Animated.View>
        )}

        {isOnline && !isSyncing && (
          <View style={styles.onlineBanner}>
            <View style={styles.bannerIconOnline}>
              <Wifi color="#fff" size={20} />
            </View>
            <View style={styles.bannerContent}>
              <Text style={styles.bannerTitleOnline}>You're Online</Text>
              <Text style={styles.bannerTextOnline}>
                All data is up to date
              </Text>
            </View>
          </View>
        )}

        {/* Sync Progress Card */}
        {isSyncing && (
          <View style={styles.syncCard}>
            <View style={styles.syncHeader}>
              <Animated.View style={{ transform: [{ rotate: spin }] }}>
                <RefreshCw color="#7C3AED" size={28} />
              </Animated.View>
              <Text style={styles.syncTitle}>Syncing your data...</Text>
            </View>

            <Text style={styles.syncMessage}>
              Syncing your latest cart and inventory updates
            </Text>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <Animated.View
                style={[
                  styles.progressBar,
                  { width: progressWidth },
                ]}
              />
            </View>

            <Text style={styles.progressText}>{syncProgress}% Complete</Text>

            {/* Sync Items List */}
            <View style={styles.syncItemsList}>
              {syncItems.map((item) => (
                <View key={item.id} style={styles.syncItem}>
                  <View
                    style={[
                      styles.syncItemIcon,
                      item.status === 'completed' && styles.syncItemIconCompleted,
                    ]}
                  >
                    {item.status === 'completed' ? (
                      <Check color="#fff" size={14} />
                    ) : (
                      <View style={styles.syncItemDot} />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.syncItemText,
                      item.status === 'completed' && styles.syncItemTextCompleted,
                    ]}
                  >
                    {item.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoIconContainer}>
            <AlertCircle color="#7C3AED" size={24} />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Offline Mode</Text>
            <Text style={styles.infoText}>
              You can continue working offline. All your changes will be saved
              locally and automatically synced when you're back online.
            </Text>
          </View>
        </View>

        {/* Pending Changes */}
        {!isOnline && (
          <View style={styles.pendingCard}>
            <Text style={styles.pendingTitle}>Pending Changes</Text>
            <View style={styles.pendingList}>
              <View style={styles.pendingItem}>
                <View style={styles.pendingDot} />
                <Text style={styles.pendingText}>3 cart updates</Text>
              </View>
              <View style={styles.pendingItem}>
                <View style={styles.pendingDot} />
                <Text style={styles.pendingText}>2 inventory changes</Text>
              </View>
              <View style={styles.pendingItem}>
                <View style={styles.pendingDot} />
                <Text style={styles.pendingText}>1 product detail edit</Text>
              </View>
            </View>
          </View>
        )}

        {/* Demo Controls */}
        <View style={styles.demoSection}>
          <Text style={styles.demoTitle}>Demo Controls</Text>
          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={[styles.button, styles.offlineButton]}
              onPress={handleGoOffline}
              disabled={!isOnline && !isSyncing}
            >
              <WifiOff color="#fff" size={20} />
              <Text style={styles.buttonText}>Go Offline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.onlineButton]}
              onPress={handleGoOnline}
              disabled={isOnline || isSyncing}
            >
              <Wifi color="#fff" size={20} />
              <Text style={styles.buttonText}>Go Online & Sync</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7FC',
  },
  header: {
    backgroundColor: '#7C3AED',
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    flexDirection: 'column',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  offlineBanner: {
    backgroundColor: '#EF4444',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  onlineBanner: {
    backgroundColor: '#10B981',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  bannerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bannerIconOnline: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bannerContent: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 2,
  },
  bannerTitleOnline: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 2,
  },
  bannerText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 18,
  },
  bannerTextOnline: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  syncCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  syncHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  syncTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginLeft: 12,
  },
  syncMessage: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  progressContainer: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#7C3AED',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7C3AED',
    textAlign: 'center',
    marginBottom: 20,
  },
  syncItemsList: {
    gap: 12,
  },
  syncItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  syncItemIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  syncItemIconCompleted: {
    backgroundColor: '#10B981',
  },
  syncItemDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#9CA3AF',
  },
  syncItemText: {
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '500',
  },
  syncItemTextCompleted: {
    color: '#10B981',
    textDecorationLine: 'line-through',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#7C3AED',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3E8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 6,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  pendingCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  pendingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
  pendingList: {
    gap: 12,
  },
  pendingItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pendingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
    marginRight: 12,
  },
  pendingText: {
    fontSize: 15,
    color: '#4B5563',
    fontWeight: '500',
  },
  demoSection: {
    marginBottom: 40,
  },
  demoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 16,
    textAlign: 'center',
  },
  buttonGroup: {
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 8,
  },
  offlineButton: {
    backgroundColor: '#EF4444',
  },
  onlineButton: {
    backgroundColor: '#10B981',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
})

export default OfflineSyncScreen;


// Notifications  Screen

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Dimensions,
  StatusBar,
} from 'react-native';
import { AlertCircle, Package, TrendingUp, ShoppingCart, X, Bell, Sparkles, Zap } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const NotificationsScreen = () => {
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      type: 'low-stock',
      title: 'Low Stock Alert',
      message: 'Wireless Headphones - Only 20 units left',
      time: '2 hours ago',
      icon: 'alert',
      color: '#FF6B6B',
      bgColor: '#FFE5E5',
      accentColor: '#FF8E8E',
    },
    {
      id: 2,
      type: 'low-stock',
      title: 'Critical Stock Level',
      message: 'Smart Watch Pro - Only 14 units remaining',
      time: '3 hours ago',
      icon: 'alert',
      color: '#FF6B6B',
      bgColor: '#FFE5E5',
      accentColor: '#FF8E8E',
    },
    {
      id: 3,
      type: 'offer',
      title: 'Special Promotion',
      message: 'Get 20% off on bulk orders of Electronics',
      time: '5 hours ago',
      icon: 'trending',
      color: '#4CAF50',
      bgColor: '#E8F5E9',
      accentColor: '#66BB6A',
    },
    {
      id: 4,
      type: 'reorder',
      title: 'Reorder Reminder',
      message: 'Time to restock Wireless Headphones based on sales trend',
      time: '1 day ago',
      icon: 'package',
      color: '#7C3AED',
      bgColor: '#F3E8FF',
      accentColor: '#9333EA',
    },
    {
      id: 5,
      type: 'offer',
      title: 'Seasonal Sale Opportunity',
      message: 'Smart watches trending up - Consider promotional pricing',
      time: '1 day ago',
      icon: 'trending',
      color: '#4CAF50',
      bgColor: '#E8F5E9',
      accentColor: '#66BB6A',
    },
    {
      id: 6,
      type: 'reorder',
      title: 'Stock Suggestion',
      message: 'Based on demand, consider ordering 50 more headphone units',
      time: '2 days ago',
      icon: 'cart',
      color: '#7C3AED',
      bgColor: '#F3E8FF',
      accentColor: '#9333EA',
    },
  ]);

  const getIcon = (type) => {
    switch (type) {
      case 'alert':
        return AlertCircle;
      case 'package':
        return Package;
      case 'trending':
        return TrendingUp;
      case 'cart':
        return ShoppingCart;
      default:
        return Bell;
    }
  };

  const dismissNotification = (id) => {
    setNotifications(notifications.filter(notif => notif.id !== id));
  };

  const NotificationCard = ({ item, index }) => {
    const [panX] = useState(new Animated.Value(0));
    const [scaleAnim] = useState(new Animated.Value(0));
    const IconComponent = getIcon(item.icon);

    React.useEffect(() => {
      Animated.spring(scaleAnim, {
        toValue: 1,
        delay: index * 80,
        tension: 65,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }, []);

    const handleDismiss = () => {
      Animated.parallel([
        Animated.timing(panX, {
          toValue: -width,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        })
      ]).start(() => dismissNotification(item.id));
    };

    return (
      <Animated.View
        style={[
          styles.notificationCard,
          { 
            transform: [
              { translateX: panX },
              { scale: scaleAnim }
            ],
            opacity: scaleAnim,
          }
        ]}
      >
        <View style={[styles.accentBar, { backgroundColor: item.color }]} />
        <View style={[styles.iconContainer, { backgroundColor: item.bgColor }]}>
          <IconComponent size={26} color={item.color} strokeWidth={2.5} />
        </View>
        
        <View style={styles.contentContainer}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>{item.title}</Text>
            <TouchableOpacity 
              onPress={handleDismiss} 
              style={styles.dismissBtn}
              activeOpacity={0.6}
            >
              <X size={20} color="#9CA3AF" strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
          <Text style={styles.message}>{item.message}</Text>
          <View style={styles.timeRow}>
            <View style={[styles.timeDot, { backgroundColor: item.accentColor }]} />
            <Text style={styles.time}>{item.time}</Text>
          </View>
        </View>
      </Animated.View>
    );
  };

  const unreadCount = notifications.length;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <View style={styles.titleRow}>
              <Text style={styles.headerTitle}>Notifications</Text>
              <View style={styles.sparkleIcon}>
                <Sparkles size={18} color="#FCD34D" fill="#FCD34D" />
              </View>
            </View>
            <Text style={styles.headerSubtitle}>
              {unreadCount} unread • Quick Actions
            </Text>
          </View>
          <TouchableOpacity style={styles.bellContainer} activeOpacity={0.7}>
            <Bell size={24} color="#fff" strokeWidth={2.5} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Zap size={18} color="#7C3AED" fill="#7C3AED" />
            <Text style={styles.sectionTitle}>Recent Alerts</Text>
          </View>
          
          {notifications.length > 0 ? (
            notifications.map((item, index) => (
              <NotificationCard key={item.id} item={item} index={index} />
            ))
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBg}>
                <Bell size={52} color="#7C3AED" strokeWidth={2} />
              </View>
              <Text style={styles.emptyText}>All Clear!</Text>
              <Text style={styles.emptySubtext}>
                You're all caught up! We'll notify you of important updates.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.smartSuggestions}>
          <View style={styles.sectionHeader}>
            <Sparkles size={18} color="#7C3AED" fill="#7C3AED" />
            <Text style={styles.sectionTitle}>Smart Suggestions</Text>
          </View>
          
          <View style={[styles.suggestionCard, styles.purpleSuggestion]}>
            <View style={styles.suggestionIconContainer}>
              <View style={styles.suggestionIconBg}>
                <TrendingUp size={22} color="#7C3AED" strokeWidth={2.5} />
              </View>
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>Peak Season Approaching</Text>
              <Text style={styles.suggestionText}>
                Historical data shows 40% sales increase in electronics next month
              </Text>
            </View>
          </View>

          <View style={[styles.suggestionCard, styles.blueSuggestion]}>
            <View style={styles.suggestionIconContainer}>
              <View style={[styles.suggestionIconBg, { backgroundColor: '#DBEAFE' }]}>
                <Package size={22} color="#3B82F6" strokeWidth={2.5} />
              </View>
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>Optimize Inventory</Text>
              <Text style={styles.suggestionText}>
                Consider bundling slow-moving items with bestsellers
              </Text>
            </View>
          </View>

          <View style={[styles.suggestionCard, styles.greenSuggestion]}>
            <View style={styles.suggestionIconContainer}>
              <View style={[styles.suggestionIconBg, { backgroundColor: '#D1FAE5' }]}>
                <Sparkles size={22} color="#10B981" strokeWidth={2.5} />
              </View>
            </View>
            <View style={styles.suggestionContent}>
              <Text style={styles.suggestionTitle}>Revenue Opportunity</Text>
              <Text style={styles.suggestionText}>
                Create combo offers: Headphones + Watch = 15% more revenue
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#7C3AED',
    paddingTop: 50,
    paddingBottom: 28,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
  },
  sparkleIcon: {
    backgroundColor: 'rgba(253, 211, 77, 0.2)',
    padding: 6,
    borderRadius: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  bellContainer: {
    position: 'relative',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 14,
    borderRadius: 14,
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#EF4444',
    borderRadius: 11,
    minWidth: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#7C3AED',
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 26,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#1F2937',
    letterSpacing: -0.3,
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
    position: 'relative',
    overflow: 'hidden',
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    marginLeft: 8,
  },
  contentContainer: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
    letterSpacing: -0.2,
  },
  dismissBtn: {
    padding: 4,
    marginLeft: 8,
  },
  message: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 10,
    lineHeight: 20,
    fontWeight: '500',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  time: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIconBg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3E8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  smartSuggestions: {
    marginTop: 8,
  },
  suggestionCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderLeftWidth: 4,
  },
  purpleSuggestion: {
    borderLeftColor: '#7C3AED',
    backgroundColor: '#FEFEFF',
  },
  blueSuggestion: {
    borderLeftColor: '#3B82F6',
    backgroundColor: '#FEFEFF',
  },
  greenSuggestion: {
    borderLeftColor: '#10B981',
    backgroundColor: '#FEFEFF',
  },
  suggestionIconContainer: {
    marginRight: 12,
  },
  suggestionIconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  suggestionContent: {
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 5,
    letterSpacing: -0.2,
  },
  suggestionText: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 19,
    fontWeight: '500',
  },
});

export default NotificationsScreen;


// Seeting Screen

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Switch,
} from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  User,
  Bell,
  HelpCircle,
  MessageCircle,
  Star,
  FileText,
  Shield,
  LogOut,
  Check,
} from 'lucide-react-native';

const SettingsScreen = () => {
  const [pushNotifications, setPushNotifications] = useState(true);

  const SettingsSection = ({ title, children }) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );

  const SettingsItem = ({ IconComponent, title, subtitle, onPress, rightElement }) => (
    <TouchableOpacity
      style={styles.settingsItem}
      onPress={onPress}
      activeOpacity={0.7}>
      <View style={styles.itemLeft}>
        <View style={styles.iconContainer}>
          <IconComponent size={22} color="#7C3AED" strokeWidth={2} />
        </View>
        <View style={styles.itemTextContainer}>
          <Text style={styles.itemTitle}>{title}</Text>
          {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightElement || (
        <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
      )}
    </TouchableOpacity>
  );

  const ToggleItem = ({ IconComponent, title, subtitle, value, onValueChange }) => (
    <View style={styles.settingsItem}>
      <View style={styles.itemLeft}>
        <View style={styles.iconContainer}>
          <IconComponent size={22} color="#7C3AED" strokeWidth={2} />
        </View>
        <View style={styles.itemTextContainer}>
          <Text style={styles.itemTitle}>{title}</Text>
          {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#E0E0E0', true: '#9D6CFF' }}
        thumbColor={value ? '#FFFFFF' : '#F4F4F4'}
        ios_backgroundColor="#E0E0E0"
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton}>
          <ChevronLeft size={28} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <SettingsSection title="Profile">
          <TouchableOpacity style={styles.profileCard} activeOpacity={0.8}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <User size={32} color="#FFFFFF" strokeWidth={2} />
              </View>
              <View style={styles.onlineBadge}>
                <Check size={10} color="#FFFFFF" strokeWidth={3} />
              </View>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>John Doe</Text>
              <Text style={styles.profileEmail}>john.doe@email.com</Text>
            </View>
            <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
          </TouchableOpacity>
        </SettingsSection>

        {/* App Preferences */}
        <SettingsSection title="App Preferences">
          <ToggleItem
            IconComponent={Bell}
            title="Push Notifications"
            subtitle="Get notified about updates"
            value={pushNotifications}
            onValueChange={setPushNotifications}
          />
        </SettingsSection>

        {/* Support */}
        <SettingsSection title="Support">
          <SettingsItem
            IconComponent={HelpCircle}
            title="Help Center"
            subtitle="FAQs and guides"
            onPress={() => {}}
          />
          <SettingsItem
            IconComponent={MessageCircle}
            title="Contact Support"
            subtitle="Get help from our team"
            onPress={() => {}}
          />
          <SettingsItem
            IconComponent={Star}
            title="Rate App"
            subtitle="Share your feedback"
            onPress={() => {}}
          />
          <SettingsItem
            IconComponent={Shield}
            title="Privacy Policy"
            onPress={() => {}}
          />
          <SettingsItem
            IconComponent={FileText}
            title="Terms of Service"
            onPress={() => {}}
          />
        </SettingsSection>

        {/* Logout Button */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} activeOpacity={0.8}>
            <LogOut size={20} color="#FF3B30" strokeWidth={2} />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* App Version */}
        <Text style={styles.versionText}>Version 1.2.0 (Build 45)</Text>
        
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  header: {
    backgroundColor: '#7C3AED',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  sectionContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#7C3AED',
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#34C759',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 16,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#8E8E93',
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 2,
  },
  itemSubtitle: {
    fontSize: 13,
    color: '#8E8E93',
  },
  logoutButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
    marginLeft: 8,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 24,
    marginBottom: 8,
  },
  bottomSpacer: {
    height: 40,
  },
});

export default SettingsScreen;


// Empty Screen

import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Dimensions,
  ScrollView,
  StatusBar 
} from 'react-native';
import { Box, ShoppingCart, Bell, Package, Plus, Search } from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

const EmptyStateScreens = () => {
  const [currentScreen, setCurrentScreen] = useState('products');

  const EmptyProducts = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Inventory</Text>
        <Text style={styles.headerSubtitle}>0 products</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Illustration Circle */}
        <View style={styles.illustrationContainer}>
          <View style={styles.circle}>
            <View style={styles.innerCircle}>
              <Package stroke="#7C3AED" width={80} height={80} strokeWidth={1.5} />
            </View>
          </View>
          
          {/* Floating Elements */}
          <View style={[styles.floatingDot, { top: 20, left: 20 }]} />
          <View style={[styles.floatingDot, { bottom: 40, right: 30 }]} />
          <View style={[styles.floatingRing, { top: 60, right: 20 }]} />
          <View style={[styles.floatingRing, { bottom: 20, left: 40 }]} />
        </View>

        {/* Text Content */}
        <View style={styles.textContainer}>
          <Text style={styles.emptyTitle}>No Products Yet</Text>
          <Text style={styles.emptyDescription}>
            Start building your inventory by adding your first product. Track stock, manage prices, and grow your business.
          </Text>
        </View>

        {/* CTA Button */}
        <TouchableOpacity style={styles.primaryButton} activeOpacity={0.8}>
          <Plus stroke="#FFFFFF" width={24} height={24} strokeWidth={2.5} />
          <Text style={styles.primaryButtonText}>Add Your First Product</Text>
        </TouchableOpacity>

        {/* Secondary Action */}
        <TouchableOpacity style={styles.secondaryButton} activeOpacity={0.7}>
          <Search stroke="#7C3AED" width={20} height={20} strokeWidth={2} />
          <Text style={styles.secondaryButtonText}>Import Products</Text>
        </TouchableOpacity>
      </View>

      {/* Screen Switcher */}
      <View style={styles.switcherContainer}>
        <TouchableOpacity 
          style={[styles.switcherButton, currentScreen === 'products' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('products')}
        >
          <Text style={[styles.switcherText, currentScreen === 'products' && styles.switcherTextActive]}>
            No Products
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.switcherButton, currentScreen === 'cart' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('cart')}
        >
          <Text style={[styles.switcherText, currentScreen === 'cart' && styles.switcherTextActive]}>
            Empty Cart
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.switcherButton, currentScreen === 'notifications' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('notifications')}
        >
          <Text style={[styles.switcherText, currentScreen === 'notifications' && styles.switcherTextActive]}>
            No Notifications
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const EmptyCart = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Shopping Cart</Text>
        <Text style={styles.headerSubtitle}>0 items</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Illustration Circle */}
        <View style={styles.illustrationContainer}>
          <View style={[styles.circle, { backgroundColor: '#FEF3C7' }]}>
            <View style={[styles.innerCircle, { backgroundColor: '#FDE68A' }]}>
              <ShoppingCart stroke="#F59E0B" width={80} height={80} strokeWidth={1.5} />
            </View>
          </View>
          
          {/* Floating Elements */}
          <View style={[styles.floatingDot, { top: 30, left: 30, backgroundColor: '#FCD34D' }]} />
          <View style={[styles.floatingDot, { bottom: 50, right: 20, backgroundColor: '#FBBF24' }]} />
          <View style={[styles.floatingRing, { top: 50, right: 30, borderColor: '#F59E0B' }]} />
          <View style={[styles.floatingRing, { bottom: 30, left: 30, borderColor: '#FBBF24' }]} />
        </View>

        {/* Text Content */}
        <View style={styles.textContainer}>
          <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
          <Text style={styles.emptyDescription}>
            Looks like you haven't added anything to your cart yet. Browse products and add items you love!
          </Text>
        </View>

        {/* CTA Button */}
        <TouchableOpacity style={[styles.primaryButton, { backgroundColor: '#F59E0B' }]} activeOpacity={0.8}>
          <Search stroke="#FFFFFF" width={24} height={24} strokeWidth={2.5} />
          <Text style={styles.primaryButtonText}>Browse Products</Text>
        </TouchableOpacity>

        {/* Secondary Action */}
        <TouchableOpacity style={[styles.secondaryButton, { borderColor: '#F59E0B' }]} activeOpacity={0.7}>
          <Box stroke="#F59E0B" width={20} height={20} strokeWidth={2} />
          <Text style={[styles.secondaryButtonText, { color: '#F59E0B' }]}>View Saved Items</Text>
        </TouchableOpacity>
      </View>

      {/* Screen Switcher */}
      <View style={styles.switcherContainer}>
        <TouchableOpacity 
          style={[styles.switcherButton, currentScreen === 'products' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('products')}
        >
          <Text style={[styles.switcherText, currentScreen === 'products' && styles.switcherTextActive]}>
            No Products
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.switcherButton, currentScreen === 'cart' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('cart')}
        >
          <Text style={[styles.switcherText, currentScreen === 'cart' && styles.switcherTextActive]}>
            Empty Cart
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.switcherButton, currentScreen === 'notifications' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('notifications')}
        >
          <Text style={[styles.switcherText, currentScreen === 'notifications' && styles.switcherTextActive]}>
            No Notifications
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const EmptyNotifications = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        <Text style={styles.headerSubtitle}>All caught up!</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Illustration Circle */}
        <View style={styles.illustrationContainer}>
          <View style={[styles.circle, { backgroundColor: '#DBEAFE' }]}>
            <View style={[styles.innerCircle, { backgroundColor: '#BFDBFE' }]}>
              <Bell stroke="#3B82F6" width={80} height={80} strokeWidth={1.5} />
            </View>
          </View>
          
          {/* Floating Elements */}
          <View style={[styles.floatingDot, { top: 25, left: 25, backgroundColor: '#93C5FD' }]} />
          <View style={[styles.floatingDot, { bottom: 45, right: 25, backgroundColor: '#60A5FA' }]} />
          <View style={[styles.floatingRing, { top: 55, right: 25, borderColor: '#3B82F6' }]} />
          <View style={[styles.floatingRing, { bottom: 25, left: 35, borderColor: '#60A5FA' }]} />
        </View>

        {/* Text Content */}
        <View style={styles.textContainer}>
          <Text style={styles.emptyTitle}>No Notifications</Text>
          <Text style={styles.emptyDescription}>
            You're all caught up! We'll notify you about important updates, low stock alerts, and new orders.
          </Text>
        </View>

        {/* CTA Button */}
        <TouchableOpacity style={[styles.primaryButton, { backgroundColor: '#3B82F6' }]} activeOpacity={0.8}>
          <Box stroke="#FFFFFF" width={24} height={24} strokeWidth={2.5} />
          <Text style={styles.primaryButtonText}>Check Inventory</Text>
        </TouchableOpacity>

        {/* Secondary Action */}
        <TouchableOpacity style={[styles.secondaryButton, { borderColor: '#3B82F6' }]} activeOpacity={0.7}>
          <Bell stroke="#3B82F6" width={20} height={20} strokeWidth={2} />
          <Text style={[styles.secondaryButtonText, { color: '#3B82F6' }]}>Notification Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Screen Switcher */}
      <View style={styles.switcherContainer}>
        <TouchableOpacity 
          style={[styles.switcherButton, currentScreen === 'products' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('products')}
        >
          <Text style={[styles.switcherText, currentScreen === 'products' && styles.switcherTextActive]}>
            No Products
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.switcherButton, currentScreen === 'cart' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('cart')}
        >
          <Text style={[styles.switcherText, currentScreen === 'cart' && styles.switcherTextActive]}>
            Empty Cart
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.switcherButton, currentScreen === 'notifications' && styles.switcherButtonActive]}
          onPress={() => setCurrentScreen('notifications')}
        >
          <Text style={[styles.switcherText, currentScreen === 'notifications' && styles.switcherTextActive]}>
            No Notifications
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      {currentScreen === 'products' && <EmptyProducts />}
      {currentScreen === 'cart' && <EmptyCart />}
      {currentScreen === 'notifications' && <EmptyNotifications />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#7C3AED',
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#E9D5FF',
    fontWeight: '500',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  illustrationContainer: {
    width: 280,
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    position: 'relative',
  },
  circle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  innerCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#DDD6FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingDot: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#C4B5FD',
  },
  floatingRing: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#A78BFA',
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 320,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7C3AED',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    width: '100%',
    maxWidth: 320,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    marginBottom: 16,
  },
  primaryButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 16,
    width: '100%',
    maxWidth: 320,
    borderWidth: 2,
    borderColor: '#7C3AED',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7C3AED',
    marginLeft: 8,
  },
  switcherContainer: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  switcherButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switcherButtonActive: {
    backgroundColor: '#7C3AED',
  },
  switcherText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  switcherTextActive: {
    color: '#FFFFFF',
  },
});

export default EmptyStateScreens;

// bottom navigation screen

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  SafeAreaView,
  StatusBar,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width } = Dimensions.get('window');

const App = () => {
  const [activeTab, setActiveTab] = useState('home');
  const scaleAnims = useRef(
    ['home', 'inventory', 'cart', 'alerts', 'profile'].reduce((acc, id) => {
      acc[id] = new Animated.Value(1);
      return acc;
    }, {})
  ).current;

  const navItems = [
    { id: 'home', icon: 'home', iconOutline: 'home-outline', label: 'Home' },
    { id: 'inventory', icon: 'cube', iconOutline: 'cube-outline', label: 'Inventory' },
    { id: 'cart', icon: 'cart', iconOutline: 'cart-outline', label: 'Cart', badge: 3 },
    { id: 'alerts', icon: 'notifications', iconOutline: 'notifications-outline', label: 'Alerts', badge: 5 },
    { id: 'profile', icon: 'person', iconOutline: 'person-outline', label: 'Profile' },
  ];

  const handleTabPress = (tabId) => {
    setActiveTab(tabId);
    
    // Animate all tabs
    Object.keys(scaleAnims).forEach((key) => {
      Animated.sequence([
        Animated.timing(scaleAnims[key], {
          toValue: key === tabId ? 0.85 : 1,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnims[key], {
          toValue: 1,
          friction: 3,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* Header */}
      <LinearGradient
        colors={['#7C3AED', '#6D28D9']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>ADIPELI</Text>
            <Text style={styles.headerSubtitle}>Store Management</Text>
          </View>
          <TouchableOpacity style={styles.headerIcon}>
            <Ionicons name="flash" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Content Area */}
      <View style={styles.content}>
        <Text style={styles.contentText}>
          {navItems.find(item => item.id === activeTab)?.label} Screen
        </Text>
      </View>

      {/* Enhanced Bottom Navigation Bar */}
      <View style={styles.bottomNavWrapper}>
        {/* Glassmorphism Background */}
        {Platform.OS === 'ios' ? (
          <BlurView intensity={80} tint="light" style={styles.bottomNavContainer}>
            <View style={styles.navOverlay} />
            {renderNavItems()}
          </BlurView>
        ) : (
          <View style={[styles.bottomNavContainer, styles.androidNav]}>
            <View style={styles.navOverlay} />
            {renderNavItems()}
          </View>
        )}
      </View>
    </SafeAreaView>
  );

  function renderNavItems() {
    return (
      <View style={styles.navContainer}>
        {navItems.map((item, index) => {
          const isActive = activeTab === item.id;
          const isMiddle = index === 2; // Cart is in the middle

          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.navItem, isMiddle && styles.navItemMiddle]}
              onPress={() => handleTabPress(item.id)}
              activeOpacity={0.7}
            >
              <Animated.View
                style={[
                  styles.iconContainer,
                  { transform: [{ scale: scaleAnims[item.id] }] },
                ]}
              >
                {isMiddle ? (
                  // Special Floating Button for Middle Item
                  <View style={styles.floatingButtonWrapper}>
                    <LinearGradient
                      colors={isActive ? ['#7C3AED', '#6D28D9'] : ['#8B5CF6', '#7C3AED']}
                      style={styles.floatingButton}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Ionicons
                        name={isActive ? item.icon : item.iconOutline}
                        size={28}
                        color="#FFFFFF"
                      />
                      {item.badge && (
                        <View style={styles.floatingBadge}>
                          <Text style={styles.badgeText}>{item.badge}</Text>
                        </View>
                      )}
                    </LinearGradient>
                    <View style={styles.floatingShadow} />
                  </View>
                ) : (
                  // Regular Navigation Items
                  <View style={styles.regularIconWrapper}>
                    {isActive && (
                      <View style={styles.activeBackground}>
                        <LinearGradient
                          colors={['rgba(124, 58, 237, 0.15)', 'rgba(109, 40, 217, 0.15)']}
                          style={styles.activeBackgroundGradient}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                        />
                      </View>
                    )}
                    
                    <View style={styles.iconWrapper}>
                      <Ionicons
                        name={isActive ? item.icon : item.iconOutline}
                        size={24}
                        color={isActive ? '#7C3AED' : '#9CA3AF'}
                      />
                      {item.badge && !isMiddle && (
                        <LinearGradient
                          colors={['#EF4444', '#DC2626']}
                          style={styles.badge}
                        >
                          <Text style={styles.badgeText}>{item.badge}</Text>
                        </LinearGradient>
                      )}
                    </View>
                  </View>
                )}

                {/* Active Indicator Dot */}
                {isActive && !isMiddle && (
                  <View style={styles.activeDot} />
                )}
              </Animated.View>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E9D5FF',
    marginTop: 2,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#1F2937',
  },
  bottomNavWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomNavContainer: {
    overflow: 'hidden',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingBottom: Platform.OS === 'ios' ? 20 : 16,
    paddingTop: 8,
  },
  androidNav: {
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 30,
  },
  navOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  navContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  navItemMiddle: {
    marginTop: -28,
    justifyContent: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  regularIconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBackground: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 20,
    overflow: 'hidden',
  },
  activeBackgroundGradient: {
    flex: 1,
  },
  iconWrapper: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  floatingButtonWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingButton: {
    width: 68,
    height: 68,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 6,
    borderColor: '#FFFFFF',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 15,
  },
  floatingShadow: {
    position: 'absolute',
    bottom: -12,
    width: 45,
    height: 10,
    backgroundColor: '#7C3AED',
    opacity: 0.2,
    borderRadius: 5,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  floatingBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 6,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  label: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 8,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  labelActive: {
    color: '#7C3AED',
    fontWeight: '700',
  },
  labelMiddle: {
    marginTop: 12,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#7C3AED',
    marginTop: 4,
  },
});

export default App;


// purchase history screen

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  SafeAreaView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function PurchaseHistory() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Sample purchase data with detailed products
  const purchases = [
    {
      id: 1,
      warehouse: 'Main Warehouse',
      date: '2024-12-05',
      time: '09:30 AM',
      products: 5,
      totalAmount: '₹1,24,500',
      status: 'completed',
      items: [
        { name: 'Samsung Galaxy S23', qty: 10, price: '₹65,000' },
        { name: 'iPhone 15 Pro', qty: 8, price: '₹1,20,000' },
        { name: 'OnePlus 11', qty: 15, price: '₹45,000' },
        { name: 'Wireless Earbuds', qty: 25, price: '₹12,500' },
        { name: 'Phone Cases', qty: 50, price: '₹5,000' }
      ]
    },
    {
      id: 2,
      warehouse: 'North Distribution Center',
      date: '2024-12-04',
      time: '02:15 PM',
      products: 4,
      totalAmount: '₹89,200',
      status: 'completed',
      items: [
        { name: 'Nike Air Max', qty: 20, price: '₹35,000' },
        { name: 'Adidas Running Shoes', qty: 18, price: '₹28,000' },
        { name: 'T-Shirts', qty: 40, price: '₹18,000' },
        { name: 'Jeans', qty: 25, price: '₹22,500' }
      ]
    },
    {
      id: 3,
      warehouse: 'South Warehouse',
      date: '2024-12-03',
      time: '11:45 AM',
      products: 3,
      totalAmount: '₹67,800',
      status: 'pending',
      items: [
        { name: 'Washing Machine', qty: 5, price: '₹35,000' },
        { name: 'Microwave Oven', qty: 8, price: '₹18,000' },
        { name: 'Water Purifier', qty: 10, price: '₹22,000' }
      ]
    },
    {
      id: 4,
      warehouse: 'East Regional Hub',
      date: '2024-12-02',
      time: '04:20 PM',
      products: 6,
      totalAmount: '₹2,15,300',
      status: 'completed',
      items: [
        { name: 'PlayStation 5', qty: 12, price: '₹55,000' },
        { name: 'Xbox Series X', qty: 8, price: '₹48,000' },
        { name: 'Gaming Headset', qty: 20, price: '₹25,000' },
        { name: 'Gaming Mouse', qty: 30, price: '₹15,000' },
        { name: 'Mechanical Keyboard', qty: 25, price: '₹32,500' },
        { name: 'Gaming Chair', qty: 10, price: '₹45,000' }
      ]
    },
    {
      id: 5,
      warehouse: 'West Storage Facility',
      date: '2024-12-01',
      time: '10:00 AM',
      products: 4,
      totalAmount: '₹1,45,600',
      status: 'completed',
      items: [
        { name: 'Face Cream Set', qty: 50, price: '₹35,000' },
        { name: 'Perfumes', qty: 30, price: '₹45,000' },
        { name: 'Hair Care Products', qty: 40, price: '₹28,000' },
        { name: 'Vitamin Supplements', qty: 60, price: '₹42,000' }
      ]
    }
  ];

  const stats = [
    { label: 'Total Purchases', value: '156', icon: 'cart', color: '#7C3AED', bgColor: '#EDE9FE' },
    { label: 'This Month', value: '23', icon: 'trending-up', color: '#10B981', bgColor: '#D1FAE5' },
    { label: 'Pending', value: '5', icon: 'time', color: '#F59E0B', bgColor: '#FEF3C7' },
  ];

  const filteredPurchases = purchases.filter(purchase => {
    const matchesSearch = purchase.warehouse.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = selectedFilter === 'all' || purchase.status === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  const handlePurchaseClick = (purchase) => {
    setSelectedPurchase(purchase);
    setModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7C3AED" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Purchase History</Text>
          <Text style={styles.headerSubtitle}>Track all your purchases</Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Stats Section */}
        <View style={styles.statsWrapper}>
          {stats.map((stat, index) => (
            <View key={index} style={[styles.statCard, { backgroundColor: stat.bgColor }]}>
              <View style={[styles.statIconWrapper, { backgroundColor: '#fff' }]}>
                <Ionicons name={stat.icon} size={24} color={stat.color} />
              </View>
              <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Search */}
        <View style={styles.searchSection}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search warehouse..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        {/* Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterTab, selectedFilter === 'all' && styles.filterTabActive]}
            onPress={() => setSelectedFilter('all')}
          >
            <Text style={[styles.filterTabText, selectedFilter === 'all' && styles.filterTabTextActive]}>
              All Purchases
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, selectedFilter === 'completed' && styles.filterTabActive]}
            onPress={() => setSelectedFilter('completed')}
          >
            <Text style={[styles.filterTabText, selectedFilter === 'completed' && styles.filterTabTextActive]}>
              ✓ Completed
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, selectedFilter === 'pending' && styles.filterTabActive]}
            onPress={() => setSelectedFilter('pending')}
          >
            <Text style={[styles.filterTabText, selectedFilter === 'pending' && styles.filterTabTextActive]}>
              ⏱ Pending
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Purchase List */}
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Recent Transactions</Text>
          <Text style={styles.listCount}>{filteredPurchases.length} purchases</Text>
        </View>

        {filteredPurchases.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconWrapper}>
              <Ionicons name="receipt-outline" size={80} color="#D1D5DB" />
            </View>
            <Text style={styles.emptyTitle}>No Purchases Found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery 
                ? `No results found for "${searchQuery}"`
                : selectedFilter === 'pending'
                ? 'You have no pending purchases'
                : selectedFilter === 'completed'
                ? 'No completed purchases yet'
                : 'Start adding purchases to see them here'}
            </Text>
            <TouchableOpacity style={styles.emptyButton}>
              <Ionicons name="add-circle" size={20} color="#fff" />
              <Text style={styles.emptyButtonText}>Add Purchase</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredPurchases.map((item) => (
            <TouchableOpacity 
              key={item.id} 
              style={styles.purchaseCard}
              onPress={() => handlePurchaseClick(item)}
              activeOpacity={0.7}
            >
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={styles.warehouseIconContainer}>
                  <View style={[styles.warehouseIcon, { 
                    backgroundColor: item.status === 'completed' ? '#EDE9FE' : '#FEF3C7' 
                  }]}>
                    <Ionicons 
                      name="business" 
                      size={24} 
                      color={item.status === 'completed' ? '#7C3AED' : '#F59E0B'} 
                    />
                  </View>
                </View>
                <View style={styles.purchaseInfo}>
                  <Text style={styles.warehouseName}>{item.warehouse}</Text>
                  <View style={styles.dateTimeRow}>
                    <View style={styles.dateTimeItem}>
                      <Ionicons name="calendar" size={14} color="#7C3AED" />
                      <Text style={styles.dateTimeText}>{item.date}</Text>
                    </View>
                    <View style={styles.dateTimeDivider} />
                    <View style={styles.dateTimeItem}>
                      <Ionicons name="time" size={14} color="#7C3AED" />
                      <Text style={styles.dateTimeText}>{item.time}</Text>
                    </View>
                  </View>
                </View>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: item.status === 'completed' ? '#D1FAE5' : '#FEF3C7' }
                ]}>
                  <View style={[
                    styles.statusDot,
                    { backgroundColor: item.status === 'completed' ? '#10B981' : '#F59E0B' }
                  ]} />
                </View>
              </View>

              {/* Card Body */}
              <View style={styles.cardBody}>
                <View style={styles.infoRow}>
                  <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Total Products</Text>
                    <View style={styles.infoBadge}>
                      <Ionicons name="cube" size={16} color="#7C3AED" />
                      <Text style={styles.infoValue}>{item.products} Items</Text>
                    </View>
                  </View>
                  <View style={styles.infoDivider} />
                  <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Total Amount</Text>
                    <Text style={styles.amountText}>{item.totalAmount}</Text>
                  </View>
                </View>
              </View>

              {/* Card Footer */}
              <View style={styles.cardFooter}>
                <Text style={styles.viewDetailsText}>Tap to view products</Text>
                <Ionicons name="chevron-forward" size={18} color="#7C3AED" />
              </View>
            </TouchableOpacity>
          ))
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Product Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Purchase Details</Text>
                <Text style={styles.modalSubtitle}>{selectedPurchase?.warehouse}</Text>
              </View>
              <TouchableOpacity 
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close-circle" size={32} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {/* Purchase Info */}
            {selectedPurchase && (
              <>
                <View style={styles.modalInfoSection}>
                  <View style={styles.modalInfoCard}>
                    <Ionicons name="calendar" size={20} color="#7C3AED" />
                    <View>
                      <Text style={styles.modalInfoLabel}>Date</Text>
                      <Text style={styles.modalInfoValue}>{selectedPurchase.date}</Text>
                    </View>
                  </View>
                  <View style={styles.modalInfoCard}>
                    <Ionicons name="time" size={20} color="#7C3AED" />
                    <View>
                      <Text style={styles.modalInfoLabel}>Time</Text>
                      <Text style={styles.modalInfoValue}>{selectedPurchase.time}</Text>
                    </View>
                  </View>
                  <View style={styles.modalInfoCard}>
                    <Ionicons name="cash" size={20} color="#10B981" />
                    <View>
                      <Text style={styles.modalInfoLabel}>Total</Text>
                      <Text style={[styles.modalInfoValue, { color: '#10B981', fontWeight: 'bold' }]}>
                        {selectedPurchase.totalAmount}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Products List */}
                <Text style={styles.productsHeader}>Products ({selectedPurchase.products})</Text>
                <ScrollView style={styles.productsList} showsVerticalScrollIndicator={false}>
                  {selectedPurchase.items.map((item, index) => (
                    <View key={index} style={styles.productItem}>
                      <View style={styles.productIconContainer}>
                        <Ionicons name="cube-outline" size={24} color="#7C3AED" />
                      </View>
                      <View style={styles.productDetails}>
                        <Text style={styles.productName}>{item.name}</Text>
                        <Text style={styles.productQty}>Quantity: {item.qty}</Text>
                      </View>
                      <Text style={styles.productPrice}>{item.price}</Text>
                    </View>
                  ))}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#E9D5FF',
    marginTop: 4,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  statsWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 28,
    marginBottom: 24,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  statIconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '600',
  },
  searchSection: {
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#1F2937',
    fontWeight: '400',
  },
  filterContainer: {
    marginBottom: 24,
  },
  filterTab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterTabActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  filterTabText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  filterTabTextActive: {
    color: '#fff',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  listTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  listCount: {
    fontSize: 14,
    color: '#7C3AED',
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyIconWrapper: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#7C3AED',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  purchaseCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  warehouseIconContainer: {
    marginRight: 12,
  },
  warehouseIcon: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  purchaseInfo: {
    flex: 1,
  },
  warehouseName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 10,
    letterSpacing: 0.3,
  },
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateTimeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateTimeDivider: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    marginHorizontal: 8,
  },
  dateTimeText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  statusBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cardBody: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 6,
    fontWeight: '500',
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
  },
  infoDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 16,
  },
  amountText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#10B981',
    letterSpacing: -0.5,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 6,
  },
  viewDetailsText: {
    fontSize: 14,
    color: '#7C3AED',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  closeButton: {
    padding: 4,
  },
  modalInfoSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 10,
  },
  modalInfoCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F9FAFB',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modalInfoLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2,
  },
  modalInfoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  productsHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  productsList: {
    maxHeight: 400,
  },
  productItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  productIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 5,
    letterSpacing: 0.2,
  },
  productQty: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  productPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#7C3AED',
    letterSpacing: -0.3,
  },
});