import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';

export type EnsureLocationOptions = {
  showAlerts?: boolean;
};

/**
 * Ensures location permission and that location services are enabled.
 * Mobile OSes don't allow apps to enable GPS directly; we guide users to settings.
 */
export async function ensureLocationEnabledAndPermissions(
  options?: EnsureLocationOptions
): Promise<boolean> {
  const showAlerts = options?.showAlerts ?? true;

  try {
    if (Platform.OS === 'web') return true;

    // 1) Check whether device location services are enabled.
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      if (showAlerts) {
        Alert.alert(
          'Enable Location Services',
          'To auto-detect your location and show nearby results, please enable location services in your device settings.',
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
      // Continue; permission may already be granted.
    }

    // 2) Foreground location permission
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

