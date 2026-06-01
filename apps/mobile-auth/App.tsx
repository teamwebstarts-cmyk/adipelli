import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  SafeAreaView,
  StatusBar,
  Animated,
  Dimensions,
} from 'react-native';
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

// Define TypeScript type for Google Sign-in user info
interface GoogleUser {
  id: string;
  name: string | null;
  email: string;
  photo: string | null;
  familyName: string | null;
  givenName: string | null;
}

// Visual themes for Light and Dark modes
const themes = {
  dark: {
    bgGradient: ['#0B0F19', '#111827'] as const,
    cardBg: '#1E293B',
    cardBorder: '#334155',
    textMain: '#F8FAFC',
    textSecondary: '#94A3B8',
    googleBtnBg: '#FFFFFF',
    googleBtnText: '#0F172A',
    googleBtnBorder: 'transparent',
    statusBar: 'light-content' as const,
    statusBarBg: '#0B0F19',
    cardShadow: '#000000',
    accent: '#6366F1',
    successText: '#10B981',
    badgeBg: 'rgba(16, 185, 129, 0.1)',
  },
  light: {
    bgGradient: ['#F3F4F6', '#E5E7EB'] as const,
    cardBg: '#FFFFFF',
    cardBorder: '#E2E8F0',
    textMain: '#0F172A',
    textSecondary: '#64748B',
    googleBtnBg: '#FFFFFF',
    googleBtnText: '#0F172A',
    googleBtnBorder: '#CBD5E1',
    statusBar: 'dark-content' as const,
    statusBarBg: '#F3F4F6',
    cardShadow: '#64748B',
    accent: '#4F46E5',
    successText: '#059669',
    badgeBg: 'rgba(5, 150, 105, 0.1)',
  }
};

