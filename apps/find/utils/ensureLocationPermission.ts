import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';

export type EnsureLocationOptions = {
  showAlerts?: boolean;
};

/** ponytail: one OS foreground prompt per app session — Swiggy/Zomato-style on-demand */
let askedForegroundThisSession = false;

export function resetLocationPermissionSessionGuard(): void {
  askedForegroundThisSession = false;
}

/**
 * Ensures location permission and that location services are enabled.
 * Mobile OSes don't allow apps to enable GPS directly; we guide users to settings.
 */
export async function ensureLocationEnabledAndPermissions(
  options?: EnsureLocationOptions,
): Promise<boolean> {
  const showAlerts = options?.showAlerts ?? true;

  try {
    if (Platform.OS === 'web') return true;

    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      if (showAlerts) {
        Alert.alert(
          'Enable Location Services',
          'To show stores and deals near you, please enable location services in your device settings.',
          [
            { text: 'Not now', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => {
                Linking.openSettings().catch(() => { });
              },
            },
          ],
          { cancelable: true },
        );
      }
    }

    const { status: existingStatus } = await Location.getForegroundPermissionsAsync();
    if (existingStatus === 'granted') {
      return true;
    }

    if (askedForegroundThisSession) {
      return false;
    }
    askedForegroundThisSession = true;

    const { status: requestedStatus } = await Location.requestForegroundPermissionsAsync();
    if (requestedStatus !== 'granted') {
      if (showAlerts) {
        Alert.alert(
          'Location Permission Needed',
          'Allow location access when you choose "Use current location" so we can show nearby stores and deals.',
          [{ text: 'OK', style: 'default' }],
          { cancelable: true },
        );
      }
      return false;
    }

    return true;
  } catch (err) {
    if (showAlerts) {
      Alert.alert('Location Error', 'Failed to check location permissions. Please try again.');
    }
    console.warn('[ensureLocationEnabledAndPermissions] Error:', err);
    return false;
  }
}

/** Read permission only — never shows the OS dialog. */
export async function hasForegroundLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  const { status } = await Location.getForegroundPermissionsAsync();
  return status === 'granted';
}
