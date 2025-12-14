import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { MapPin, X, Navigation } from 'lucide-react-native';
import { getCurrentLocation, reverseGeocode } from '../utils/locationHelper';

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
  const webViewRef = useRef<WebView>(null);

  useEffect(() => {
    if (visible && initialLatitude && initialLongitude && webViewRef.current) {
      setSelectedLocation({ latitude: initialLatitude, longitude: initialLongitude });
      // Update map to show initial location
      const script = `
        if (typeof map !== 'undefined' && typeof marker !== 'undefined') {
          map.setCenter({ lat: ${initialLatitude}, lng: ${initialLongitude} });
          marker.setPosition({ lat: ${initialLatitude}, lng: ${initialLongitude} });
        }
      `;
      setTimeout(() => {
        webViewRef.current?.injectJavaScript(script);
      }, 500);
    }
  }, [visible, initialLatitude, initialLongitude]);

  const handleMapMessage = async (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'location_selected') {
        const { lat, lng } = data;
        setSelectedLocation({ latitude: lat, longitude: lng });
        
        // Get address for selected location
        setIsLoading(true);
        try {
          const addr = await reverseGeocode(lat, lng);
          setAddress(addr || '');
        } catch (error) {
          console.error('Error getting address:', error);
        } finally {
          setIsLoading(false);
        }
      }
    } catch (error) {
      console.error('Error parsing map message:', error);
    }
  };

  const handleUseCurrentLocation = async () => {
    setIsLoading(true);
    try {
      const location = await getCurrentLocation();
      if (location) {
        setSelectedLocation({ latitude: location.latitude, longitude: location.longitude });
        
        // Update map to show current location
        if (webViewRef.current) {
          const script = `
            if (typeof map !== 'undefined' && typeof marker !== 'undefined') {
              map.setCenter({ lat: ${location.latitude}, lng: ${location.longitude} });
              marker.setPosition({ lat: ${location.latitude}, lng: ${location.longitude} });
            }
          `;
          webViewRef.current.injectJavaScript(script);
        }
        
        const addr = await reverseGeocode(location.latitude, location.longitude);
        setAddress(addr || '');
      }
    } catch (error) {
      console.error('Error getting current location:', error);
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

  const mapHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
      <script src="https://maps.googleapis.com/maps/api/js?key=AIzaSyALAzGyO5yhPn9ycIpZ7mibWfao4Br22oo&libraries=places&callback=initMap" async defer></script>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body, html { height: 100%; width: 100%; overflow: hidden; }
        #map { height: 100%; width: 100%; }
        #error { 
          display: none; 
          position: absolute; 
          top: 50%; 
          left: 50%; 
          transform: translate(-50%, -50%);
          text-align: center;
          padding: 20px;
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          z-index: 1000;
        }
        #error.show { display: block; }
      </style>
    </head>
    <body>
      <div id="error">
        <p style="color: #EF4444; font-weight: bold; margin-bottom: 10px;">Map Loading Error</p>
        <p style="color: #6B7280; font-size: 14px;">Please check your Google Maps API key settings.</p>
      </div>
      <div id="map"></div>
      <script>
        let map, marker;
        const initialLat = ${initialLatitude || 28.6139};
        const initialLng = ${initialLongitude || 77.2090};
        let mapError = false;
        
        function initMap() {
          try {
            if (typeof google === 'undefined' || typeof google.maps === 'undefined') {
              showError();
              return;
            }
            
            map = new google.maps.Map(document.getElementById('map'), {
              center: { lat: initialLat, lng: initialLng },
              zoom: 15,
              disableDefaultUI: false,
              zoomControl: true,
              mapTypeControl: false,
              streetViewControl: false,
              fullscreenControl: false
            });
            
            marker = new google.maps.Marker({
              position: { lat: initialLat, lng: initialLng },
              map: map,
              draggable: true,
              animation: google.maps.Animation.DROP,
              title: 'Selected Location'
            });
            
            // Handle map click
            map.addListener('click', (e) => {
              const lat = e.latLng.lat();
              const lng = e.latLng.lng();
              marker.setPosition({ lat, lng });
              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'location_selected',
                  lat: lat,
                  lng: lng
                }));
              }
            });
            
            // Handle marker drag
            marker.addListener('dragend', (e) => {
              const lat = e.latLng.lat();
              const lng = e.latLng.lng();
              if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'location_selected',
                  lat: lat,
                  lng: lng
                }));
              }
            });
            
            // Try to get user location
            if (navigator.geolocation) {
              navigator.geolocation.getCurrentPosition((position) => {
                const userLat = position.coords.latitude;
                const userLng = position.coords.longitude;
                map.setCenter({ lat: userLat, lng: userLng });
                marker.setPosition({ lat: userLat, lng: userLng });
                if (window.ReactNativeWebView) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'location_selected',
                    lat: userLat,
                    lng: userLng
                  }));
                }
              }, () => {
                console.log('Geolocation failed');
              });
            }
          } catch (error) {
            console.error('Map initialization error:', error);
            showError();
          }
        }
        
        function showError() {
          const errorDiv = document.getElementById('error');
          if (errorDiv) {
            errorDiv.classList.add('show');
          }
          mapError = true;
        }
        
        // Handle Google Maps API loading errors
        window.gm_authFailure = function() {
          showError();
        };
        
        // Fallback if script doesn't load
        setTimeout(function() {
          if (typeof google === 'undefined' || typeof google.maps === 'undefined') {
            showError();
          }
        }, 5000);
        
        window.initMap = initMap;
      </script>
    </body>
    </html>
  `;

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Select Location</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <View style={styles.mapContainer}>
          <WebView
            ref={webViewRef}
            style={styles.map}
            source={{ html: mapHtml }}
            onMessage={handleMapMessage}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={true}
            renderLoading={() => (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#7C3AED" />
                <Text style={styles.loadingText}>Loading map...</Text>
              </View>
            )}
          />
        </View>

        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#7C3AED" />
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
            <Navigation size={20} color="#7C3AED" />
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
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
    color: '#7C3AED',
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#7C3AED',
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
