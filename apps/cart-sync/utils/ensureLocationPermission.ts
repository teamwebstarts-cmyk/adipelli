import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';
import Alert from './figmaAlert';

export type EnsureLocationOptions = {
  /**
   * Show UI if location services are disabled and/or permission is denied.
   * Keep it true for login prompts.
   */
  showAlerts?: boolean;
};

/**
 * Ensures:
 * 1) Location permission (foreground) is granted.
 * 2) Location services (GPS) are enabled on the device.
 *
 * Note: Mobile OSes don't allow apps to "turn on" location services directly.
 * We show a dialog and open the device settings so users can enable it.
 */
export async function ensureLocationEnabledAndPermissions(
  options?: EnsureLocationOptions
): Promise<boolean> {
  const showAlerts = options?.showAlerts ?? true;

  try {
    if (Platform.OS === 'web') return true;

    // 1) Check whether device location services are enabled.
    // If disabled, user must enable it via OS settings.
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      if (showAlerts) {
        Alert.alert(
          'Enable Location Services',
          'To auto-detect your location, please enable location services in your device settings.',
          [
            { text: 'Not now', style: 'cancel' },
            {
              text: 'Enable',
              onPress: () => {
                Linking.openSettings().catch(() => {
                  // ignore
                });
              },
            },
          ],
          { cancelable: true }
        );
      }
      // Still continue to request permission; if user enables services later,
      // other screens can immediately detect location.
    }

    // 2) Check/request foreground permission.
    const { status: existingStatus } = await Location.getForegroundPermissionsAsync();
    if (existingStatus !== 'granted') {
      const { status: requestedStatus } = await Location.requestForegroundPermissionsAsync();
      if (requestedStatus !== 'granted') {
        if (showAlerts) {
          Alert.alert(
            'Location Permission Needed',
            'Allow location access so the app can auto-detect your location.',
            [{ text: 'OK', style: 'default' }],
            { cancelable: true }
          );
        }
        return false;
      }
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

