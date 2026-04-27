import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

WebBrowser.maybeCompleteAuthSession();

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

function getEnvValue(...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = process.env[key];
    if (value) return value;
  }
  return undefined;
}

export async function authenticateWithGoogle(): Promise<GoogleUserInfo> {
  const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  const androidClientId = getEnvValue(
    'EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID_FIND',
    'EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID'
  );
  const iosClientId = getEnvValue(
    'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_FIND',
    'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID'
  );
  const webClientId = getEnvValue(
    'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_FIND',
    'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID',
    'EXPO_PUBLIC_GOOGLE_CLIENT_ID'
  );

  let clientId: string | undefined;
  if (isExpoGo) {
    clientId = webClientId || androidClientId || iosClientId;
  } else {
    clientId = Platform.select({
      android: androidClientId || webClientId,
      ios: iosClientId || webClientId,
      default: webClientId,
    }) as string | undefined;
  }

  const missingPlatformClientId =
    (Platform.OS === 'android' && !androidClientId) ||
    (Platform.OS === 'ios' && !iosClientId);
  // In Expo Go, allow fallback to web client ID.
  // In native/dev/release builds, enforce platform-specific IDs.
  const shouldEnforcePlatformClient = !isExpoGo;
  if (!clientId || (shouldEnforcePlatformClient && missingPlatformClientId)) {
    throw new Error('Missing Google OAuth client ID for this platform.');
  }

  const appScheme = Array.isArray(Constants.expoConfig?.scheme)
    ? Constants.expoConfig?.scheme[0]
    : Constants.expoConfig?.scheme;
  const owner = Constants.expoConfig?.owner;
  const slug = Constants.expoConfig?.slug;
  const projectNameForProxy = owner && slug ? `@${owner}/${slug}` : undefined;
  const redirectUri = isExpoGo
    ? (projectNameForProxy
      ? `https://auth.expo.io/${projectNameForProxy}`
      : AuthSession.makeRedirectUri())
    : AuthSession.makeRedirectUri({ scheme: appScheme || 'find' });

  if (__DEV__) {
    console.log('[GoogleAuth][find] mode:', isExpoGo ? 'expo-go' : 'native/dev-build');
    console.log('[GoogleAuth][find] platform:', Platform.OS);
    console.log('[GoogleAuth][find] projectNameForProxy:', projectNameForProxy);
    console.log('[GoogleAuth][find] redirectUri:', redirectUri);
    console.log('[GoogleAuth][find] usingClientIdPrefix:', clientId.slice(0, 20));
  }

  const request = new AuthSession.AuthRequest({
    clientId,
    scopes: ['openid', 'profile', 'email'],
    responseType: AuthSession.ResponseType.Code,
    redirectUri,
    usePKCE: true,
  });

  const result = await request.promptAsync(discovery as any, { useProxy: isExpoGo } as any);
  if (result.type !== 'success' || !result.params.code) {
    if (result.type === 'cancel') throw new Error('Google sign-in cancelled');
    throw new Error(`Google authentication failed: ${result.type}`);
  }

  const tokenResponse = await fetch(discovery.tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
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
    throw new Error(`Google token exchange failed: ${errorText}`);
  }

  const tokenData = await tokenResponse.json();
  const accessToken = tokenData.access_token;
  if (!accessToken) throw new Error('No access token received from Google');

  const userInfoResponse = await fetch(
    `https://www.googleapis.com/oauth2/v2/userinfo?access_token=${accessToken}`
  );
  if (!userInfoResponse.ok) {
    const errorText = await userInfoResponse.text();
    throw new Error(`Failed to fetch Google user info: ${errorText}`);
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
    accessToken,
    idToken: tokenData.id_token,
  };
}

