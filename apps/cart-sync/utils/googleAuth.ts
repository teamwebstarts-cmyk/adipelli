/**
 * EXPO GO: Native @react-native-google-signin is commented out below.
 * Re-enable when using expo dev client / EAS build (not Expo Go).
 */

// import { Platform } from 'react-native';
// import {
//   GoogleSignin,
//   isErrorWithCode,
//   isSuccessResponse,
//   statusCodes,
// } from '@react-native-google-signin/google-signin';

export interface GoogleUserInfo {
  email: string;
  name: string;
  id: string;
  picture?: string;
  accessToken?: string;
  idToken?: string;
}

// function getEnvValue(...keys: string[]): string | undefined {
//   for (const key of keys) {
//     const value = process.env[key];
//     if (value) return value;
//   }
//   return undefined;
// }

// const DEFAULT_WEB_CLIENT_ID =
//   '237635410193-fa59neerhkjrldj0v3l22jd79fkl2o3v.apps.googleusercontent.com';
// const DEFAULT_IOS_CLIENT_ID =
//   '237635410193-mdduolsvg1gaou0gv8or2c430qpe44ca.apps.googleusercontent.com';

// let isConfigured = false;

/** Expo Go stub — uncomment native implementation below for dev builds. */
export function configureGoogleSignIn(): void {
  return;
}

/** Expo Go stub — uncomment native implementation below for dev builds. */
export async function authenticateWithGoogle(): Promise<GoogleUserInfo> {
  throw new Error(
    'Google Sign-In is disabled while using Expo Go. Use email/password or a development build.',
  );
}

/** Expo Go stub — uncomment native implementation below for dev builds. */
export async function signOutFromGoogle(): Promise<void> {
  return;
}

// /**
//  * Configure native Google Sign-In once at app startup (see App.tsx).
//  * Mirrors mobile-auth: webClientId is required on Android and iOS.
//  */
// export function configureGoogleSignIn(): void {
//   if (isConfigured) return;
//
//   const webClientId = getEnvValue(
//     'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID_CARTSYNC',
//     'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID',
//   ) ?? DEFAULT_WEB_CLIENT_ID;
//
//   const iosClientId = getEnvValue(
//     'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID_CARTSYNC',
//     'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID',
//   ) ?? DEFAULT_IOS_CLIENT_ID;
//
//   GoogleSignin.configure({
//     webClientId,
//     iosClientId: Platform.OS === 'ios' ? iosClientId : undefined,
//     offlineAccess: true,
//   });
//
//   isConfigured = true;
// }
//
// /**
//  * Native Google Sign-In (same flow as mobile-auth).
//  * Returns user profile + idToken for backend verification.
//  */
// export async function authenticateWithGoogle(): Promise<GoogleUserInfo> {
//   configureGoogleSignIn();
//
//   try {
//     if (Platform.OS === 'android') {
//       await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
//     }
//
//     const response = await GoogleSignin.signIn();
//
//     if (!isSuccessResponse(response)) {
//       throw new Error('Google sign-in cancelled');
//     }
//
//     const { idToken, user } = response.data;
//
//     if (!idToken) {
//       throw new Error('No ID token received from Google');
//     }
//
//     if (!user.email || !user.id) {
//       throw new Error('Invalid user information from Google');
//     }
//
//     return {
//       email: user.email,
//       name: user.name ?? user.email.split('@')[0],
//       id: user.id,
//       picture: user.photo ?? undefined,
//       idToken,
//     };
//   } catch (error: unknown) {
//     if (isErrorWithCode(error)) {
//       switch (error.code) {
//         case statusCodes.SIGN_IN_CANCELLED:
//           throw new Error('Google sign-in cancelled');
//         case statusCodes.IN_PROGRESS:
//           throw new Error('Google sign-in is already in progress. Please wait.');
//         case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
//           throw new Error('Google Play Services are not available on this device.');
//         default:
//           throw new Error(error.message || 'Failed to authenticate with Google');
//       }
//     }
//
//     if (error instanceof Error) {
//       throw error;
//     }
//
//     throw new Error('Failed to authenticate with Google');
//   }
// }
//
// /** Optional: clear native Google session on logout. */
// export async function signOutFromGoogle(): Promise<void> {
//   configureGoogleSignIn();
//   try {
//     await GoogleSignin.signOut();
//   } catch {
//     // Ignore — user may not have signed in with Google
//   }
// }
