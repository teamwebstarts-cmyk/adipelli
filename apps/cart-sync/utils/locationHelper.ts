import * as Location from 'expo-location';
import Alert from './figmaAlert';

let hasWarnedNoPermission = false;
let hasWarnedGeocodingError = false;

export const resetLocationWarnings = () => {
  hasWarnedNoPermission = false;
  hasWarnedGeocodingError = false;
};

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface AddressComponents {
  street?: string;
  streetNumber?: string;
  city?: string;
  region?: string; // State/Province
  postalCode?: string; // Zip code
  country?: string;
  fullAddress?: string;
}

/**
 * Get current location using device GPS
 */
export const getCurrentLocation = async (): Promise<LocationData | null> => {
  try {
    // Request location permissions
    const { status } = await Location.requestForegroundPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert(
        'Permission Denied',
        'Location permission is required to set your store location. Please enable it in your device settings.'
      );
      return null;
    }

    // Try to get last known position first for speed
    try {
      const lastKnown = await Location.getLastKnownPositionAsync();
      if (lastKnown && lastKnown.timestamp) {
        // If the location is less than 5 minutes old, use it
        const age = Date.now() - lastKnown.timestamp;
        if (age < 5 * 60 * 1000) {
          return {
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
          };
        }
      }
    } catch (e) {
      console.warn("Failed to get last known position", e);
    }

    // Fallback to getting current position with a timeout (10 seconds)
    const locationPromise = Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Location request timed out")), 10000);
    });
    
    const location = await Promise.race([locationPromise, timeoutPromise]);

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };
  } catch (error: any) {
    console.error('Error getting location:', error);
    Alert.alert('Error', 'Failed to get your location. Please try again.');
    return null;
  }
};

/**
 * Reverse geocode coordinates to get address
 */
export const reverseGeocode = async (
  latitude: number,
  longitude: number
): Promise<string | null> => {
  try {
    let { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted' && !hasWarnedNoPermission) {
      const permissionResult = await Location.requestForegroundPermissionsAsync();
      status = permissionResult.status;
      if (status !== 'granted') {
        hasWarnedNoPermission = true;
        Alert.alert(
          'Location Access Disabled',
          'Location permission is required to automatically resolve coordinates to an address. You can still search for your address manually.'
        );
      }
    }

    if (status !== 'granted') {
      return null;
    }

    const addresses = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });

    if (addresses && addresses.length > 0) {
      const addr = addresses[0];
      const parts = [];
      
      if (addr.street) parts.push(addr.street);
      if (addr.streetNumber) parts.push(addr.streetNumber);
      if (addr.city) parts.push(addr.city);
      if (addr.region) parts.push(addr.region);
      if (addr.postalCode) parts.push(addr.postalCode);
      if (addr.country) parts.push(addr.country);

      return parts.join(', ') || null;
    }

    return null;
  } catch (error: any) {
    console.warn('Error reverse geocoding:', error);
    if (!hasWarnedGeocodingError) {
      hasWarnedGeocodingError = true;
      Alert.alert(
        'Address Search Failed',
        'Could not fetch the address for this location. Please check your network or enter the address manually.'
      );
    }
    return null;
  }
};

/**
 * Reverse geocode coordinates to get structured address components
 */
export const reverseGeocodeStructured = async (
  latitude: number,
  longitude: number
): Promise<AddressComponents | null> => {
  try {
    let { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted' && !hasWarnedNoPermission) {
      const permissionResult = await Location.requestForegroundPermissionsAsync();
      status = permissionResult.status;
      if (status !== 'granted') {
        hasWarnedNoPermission = true;
        Alert.alert(
          'Location Access Disabled',
          'Location permission is required to automatically resolve coordinates to an address. You can still search for your address manually.'
        );
      }
    }

    if (status !== 'granted') {
      return null;
    }

    const addresses = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });

    if (addresses && addresses.length > 0) {
      const addr = addresses[0];
      
      // Build address line 1 from street and street number
      const addressLine1Parts = [];
      if (addr.streetNumber) addressLine1Parts.push(addr.streetNumber);
      if (addr.street) addressLine1Parts.push(addr.street);
      const addressLine1 = addressLine1Parts.join(' ');

      return {
        street: addr.street,
        streetNumber: addr.streetNumber,
        city: addr.city,
        region: addr.region, // State/Province
        postalCode: addr.postalCode, // Zip code
        country: addr.country,
        fullAddress: [
          addressLine1,
          addr.city,
          addr.region,
          addr.postalCode,
          addr.country
        ].filter(Boolean).join(', '),
      };
    }

    return null;
  } catch (error: any) {
    console.warn('Error reverse geocoding:', error);
    if (!hasWarnedGeocodingError) {
      hasWarnedGeocodingError = true;
      Alert.alert(
        'Address Search Failed',
        'Could not fetch the address for this location. Please check your network or enter the address manually.'
      );
    }
    return null;
  }
};

/**
 * Geocode address to get coordinates
 */
export const geocodeAddress = async (address: string): Promise<LocationData | null> => {
  try {
    const results = await geocodeAddressSuggestions(address, 1);

    if (results && results.length > 0) {
      const result = results[0];
      return {
        latitude: result.latitude,
        longitude: result.longitude,
        address: result.address,
      };
    }

    Alert.alert('Not Found', 'Could not find the address. Please try a more specific address.');
    return null;
  } catch (error: any) {
    console.error('Error geocoding address:', error);
    Alert.alert('Error', 'Failed to find the address. Please try again.');
    return null;
  }
};

export interface GeocodeSuggestion extends LocationData {
  address: string;
}

/**
 * Geocode address and return multiple suggestions (with permissions handled).
 */
export const geocodeAddressSuggestions = async (
  address: string,
  limit: number = 5
): Promise<GeocodeSuggestion[]> => {
  try {
    const trimmed = (address || '').trim();
    if (!trimmed) return [];

    // Ensure we have permission before calling geocode APIs
    let { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') {
      const requestResult = await Location.requestForegroundPermissionsAsync();
      status = requestResult.status;
    }

    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Location permission is required to search for addresses. Please enable it in your device settings.',
      );
      return [];
    }

    const results = await Location.geocodeAsync(trimmed);

    if (!results || results.length === 0) {
      return [];
    }

    return results.slice(0, limit).map((result) => ({
      latitude: result.latitude,
      longitude: result.longitude,
      address: trimmed,
    }));
  } catch (error: any) {
    console.error('Error getting geocode suggestions:', error);
    return [];
  }
};