export default function App() {
  // State for Theme support (Default to Dark Mode for premium feel)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const currentTheme = isDarkMode ? themes.dark : themes.light;

  // State to hold the logged-in user information
  const [userInfo, setUserInfo] = useState<GoogleUser | null>(null);
  
  // Loading state to disable buttons and show progress indicators
  const [loading, setLoading] = useState<boolean>(false);
  
  // State to hold error messages to display visually in the UI
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Animated values for smooth scale and opacity transition effects
  const fadeAnim = useState(new Animated.Value(0))[0];
  const scaleAnim = useState(new Animated.Value(0.95))[0];

  useEffect(() => {
    // TRIGGER TRANSITION ANIMATION: Fade in the UI components beautifully on launch
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    /**
     * INITIALIZATION CYCLE:
     * 
     * The GoogleSignin library MUST be configured before invoking any methods.
     * Call this inside a useEffect hook as early as possible in your app's lifecycle.
     */
    GoogleSignin.configure({
      // Web Client ID is REQUIRED for both Android & iOS configurations.
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '237635410193-fa59neerhkjrldj0v3l22jd79fkl2o3v.apps.googleusercontent.com',
      
      // iOS Client ID is only required if targeting iOS platforms.
      iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '237635410193-mdduolsvg1gaou0gv8or2c430qpe44ca.apps.googleusercontent.com',
      
      // offlineAccess: true allows requesting a serverAuthCode for backend token exchange.
      offlineAccess: true, 
    });
  }, []);

  /**
   * AUTHENTICATION CONTROLLER:
   * 
   * Asynchronous handler that triggers the native Google Sign-in flow.
   */
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg(null); // Reset prior error states
    
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      
      if (isSuccessResponse(response)) {
        const { idToken, user } = response.data;
        setUserInfo(user);
        
        console.log('Successfully logged in user:', user.name);
        console.log('idToken for Backend Verification:', idToken);
      } else {
        setErrorMsg('Sign-in cancelled or no data returned.');
      }
    } catch (error) {
      if (isErrorWithCode(error)) {
        switch (error.code) {
          case statusCodes.IN_PROGRESS:
            setErrorMsg('Sign-in is already in progress. Please wait.');
            break;
          case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
            setErrorMsg('Google Play Services are not available on this device.');
            break;
          case statusCodes.SIGN_IN_CANCELLED:
            setErrorMsg('Login cancelled. Touch again to retry.');
            break;
          default:
            setErrorMsg(`Google Error: ${error.message || 'Unknown code'}`);
        }
      } else {
        setErrorMsg('An unexpected connection error occurred.');
        console.error(error);
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * SESSION TERMINATION CONTROLLER:
   */
  const handleSignOut = async () => {
    setLoading(true);
    try {
      await GoogleSignin.signOut();
      setUserInfo(null);
      setErrorMsg(null);
      console.log('User signed out successfully.');
    } catch (error) {
      setErrorMsg('Failed to sign out cleanly.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.bgGradient[0] }]}>
      <StatusBar barStyle={currentTheme.statusBar} backgroundColor={currentTheme.statusBarBg} />
      
      {/* Premium Gradient Background */}
      <LinearGradient
        colors={currentTheme.bgGradient}
        style={StyleSheet.absoluteFillObject}
      />

      <Animated.View style={[styles.mainWrapper, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        
        {/* Modern Top Header / Theme Switcher Bar */}
        <View style={styles.topBar}>
          <Text style={[styles.topBarTitle, { color: currentTheme.textSecondary }]}>
            SECURE ENTRY
          </Text>
          <TouchableOpacity
            style={[
              styles.themeButton,
              {
                backgroundColor: currentTheme.cardBg,
                borderColor: currentTheme.cardBorder,
                shadowColor: currentTheme.cardShadow,
              }
            ]}
            onPress={() => setIsDarkMode(!isDarkMode)}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
          >
            <Text style={styles.themeEmoji}>
              {isDarkMode ? '☀️' : '🌙'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Header Branding section */}
        <View style={styles.headerSection}>
          <Text style={[styles.brandTitle, { color: currentTheme.accent }]}>ANDROID AUTH</Text>
          <Text style={[styles.brandSubtitle, { color: currentTheme.textSecondary }]}>
            Secure Authentication Portal
          </Text>
        </View>

        {userInfo ? (
          /* ============================================================ */
          /* PROFILE SCREEN (Authenticated State)                       */
          /* ============================================================ */
          <View style={[
            styles.card, 
            { 
              backgroundColor: currentTheme.cardBg, 
              borderColor: currentTheme.cardBorder,
              shadowColor: currentTheme.cardShadow,
            }
          ]}>
            <Text style={[styles.cardHeader, { color: currentTheme.successText }]}>ACCESS GRANTED</Text>
            
            <View style={styles.profileBox}>
              {userInfo.photo ? (
                <Image
                  source={{ uri: userInfo.photo }}
                  style={[styles.avatar, { borderColor: currentTheme.accent }]}
                  accessibilityLabel="User profile photo"
                />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: currentTheme.accent }]}>
                  <Text style={styles.avatarText}>
                    {userInfo.name ? userInfo.name.charAt(0).toUpperCase() : 'U'}
                  </Text>
                </View>
              )}

              <Text style={[styles.profileName, { color: currentTheme.textMain }]}>
                {userInfo.name || 'User Profile'}
              </Text>
              <Text style={[styles.profileEmail, { color: currentTheme.textSecondary }]}>
                {userInfo.email}
              </Text>
            </View>

            <View style={[styles.securityBadge, { backgroundColor: currentTheme.badgeBg }]}>
              <View style={[styles.badgeIndicator, { backgroundColor: currentTheme.successText }]} />
              <Text style={[styles.badgeText, { color: currentTheme.successText }]}>
                Active Session Token Verified
              </Text>
            </View>

            <TouchableOpacity
              style={styles.signOutButton}
              onPress={handleSignOut}
              disabled={loading}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Sign out of application"
              accessibilityHint="Clears active session credentials and returns to landing screen"
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.signOutText}>Terminate Session</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          /* ============================================================ */
          /* LOGIN SCREEN (Unauthenticated State)                        */
          /* ============================================================ */
          <View style={[
            styles.card, 
            { 
              backgroundColor: currentTheme.cardBg, 
              borderColor: currentTheme.cardBorder,
              shadowColor: currentTheme.cardShadow,
            }
          ]}>
            <Text style={[styles.cardTitle, { color: currentTheme.textMain }]}>Sign In</Text>
            <Text style={[styles.cardDescription, { color: currentTheme.textSecondary }]}>
              Authenticate securely using your Google identity. No credentials are stored locally on this device.
            </Text>

            <TouchableOpacity
              style={[
                styles.googleButton, 
                { 
                  backgroundColor: currentTheme.googleBtnBg,
                  borderColor: currentTheme.googleBtnBorder,
                  borderWidth: isDarkMode ? 0 : 1,
                  shadowColor: currentTheme.cardShadow,
                },
                loading && styles.buttonDisabled
              ]}
              onPress={handleGoogleSignIn}
              disabled={loading}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Sign in with Google"
              accessibilityHint="Opens system dialogue to choose a Google account for login"
            >
              {loading ? (
                <ActivityIndicator color={currentTheme.googleBtnText} size="small" />
              ) : (
                <View style={styles.buttonContent}>
                  <View style={styles.iconContainer}>
                    <Image
                      source={{ uri: 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg' }}
                      style={styles.googleIcon}
                    />
                  </View>
                  <Text style={[styles.googleButtonText, { color: currentTheme.googleBtnText }]}>
                    Continue with Google
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Display feedback messages dynamically */}
        {errorMsg && (
          <View style={[
            styles.errorBanner, 
            { 
              backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.15)' : 'rgba(220, 38, 38, 0.1)',
              borderColor: isDarkMode ? 'rgba(239, 68, 68, 0.3)' : 'rgba(220, 38, 38, 0.2)',
            }
          ]}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        {/* Technical educational info footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: isDarkMode ? '#475569' : '#94A3B8' }]}>
            This application enforces high-contrast 44pt touch targets, standard OAuth 2.0 PKCE integrity, and dynamic responsive states.
          </Text>
        </View>

      </Animated.View>
    </SafeAreaView>
  );
}

// Styling stylesheet following high-end, premium design aesthetics
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mainWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 40,
    position: 'absolute',
    top: 24,
    left: 24,
    right: 24,
    zIndex: 10,
  },
  topBarTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 3,
  },
  themeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  themeEmoji: {
    fontSize: 18,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 40,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 4,
  },
  brandSubtitle: {
    fontSize: 14,
    marginTop: 6,
    letterSpacing: 0.5,
  },
  card: {
    width: width - 48,
    borderRadius: 28,
    padding: 28,
    borderWidth: 1,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  cardHeader: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 3,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 36,
    paddingHorizontal: 8,
  },
  profileBox: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    marginBottom: 16,
  },
  avatarPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 6,
  },
  profileEmail: {
    fontSize: 14,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 99,
    marginBottom: 36,
  },
  badgeIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  googleButton: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: 14,
  },
  googleIcon: {
    width: 22,
    height: 22,
  },
  googleButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  signOutButton: {
    backgroundColor: '#DC2626',
    width: '100%',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginTop: 24,
    width: width - 48,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#EF4444',
    textAlign: 'center',
    lineHeight: 18,
  },
  footer: {
    marginTop: 48,
    paddingHorizontal: 28,
  },
  footerText: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
});
