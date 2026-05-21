import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  StatusBar,
  TextInput,
  Keyboard,
  ScrollView,
} from 'react-native';
import Alert from '../utils/figmaAlert';
import MapView, { Marker, PROVIDER_GOOGLE, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import { MapPin, Search, Navigation, ArrowLeft } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getCurrentLocation, reverseGeocode, geocodeAddress } from '../utils/locationHelper';
import { locationService, LocationSuggestion } from '../services/location';

interface LocationPickerProps {
  visible: boolean;
  initialLatitude?: number;
  initialLongitude?: number;
  onSelect: (latitude: number, longitude: number, address?: string) => void;
  onClose: () => void;
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  visible,
  initialLatitude,
  initialLongitude,
  onSelect,
  onClose,
}) => {
  const [selectedLocation, setSelectedLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(
    initialLatitude && initialLongitude
      ? { latitude: initialLatitude, longitude: initialLongitude }
      : null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [address, setAddress] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const mapRef = useRef<MapView | null>(null);

  // Default location (US center)
  const defaultLatitude = 39.8283;
  const defaultLongitude = -98.5795;

  // Initialize region
  const [region, setRegion] = useState<Region>({
    latitude: initialLatitude || defaultLatitude,
    longitude: initialLongitude || defaultLongitude,
    latitudeDelta: 0.015,
    longitudeDelta: 0.0121,
  });

  // Update region when initial location changes
  useEffect(() => {
    if (visible && initialLatitude && initialLongitude) {
      const newRegion: Region = {
        latitude: initialLatitude,
        longitude: initialLongitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.0121,
      };
      setRegion(newRegion);
      setSelectedLocation({ latitude: initialLatitude, longitude: initialLongitude });
      
      // Animate map to initial location
      if (mapRef.current) {
        mapRef.current.animateToRegion(newRegion, 500);
      }
    }
  }, [visible, initialLatitude, initialLongitude]);

  // Get address when location changes
  useEffect(() => {
    if (selectedLocation) {
      const fetchAddress = async () => {
        try {
          const addr = await reverseGeocode(selectedLocation.latitude, selectedLocation.longitude);
          setAddress(addr || '');
        } catch (error) {
          console.error('Error getting address:', error);
        }
      };
      fetchAddress();
    }
  }, [selectedLocation]);

  const handleMapPress = async (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setSelectedLocation({ latitude, longitude });
    
    // Update region to center on selected location
    const newRegion: Region = {
      latitude,
      longitude,
      latitudeDelta: region.latitudeDelta,
      longitudeDelta: region.longitudeDelta,
    };
    setRegion(newRegion);
    
    // Get address for selected location
    setIsLoading(true);
    try {
      const addr = await reverseGeocode(latitude, longitude);
      setAddress(addr || '');
    } catch (error) {
      console.error('Error getting address:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkerDragEnd = async (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setSelectedLocation({ latitude, longitude });
    
    // Get address for dragged location
    setIsLoading(true);
    try {
      const addr = await reverseGeocode(latitude, longitude);
      setAddress(addr || '');
    } catch (error) {
      console.error('Error getting address:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchAddress = async () => {
    const query = searchQuery.trim();
    if (!query) return;
    Keyboard.dismiss();
    setIsSearching(true);
    try {
      const location = await geocodeAddress(query);
      if (location) {
        const newRegion: Region = {
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.0121,
        };
        setRegion(newRegion);
        setSelectedLocation({ latitude: location.latitude, longitude: location.longitude });
        if (mapRef.current) {
          mapRef.current.animateToRegion(newRegion, 500);
        }
        const addr = await reverseGeocode(location.latitude, location.longitude);
        setAddress(addr || '');
      }
    } catch (error) {
      console.error('Error searching address:', error);
    } finally {
      setIsSearching(false);
    }
  };

  // Fetch suggestions from backend (Google Places via /location/autocomplete) as user types (debounced).
  useEffect(() => {
    const query = searchQuery.trim();
    if (!query || query.length < 3) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    const timeout = setTimeout(async () => {
      setIsLoadingSuggestions(true);
      try {
        const results = await locationService.searchOnce(query);
        if (!cancelled) {
          setSuggestions(results);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSuggestions(false);
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [searchQuery]);

  const handleSelectSuggestion = async (s: LocationSuggestion) => {
    setSearchQuery(s.description);
    setSuggestions([]);
    try {
      const details = await locationService.fetchPlaceDetailsOnce(s.placeId);
      if (!details) return;
      const newRegion: Region = {
        latitude: details.lat,
        longitude: details.lng,
        latitudeDelta: 0.015,
        longitudeDelta: 0.0121,
      };
      setRegion(newRegion);
      setSelectedLocation({ latitude: details.lat, longitude: details.lng });
      if (mapRef.current) {
        mapRef.current.animateToRegion(newRegion, 500);
      }
      setAddress(details.formattedAddress || s.description);
    } catch (err) {
      console.error("Error selecting suggestion:", err);
    }
  };

  const handleUseCurrentLocation = async () => {
    setIsLoading(true);
    try {
      const location = await getCurrentLocation();
      if (location) {
        const newRegion: Region = {
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.0121,
        };
        setRegion(newRegion);
        setSelectedLocation({ latitude: location.latitude, longitude: location.longitude });
        
        // Animate map to current location
        if (mapRef.current) {
          mapRef.current.animateToRegion(newRegion, 1000);
        }
        
        const addr = await reverseGeocode(location.latitude, location.longitude);
        setAddress(addr || '');
      }
    } catch (error) {
      console.error('Error getting current location:', error);
      Alert.alert('Error', 'Failed to get your current location. Please check location permissions.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = () => {
    if (selectedLocation) {
      onSelect(selectedLocation.latitude, selectedLocation.longitude, address || undefined);
      onClose();
    } else {
      Alert.alert('No Location Selected', 'Please tap on the map to select a location.');
    }
  };

  const handleRegionChangeComplete = (newRegion: Region) => {
    setRegion(newRegion);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#166534" />
        <View style={styles.headerBg}>
          {/* Decorative Pattern Circles */}
          <View style={styles.headerPattern}>
            <View style={[styles.headerCircle, { top: -50, right: -30 }]} />
            <View style={[styles.headerCircle, { top: 100, left: -40 }]} />
            <View style={[styles.headerCircle, { bottom: -20, right: 50, width: 80, height: 80 }]} />
          </View>
          <View style={styles.headerContent}>
            <TouchableOpacity style={styles.backBtn} onPress={onClose}>
              <ArrowLeft size={22} color="#fff" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Select Location</Text>
            </View>
            <View style={styles.headerRight}>
              <View style={{ width: 44 }} />
            </View>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.searchInputRow}>
            <Search size={20} color="#6B7280" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for an address or place..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearchAddress}
              returnKeyType="search"
            />
            <TouchableOpacity
              style={styles.searchButton}
              onPress={handleSearchAddress}
              disabled={isSearching || !searchQuery.trim()}
            >
              {isSearching ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.searchButtonText}>Search</Text>
              )}
            </TouchableOpacity>
          </View>
          {(suggestions.length > 0 || isLoadingSuggestions) && (
            <View style={styles.suggestionsContainer}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
              >
                {isLoadingSuggestions && suggestions.length === 0 ? (
                  <View style={styles.suggestionItem}>
                    <ActivityIndicator size="small" color="#6B7280" />
                    <Text style={styles.suggestionText}>Searching...</Text>
                  </View>
                ) : (
                  suggestions.map((s, index) => (
                    <TouchableOpacity
                      key={`${s.placeId}-${index}`}
                      style={styles.suggestionItem}
                      onPress={() => handleSelectSuggestion(s)}
                      activeOpacity={0.7}
                    >
                      <MapPin size={16} color="#4B5563" style={styles.suggestionIcon} />
                      <Text style={styles.suggestionText} numberOfLines={2}>
                        {s.description}
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>
          )}
        </View>

        <View style={styles.mapContainer}>
          <MapView
            ref={mapRef}
            style={styles.map}
            provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : PROVIDER_DEFAULT}
            initialRegion={region}
            region={region}
            onRegionChangeComplete={handleRegionChangeComplete}
            onPress={handleMapPress}
            showsUserLocation={true}
            showsMyLocationButton={false}
            zoomEnabled={true}
            scrollEnabled={true}
            rotateEnabled={false}
            pitchEnabled={false}
          >
            {selectedLocation && (
              <Marker
                coordinate={{
                  latitude: selectedLocation.latitude,
                  longitude: selectedLocation.longitude,
                }}
                draggable={true}
                onDragEnd={handleMarkerDragEnd}
                title="Selected Location"
                pinColor="#166534"
              >
                <View style={styles.markerContainer}>
                  <View style={styles.markerPin}>
                    <MapPin size={24} color="#FFFFFF" fill="#FFFFFF" />
                  </View>
                </View>
              </Marker>
            )}
          </MapView>
        </View>

        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#166534" />
            <Text style={styles.loadingText}>Getting location...</Text>
          </View>
        )}

        <View style={styles.infoContainer}>
          {selectedLocation && (
            <View style={styles.coordinatesContainer}>
              <Text style={styles.coordinateLabel}>Latitude:</Text>
              <Text style={styles.coordinateValue}>{selectedLocation.latitude.toFixed(6)}</Text>
              <Text style={styles.coordinateLabel}>Longitude:</Text>
              <Text style={styles.coordinateValue}>{selectedLocation.longitude.toFixed(6)}</Text>
            </View>
          )}
          {address ? (
            <View style={styles.addressContainer}>
              <Text style={styles.addressLabel}>Address:</Text>
              <Text style={styles.addressText}>{address}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.currentLocationButton}
            onPress={handleUseCurrentLocation}
            disabled={isLoading}
          >
            <Navigation size={20} color="#166534" />
            <Text style={styles.currentLocationText}>Use Current Location</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.confirmButton, !selectedLocation && styles.confirmButtonDisabled]}
            onPress={handleConfirm}
            disabled={!selectedLocation || isLoading}
          >
            <Text style={styles.confirmButtonText}>Confirm Location</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  headerBg: {
    paddingTop: Platform.OS === "android" ? 40 : 50,
    paddingBottom: 20,
    paddingHorizontal: 18,
    backgroundColor: '#166534',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  headerPattern: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    top: 0,
    left: 0,
  },
  headerCircle: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    position: 'relative',
    zIndex: 2,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 44,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchIcon: {
    marginRight: 4,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
  },
  searchButton: {
    backgroundColor: '#166534',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    minWidth: 70,
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  suggestionsContainer: {
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    maxHeight: 220,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 8,
  },
  suggestionIcon: {
    marginRight: 4,
  },
  suggestionText: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  markerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerPin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#166534',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  loadingOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -50,
    marginTop: -50,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
  },
  infoContainer: {
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  coordinatesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  coordinateLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginRight: 4,
  },
  coordinateValue: {
    fontSize: 12,
    color: '#111827',
    fontWeight: '600',
    marginRight: 16,
  },
  addressContainer: {
    marginTop: 8,
  },
  addressLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 14,
    color: '#111827',
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  currentLocationButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    gap: 8,
  },
  currentLocationText: {
    fontSize: 14,
    color: '#166534',
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#166534',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
