import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

// Complete the auth session for web browsers
WebBrowser.maybeCompleteAuthSession();

// Google OAuth configuration
const discovery = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
  revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
};

export interface GoogleUserInfo {
  email: string;
  name: string;
  id: string;
  picture?: string;
  accessToken?: string;
  idToken?: string;
}

/**
 * Authenticate with Google using expo-auth-session
 * @returns Google user information including email, name, and Google ID
 */
import Constants, { ExecutionEnvironment } from 'expo-constants';

function getEnvValue(...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = process.env[key];
    if (value) return value;
  }
  return undefined;
}

export async function authenticateWithGoogle(): Promise<GoogleUserInfo> {
  try {
    // Check if running in Expo Go
    const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

    // Get Google Client ID based on platform
    // For native apps (Android/iOS), you MUST use the respective Client IDs from Google Console
    // For Expo Go, you are limited to Web Client ID with proxy (deprecated) or limited functionality
    const androidClientId = getEnvValue(
      'EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_CARTSYNC',
      'EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID'
    );
    const iosClientId = getEnvValue(
      'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_CARTSYNC',
      'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID'
    );
    const webClientId = getEnvValue(
      'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_CARTSYNC',
      'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID',
      'EXPO_PUBLIC_GOOGLE_CLIENT_ID'
    );

    // Select the correct ID based on platform
    // Force Web Client ID if in Expo Go, as Native IDs don't work with exp:// scheme
    let clientId: string | undefined;

    if (isExpoGo) {
      clientId = webClientId || androidClientId || iosClientId;
      console.log('NOTICE: Running in Expo Go. Forcing Web Client ID.');
    } else {
      clientId = Platform.select({
        android: androidClientId || webClientId,
        ios: iosClientId || webClientId,
        default: webClientId,
      });
    }

    const missingPlatformClientId =
      (Platform.OS === 'android' && !androidClientId) ||
      (Platform.OS === 'ios' && !iosClientId);
    if (!clientId || missingPlatformClientId) {
      throw new Error('No Google Client ID configured for this platform.');
    }

    // Use app scheme for redirect URI (Google doesn't accept localhost)
    // This will generate: nativeapppoc:// (from app.json scheme)
    let redirectUri: string;

    if (isExpoGo) {
      // Use Expo Auth Proxy for Expo Go
      // We explicitly define this to match what you added in Google Console
      // This solves the "Access Blocked" error by being exact match
      redirectUri = AuthSession.makeRedirectUri({ useProxy: true });
      console.log('Using Expo Auth Proxy URI (Explicit):', redirectUri);

      // Debug helper
      const defaultRedirect = AuthSession.makeRedirectUri();
      console.log('Debug: Default makeRedirectUri() would be:', defaultRedirect);
    } else {
      redirectUri = AuthSession.makeRedirectUri({
        scheme: Constants.expoConfig?.scheme || 'Cart-Sync',
      });
    }

    console.log('=== OAuth Configuration (Updated) ===');
    console.log('Mode:', isExpoGo ? 'Expo Go' : 'Development Build/Native');
    console.log('Client ID:', clientId);
    console.log('Redirect URI:', redirectUri);
    if (isExpoGo) {
      console.log('IMPORTANT: Verify this Redirect URI is added to your Google Web Client ID authorized redirects.');
    }
    console.log('=====================================');

    const request = new AuthSession.AuthRequest({
      clientId,
      scopes: ['openid', 'profile', 'email'],
      responseType: AuthSession.ResponseType.Code,
      redirectUri,
      usePKCE: true,
      extraParams: {},
    });

    const authUrl = await request.makeAuthUrlAsync(discovery as any);
    console.log('=== Generated Auth URL ===');
    console.log(authUrl);
    console.log('==========================');

    const result = await request.promptAsync(discovery, {
      useProxy: isExpoGo
    } as any);

    if (result.type === 'success' && result.params.code) {
      // Exchange authorization code for access token
      const tokenResponse = await fetch(discovery.tokenEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: clientId,
          code: result.params.code,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
          code_verifier: request.codeVerifier || '',
        }).toString(),
      });

      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        console.error('Token exchange error:', errorText);
        throw new Error('Failed to exchange authorization code for access token');
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      if (!accessToken) {
        throw new Error('No access token received from Google');
      }

      // Get user info from Google
      const userInfoResponse = await fetch(
        `https://www.googleapis.com/oauth2/v2/userinfo?access_token=${accessToken}`
      );

      if (!userInfoResponse.ok) {
        const errorText = await userInfoResponse.text();
        console.error('Google userinfo error:', errorText);
        throw new Error('Failed to fetch user information from Google');
      }

      const userInfo = await userInfoResponse.json();

      if (!userInfo.email || !userInfo.id) {
        throw new Error('Invalid user information from Google');
      }

      return {
        email: userInfo.email,
        name: userInfo.name || userInfo.email.split('@')[0],
        id: userInfo.id,
        picture: userInfo.picture,
        accessToken: accessToken,
        idToken: tokenData.id_token, // Return the ID token for backend verification
      };
    } else if (result.type === 'cancel') {
      throw new Error('Google sign-in cancelled');
    } else if (result.type === 'dismiss') {
      console.log('Auth result type: dismiss');
      throw new Error(`Google sign-in dismissed. If you not close the browser, verify your Redirect URI (${redirectUri}) is authorized in Google Cloud Console.`);
    } else {
      throw new Error(`Google authentication failed: ${result.type}`);
    }
  } catch (error: any) {
    console.error('Google authentication error:', error);
    // Don't throw if user cancelled
    if (error.message && (error.message.includes('cancelled') || error.message.includes('dismissed'))) {
      throw error;
    }
    throw new Error(error.message || 'Failed to authenticate with Google');
  }
}

