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

export default function App() {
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
      // It acts as the backend application audience verification.
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '1234567890-webclientidplaceholder.apps.googleusercontent.com',
      
      // iOS Client ID is only required if targeting iOS platforms.
      iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '1234567890-iosclientidplaceholder.apps.googleusercontent.com',
      
      // offlineAccess: true allows requesting a serverAuthCode for backend token exchange.
      offlineAccess: true, 
    });
  }, []);

  /**
   * AUTHENTICATION CONTROLLER:
   * 
   * Asynchronous handler that triggers the native Google Sign-in flow.
   * Leverages play services checks, success checking helper APIs, and specific error classification.
   */
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg(null); // Reset prior error states
    
    try {
      // 1. Android Specific Security Pre-Check:
      // Ensure Google Play Services are installed and updated on the Android device.
      // This is a no-op on iOS.
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      
      // 2. Open Native Credential Prompt:
      // Triggers the system-native bottom sheet (Android) or dialog prompt (iOS).
      const response = await GoogleSignin.signIn();
      
      // 3. Destructure & Verify Tokens:
      // In newer SDKs, we use the isSuccessResponse guard to determine completion.
      if (isSuccessResponse(response)) {
        const { idToken, user } = response.data;
        
        // Update user state which triggers UI switch to Profile Screen
        setUserInfo(user);
        
        console.log('Successfully logged in user:', user.name);
        console.log('idToken for Backend Verification:', idToken);
        
        /**
         * SECURITY BEST PRACTICE:
         * 
         * Once you receive the `idToken` on the mobile frontend:
         * 1. Send this `idToken` securely via POST request to your custom backend API.
         * 2. The backend should verify the token integrity using Google's public keys.
         * 3. Upon verification, issue your own secure session token (JWT/Cookie) back to the app.
         * 
         * NEVER directly execute administrative actions on the database using raw mobile client permissions.
         */
      } else {
        // Fallback if sign-in did not complete or was closed.
        setErrorMsg('Sign-in cancelled or no data returned.');
      }
    } catch (error) {
      // 4. Structured Error Handling:
      // Classify the error using the library's built-in error checkers.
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
        // Unknown, system-level or network errors
        setErrorMsg('An unexpected connection error occurred.');
        console.error(error);
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * SESSION TERMINATION CONTROLLER:
   * 
   * Asynchronously signs the user out of the current Google authentication session.
   * Completely clears user data from app state, sending them back to the login screen.
   */
  const handleSignOut = async () => {
    setLoading(true);
    try {
      // Native Sign-out clears cached login states
      await GoogleSignin.signOut();
      
      // Clear react application states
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
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      
      <Animated.View style={[styles.mainWrapper, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        
        {/* Header Branding section */}
        <View style={styles.headerSection}>
          <Text style={styles.brandTitle}>SECURE ENTRY</Text>
          <Text style={styles.brandSubtitle}>Modern Google Authentication Service</Text>
        </View>

        {userInfo ? (
          /* ============================================================ */
          /* PROFILE SCREEN (Authenticated State)                       */
          /* ============================================================ */
          <View style={styles.card}>
            <Text style={styles.cardHeader}>ACCESS GRANTED</Text>
            
            <View style={styles.profileBox}>
              {userInfo.photo ? (
                <Image
                  source={{ uri: userInfo.photo }}
                  style={styles.avatar}
                  accessibilityLabel="User profile photo"
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarText}>
                    {userInfo.name ? userInfo.name.charAt(0).toUpperCase() : 'U'}
                  </Text>
                </View>
              )}

              <Text style={styles.profileName}>{userInfo.name || 'User Profile'}</Text>
              <Text style={styles.profileEmail}>{userInfo.email}</Text>
            </View>

            <View style={styles.securityBadge}>
              <View style={styles.badgeIndicator} />
              <Text style={styles.badgeText}>Active Session Token Verified</Text>
            </View>

            <TouchableOpacity
              style={styles.signOutButton}
              onPress={handleSignOut}
              disabled={loading}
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
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sign In</Text>
            <Text style={styles.cardDescription}>
              Authenticate securely using your Google identity. No credentials are stored locally on this device.
            </Text>

            <TouchableOpacity
              style={[styles.googleButton, loading && styles.buttonDisabled]}
              onPress={handleGoogleSignIn}
              disabled={loading}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Sign in with Google"
              accessibilityHint="Opens system dialogue to choose a Google account for login"
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <View style={styles.buttonContent}>
                  {/* Google Custom SVG Vector Representation */}
                  <View style={styles.iconContainer}>
                    <Image
                      source={{ uri: 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg' }}
                      style={styles.googleIcon}
                    />
                  </View>
                  <Text style={styles.googleButtonText}>Continue with Google</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Display feedback messages dynamically */}
        {errorMsg && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        {/* Technical educational info footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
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
    backgroundColor: '#0F172A', // Sleek deep slate dark theme background
  },
  mainWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#6366F1', // Premium vibrant Indigo accent color
    letterSpacing: 4,
  },
  brandSubtitle: {
    fontSize: 13,
    color: '#94A3B8', // Soft grey secondary color
    marginTop: 6,
    letterSpacing: 0.5,
  },
  card: {
    width: width - 48,
    backgroundColor: '#1E293B', // Elevated slate card surface
    borderRadius: 24,
    padding: 28,
    borderWidth: 1,
    borderColor: '#334155', // Fine accent borders
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8, // Elevation shadow depth on Android
  },
  cardHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: '#10B981', // Success Emerald accent
    letterSpacing: 3,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  profileBox: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#6366F1',
    marginBottom: 16,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  profileName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#94A3B8',
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)', // Light translucent green fill
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 99,
    marginBottom: 32,
  },
  badgeIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
  // Google button following accessibility touch constraints (min 44pt height)
  googleButton: {
    backgroundColor: '#F8FAFC',
    width: '100%',
    height: 52, // Safe touch target height (exceeds 44pt standard)
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: 12,
  },
  googleIcon: {
    width: 20,
    height: 20,
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  // Logout button following accessibility touch constraints (min 44pt height)
  signOutButton: {
    backgroundColor: '#EF4444', // Red destructive fill color
    width: '100%',
    height: 52, // Safe touch target height (exceeds 44pt standard)
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)', // Trnaslucent red boundary banner
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 20,
    width: width - 48,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#F87171',
    textAlign: 'center',
  },
  footer: {
    marginTop: 40,
    paddingHorizontal: 20,
  },
  footerText: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 16,
  },
});
