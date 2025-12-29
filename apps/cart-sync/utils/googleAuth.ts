import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';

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
}

/**
 * Authenticate with Google using expo-auth-session
 * @returns Google user information including email, name, and Google ID
 */
export async function authenticateWithGoogle(): Promise<GoogleUserInfo> {
  try {
    // Get Google Client ID from:
    // 1. Environment variable (EXPO_PUBLIC_GOOGLE_CLIENT_ID) - recommended
    // 2. Fallback to backend config default
    // Note: You can also add it to app.json "extra" section and access via Constants.expoConfig.extra
    const clientId = 
      process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || 
      '121760455325-qhscmk8i4isha2mggiegskg2uptm7673.apps.googleusercontent.com';
    
    // Use app scheme for redirect URI (Google doesn't accept localhost)
    // This will generate: nativeapppoc:// (from app.json scheme)
    const redirectUri = AuthSession.makeRedirectUri({
      scheme: 'nativeapppoc', // Use the scheme from app.json
    });
    
    // Log the redirect URI - you MUST add this EXACT URI to Google Cloud Console
    console.log('=== OAuth Redirect URI ===');
    console.log('Add this EXACT URI to Google Cloud Console:');
    console.log(redirectUri);
    console.log('==========================');

    const request = new AuthSession.AuthRequest({
      clientId,
      scopes: ['openid', 'profile', 'email'],
      responseType: AuthSession.ResponseType.Code, // Use Code flow instead of Token flow
      redirectUri,
      usePKCE: true, // Enable PKCE for security
      extraParams: {},
    });

    const result = await request.promptAsync(discovery);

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
      };
    } else if (result.type === 'cancel') {
      throw new Error('Google authentication was cancelled');
    } else {
      throw new Error(`Google authentication failed: ${result.type}`);
    }
  } catch (error: any) {
    console.error('Google authentication error:', error);
    // Don't throw if user cancelled
    if (error.message && error.message.includes('cancelled')) {
      throw error;
    }
    throw new Error(error.message || 'Failed to authenticate with Google');
  }
}

