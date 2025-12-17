import axios from 'axios';
// Ensure you have this Exception class or remove/replace it with standard Error
import { Exception } from "../../utils/src/exception"; 

const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

// --- Exported Interfaces ---
export interface LatLng {
  lat: number;
  lng: number;
}

export interface GooglePlace {
  placeId: string;
  name: string;
  vicinity: string; // address
  lat: number;
  lng: number;
}

export interface DistanceMatrixResult {
  distanceText: string;
  distanceValue: number; // meters
  durationText: string;
  durationValue: number; // seconds
}

export const googleMapsService = {
  /**
   * 1. Get List of Nearby Places (Source of Truth for "What is near")
   */
  /**
   * 1. Get List of Nearby Places (Using Places API New)
   */
  async getNearbyPlaces(lat: number, lng: number, radiusMeters: number = 5000): Promise<GooglePlace[]> {
    if (!GOOGLE_MAPS_API_KEY) {
      console.warn("Google Maps API Key missing");
      return [];
    }

    try {
      // NEW API Endpoint
      const url = `https://places.googleapis.com/v1/places:searchNearby`;
      
      const requestBody = {
        includedTypes: ["convenience_store", "gas_station", "supermarket"],
        maxResultCount: 20,
        locationRestriction: {
          circle: {
            center: {
              latitude: lat,
              longitude: lng
            },
            radius: radiusMeters
          }
        }
      };

      // FieldMask is required for the New API to control billing/response size
      const config = {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location'
        }
      };
      
      const response = await axios.post(url, requestBody, config);
      
      if (!response.data.places) {
        return [];
      }

      return response.data.places.map((p: any) => ({
        placeId: p.id,
        name: p.displayName?.text || "",
        vicinity: p.formattedAddress || "",
        lat: p.location?.latitude,
        lng: p.location?.longitude,
      }));

    } catch (error: any) {
      console.error("Failed to fetch Google Places (New API)", error.response?.data || error.message);
      return [];
    }
  },

  /**
   * 2. Calculate Distance Matrix
   * Takes one origin (user) and multiple destinations (stores)
   */
  async getDistanceMatrix(origin: LatLng, destinations: LatLng[]): Promise<DistanceMatrixResult[]> {
    if (destinations.length === 0) return [];
    if (!GOOGLE_MAPS_API_KEY) return [];

    // Format destinations as "lat,lng|lat,lng"
    // Note: Google API allows max 25 destinations per call. 
    // If you have >25, you would need to batch this. Assuming <25 for search results.
    const destString = destinations.map(d => `${d.lat},${d.lng}`).join('|');
    
    try {
      const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${origin.lat},${origin.lng}&destinations=${destString}&key=${GOOGLE_MAPS_API_KEY}`;
      
      const response = await axios.get(url);
      
      if (response.data.status !== 'OK') {
        console.error("Distance Matrix Status:", response.data.status);
        return [];
      }

      const rows = response.data.rows;
      if (!rows || rows.length === 0) return [];

      // We only have 1 origin, so we look at rows[0].elements
      const elements = rows[0].elements;

      return elements.map((element: any) => ({
        distanceText: element.distance?.text || "N/A",
        distanceValue: element.distance?.value || 0,
        durationText: element.duration?.text || "N/A",
        durationValue: element.duration?.value || 0,
      }));
    } catch (error) {
      console.error("Distance Matrix Error", error);
      // Return empty defaults to prevent crash, maintaining array length matching destinations
      return destinations.map(() => ({
        distanceText: "", distanceValue: 0, durationText: "", durationValue: 0
      }));
    }
  }
};