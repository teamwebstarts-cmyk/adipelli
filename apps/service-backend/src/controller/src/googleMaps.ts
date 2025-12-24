import axios from 'axios';
import { Exception } from "../../utils/src/exception"; 
import { config } from "../../utils/src/config";

// const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

const GOOGLE_MAPS_API_KEY = config("GOOGLE_MAPS_API_KEY");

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
  distanceValue: number;
  durationText: string;
  durationValue: number; 
}

export const googleMapsService = {

  async autocomplete(input: string, opts?: { regionCode?: string; includedPrimaryTypes?: string[]; sessionToken?: string }) {
    if (!GOOGLE_MAPS_API_KEY) {
      throw new Exception("Google Maps API key missing", Exception.Type.InternalError);
    }
    if (!input) {
      throw new Exception("input is required", Exception.Type.InvalidParam);
    }

    const body: any = { input };
    if (opts?.includedPrimaryTypes) body.includedPrimaryTypes = opts.includedPrimaryTypes;
    if (opts?.regionCode) body.regionCode = opts.regionCode;
    if (opts?.sessionToken) body.sessionToken = opts.sessionToken;

      const resp = await axios.post(
        "https://places.googleapis.com/v1/places:autocomplete",
        body,
        {
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY,
            "X-Goog-FieldMask": "suggestions.placePrediction.placeId,suggestions.placePrediction.text"
          }
        }
      );

      const suggestions = resp.data?.suggestions || [];
      return suggestions.map((s: any) => ({
        placeId: s.placePrediction?.placeId || s.placePrediction?.place,
        description: s.placePrediction?.text?.text || ""
      }));
  },

  async getPlaceDetails(placeId: string) {
    if (!GOOGLE_MAPS_API_KEY) {
      throw new Exception("Google Maps API key missing", Exception.Type.InternalError);
    }
    if (!placeId) {
      throw new Exception("placeId is required", Exception.Type.InvalidParam);
    }
      const resp = await axios.get(
        `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
        {
          headers: {
            "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY,
            "X-Goog-FieldMask": "id,displayName,formattedAddress,location"
          }
        }
      );

      const data = resp.data || {};
      return {
        formattedAddress: data.formattedAddress,
        lat: data.location?.latitude,
        lng: data.location?.longitude,
      };
  },


  async getNearbyPlaces(lat: number, lng: number, radiusMeters: number = 5000): Promise<GooglePlace[]> {
    if (!GOOGLE_MAPS_API_KEY) {
      console.warn("Google Maps API Key missing");
      return [];
    }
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

  },

  async getDistanceMatrix(origin: LatLng, destinations: LatLng[]): Promise<DistanceMatrixResult[]> {
    if (destinations.length === 0) return [];
    if (!GOOGLE_MAPS_API_KEY) return [];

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

      const elements = rows[0].elements;

      return elements.map((element: any) => ({
        distanceText: element.distance?.text || "N/A",
        distanceValue: element.distance?.value || 0,
        durationText: element.duration?.text || "N/A",
        durationValue: element.duration?.value || 0,
      }));
    } catch (error) {
      console.error("Distance Matrix Error", error);
      return destinations.map(() => ({
        distanceText: "", distanceValue: 0, durationText: "", durationValue: 0
      }));
    }
  }
};
