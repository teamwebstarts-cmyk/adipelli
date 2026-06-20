import axios from 'axios';
import { Exception } from "../../utils/src/exception";

// Load API key from environment
const getApiKey = () => process.env.GOOGLE_MAPS_API_KEY;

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

/** Format distance in meters to miles (e.g. "1,640 ft" or "2.3 mi") */
export function formatDistanceMiles(meters: number): string {
  if (!meters || meters < 0) return "N/A";
  if (meters < 1609.34) {
    const feet = Math.round(meters * 3.28084);
    return `${feet.toLocaleString()} ft`;
  }
  const miles = meters / 1609.34;
  return `${miles.toFixed(1)} mi`;
}

export const googleMapsService = {

  async autocomplete(input: string, opts?: { regionCode?: string; includedPrimaryTypes?: string[]; sessionToken?: string }) {
    const key = getApiKey();
    if (!key) {
      throw new Exception("Google Maps API key missing. Check GOOGLE_MAPS_API_KEY in .env", Exception.Type.InternalError);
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
          "X-Goog-Api-Key": key,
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
    const key = getApiKey();
    if (!key) {
      throw new Exception("Google Maps API key missing. Check GOOGLE_MAPS_API_KEY in .env", Exception.Type.InternalError);
    }
    if (!placeId) {
      throw new Exception("placeId is required", Exception.Type.InvalidParam);
    }
    const resp = await axios.get(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        headers: {
          "X-Goog-Api-Key": key,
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
    const key = getApiKey();
    if (!key) {
      console.warn("Google Maps API Key missing");
      return [];
    }

    // Google Places API maximum radius is 50,000 meters (50km)
    const MAX_RADIUS = 50000;
    const validatedRadius = Math.min(Math.max(radiusMeters, 0), MAX_RADIUS);

    if (radiusMeters > MAX_RADIUS) {
      console.warn(`Radius ${radiusMeters}m exceeds Google Places API maximum of ${MAX_RADIUS}m. Capping to ${MAX_RADIUS}m.`);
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
          radius: validatedRadius
        }
      }
    };

    const config = {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location'
      },
      // Cap the call so a slow/unreachable Google Places cannot hang the
      // home-feed request indefinitely. 4s is generous for a normal response
      // and tight enough that callers fall back to internal data fast.
      timeout: 4000,
    };

    let response: any;
    try {
      response = await axios.post(url, requestBody, config);
    } catch (err) {
      // Never let a Google Places failure (timeout, network, 4xx/5xx) bubble
      // up and stall the surrounding request (e.g. POST /home/feed). Treat
      // any error as "no nearby places" and let callers fall back gracefully.
      // eslint-disable-next-line no-console
      console.warn("[googleMaps] getNearbyPlaces failed; returning []", err);
      return [];
    }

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

    const key = getApiKey();
    if (!key) return [];

    const destString = destinations.map(d => `${d.lat},${d.lng}`).join('|');

    try {
      const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${origin.lat},${origin.lng}&destinations=${destString}&units=imperial&key=${key}`;

      const response = await axios.get(url, { timeout: 3000 });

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
  },

  async getPincodeDetails(pincode: string): Promise<{ city?: string; state?: string } | null> {
    const key = getApiKey();
    if (!key) {
      console.warn("Google Maps API Key missing - Cannot resolve city name. Check GOOGLE_MAPS_API_KEY in .env");
      return null;
    }
    if (!pincode) return null;

    try {
      // Geocode by postal code only so it works for any country (US, India, etc.)
      const address = encodeURIComponent(pincode.trim());
      let resp = await axios.get(
        `https://maps.googleapis.com/maps/api/geocode/json?address=${address}&key=${key}`
      );

      // If no result (e.g. some Indian pincodes need a hint), try with India for backward compatibility
      if ((resp.data.status !== 'OK' || !resp.data.results?.[0]) && /^\d{6}$/.test(pincode.trim())) {
        const addressIn = `${address}, India`;
        resp = await axios.get(
          `https://maps.googleapis.com/maps/api/geocode/json?address=${addressIn}&region=in&key=${key}`
        );
      }

      if (resp.data.status !== 'OK' || !resp.data.results?.[0]) {
        return null;
      }

      const result = resp.data.results[0];
      let city = "";
      let state = "";

      // Extract City (Locality or Administrative Area Level 2)
      const addressComponents = result.address_components;

      const locality = addressComponents.find((c: any) => c.types.includes('locality'));
      const admin2 = addressComponents.find((c: any) => c.types.includes('administrative_area_level_2')); // District
      const postalTown = addressComponents.find((c: any) => c.types.includes('postal_town'));

      city = locality?.long_name || postalTown?.long_name || admin2?.long_name || "";

      const admin1 = addressComponents.find((c: any) => c.types.includes('administrative_area_level_1')); // State
      state = admin1?.long_name || "";

      return { city, state };
    } catch (err) {
      console.error("Geocoding Error for Pincode:", pincode, err);
      return null;
    }
  },

  async getDirections(origin: string, destination: string, mode: string = 'driving') {
    const key = getApiKey();
    if (!key) {
      throw new Exception("Google Maps API key missing.", Exception.Type.InternalError);
    }

    // Map legacy modes to Routes API modes
    const modeMap: Record<string, string> = {
      'driving': 'DRIVE',
      'walking': 'WALK',
      'bicycling': 'BICYCLE',
      'transit': 'TRANSIT',
      'two_wheeler': 'TWO_WHEELER'
    };

    const travelMode = modeMap[mode] || 'DRIVE';

    try {
      // Parse lat,lng strings
      const [originLat, originLng] = origin.split(',').map(Number);
      const [destLat, destLng] = destination.split(',').map(Number);

      const requestBody = {
        origin: {
          location: { latLng: { latitude: originLat, longitude: originLng } }
        },
        destination: {
          location: { latLng: { latitude: destLat, longitude: destLng } }
        },
        travelMode: travelMode,
        computeAlternativeRoutes: false,
        routeModifiers: {
          avoidTolls: false,
          avoidHighways: false,
          avoidFerries: false
        },
        languageCode: "en-US",
        units: "METRIC"
      };

      const url = `https://routes.googleapis.com/directions/v2:computeRoutes`;

      // Field mask now requests per-step data (distance, duration, polyline,
      // start/end location, and the navigation instruction) so the client can
      // render real turn-by-turn cards without having to synthesize them from
      // the overall polyline.
      const fieldMask =
        'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,' +
        'routes.legs.steps.distanceMeters,routes.legs.steps.staticDuration,' +
        'routes.legs.steps.polyline.encodedPolyline,' +
        'routes.legs.steps.startLocation,routes.legs.steps.endLocation,' +
        'routes.legs.steps.navigationInstruction';

      const response = await axios.post(url, requestBody, {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': key,
          'X-Goog-FieldMask': fieldMask
        }
      });

      const route = response.data.routes?.[0];
      if (!route) {
        console.warn("Routes API returned no routes.");
        return null;
      };

      // Format output to match existing frontend expectations
      const distanceMeters = route.distanceMeters || 0;
      // Duration is returned like "123s"
      const durationSeconds = parseInt(route.duration?.replace('s', '') || '0', 10);

      // Helper to format distance in miles
      const formatDistance = (meters: number) => formatDistanceMiles(meters);

      const formatDuration = (seconds: number) => {
        const mins = Math.round(seconds / 60);
        if (mins >= 60) {
          const hrs = Math.floor(mins / 60);
          const m = mins % 60;
          return `${hrs} hr ${m} min`;
        }
        return `${mins} min`;
      };

      // Decode step-level polylines and navigation instructions so the
      // client receives ready-to-render turn-by-turn data.
      const steps = decodeStepsFromRoute(route);

      return {
        points: route.polyline?.encodedPolyline || "",
        distance: formatDistance(distanceMeters),
        distanceValue: distanceMeters,
        duration: formatDuration(durationSeconds),
        durationValue: durationSeconds,
        steps
      };
    } catch (error: any) {
      console.error("Google Routes API Error:", error.response?.data || error.message);
      return null;
    }
  }
};

/**
 * Decode a Google encoded polyline into a flat list of {latitude, longitude}
 * pairs. Standard precision (1e5) matches the rest of the project.
 */
function decodeEncodedPolyline(encoded: string): Array<{ latitude: number; longitude: number }> {
  if (!encoded) return [];
  const points: Array<{ latitude: number; longitude: number }> = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;
  while (index < len) {
    let b: number;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return points;
}

/**
 * Flatten a Routes API response into a list of turn-by-turn steps the
 * client can render. Returns an empty list when the API omits leg/step
 * data (e.g. older field masks) so callers can gracefully fall back to
 * the synthesized "Head <compass>" instruction.
 */
function decodeStepsFromRoute(route: any): Array<{
  distanceMeters: number;
  durationSeconds: number;
  polyline: Array<{ latitude: number; longitude: number }>;
  startLatLng: { latitude: number; longitude: number };
  endLatLng: { latitude: number; longitude: number };
  instruction: string;
  maneuver: string | null;
  roadName: string | null;
}> {
  const legs = Array.isArray(route?.legs) ? route.legs : [];
  if (legs.length === 0) return [];

  const out: Array<{
    distanceMeters: number;
    durationSeconds: number;
    polyline: Array<{ latitude: number; longitude: number }>;
    startLatLng: { latitude: number; longitude: number };
    endLatLng: { latitude: number; longitude: number };
    instruction: string;
    maneuver: string | null;
    roadName: string | null;
  }> = [];

  for (const leg of legs) {
    const steps = Array.isArray(leg?.steps) ? leg.steps : [];
    for (const step of steps) {
      const start = step?.startLocation?.latLng;
      const end = step?.endLocation?.latLng;
      const navInst = step?.navigationInstruction ?? {};
      const maneuver = navInst?.maneuver ?? null;
      // The Routes API exposes the spoken instruction as `instructions`; if
      // that is missing, build a minimal phrase from the maneuver.
      const rawInstruction =
        typeof navInst?.instructions === 'string' ? navInst.instructions.trim() : '';
      const instruction = rawInstruction || buildInstructionFromManeuver(maneuver);
      const roadName =
        typeof navInst?.roadName === 'string' && navInst.roadName.length > 0
          ? navInst.roadName
          : null;
      const distanceMeters = Number(step?.distanceMeters) || 0;
      const durationSeconds = parseInt(
        (step?.staticDuration || '0').toString().replace('s', ''),
        10
      ) || 0;
      const polyline = decodeEncodedPolyline(step?.polyline?.encodedPolyline || '');

      if (!start || !end) continue;

      out.push({
        distanceMeters,
        durationSeconds,
        polyline,
        startLatLng: { latitude: Number(start.latitude), longitude: Number(start.longitude) },
        endLatLng: { latitude: Number(end.latitude), longitude: Number(end.longitude) },
        instruction,
        maneuver: maneuver ? String(maneuver) : null,
        roadName,
      });
    }
  }
  return out;
}

/**
 * Tiny fallback when Google omits the spoken instruction. Maps the maneuver
 * enum to a short phrase the UI can show. Covering the most common cases.
 */
function buildInstructionFromManeuver(maneuver: unknown): string {
  if (typeof maneuver !== 'string' || maneuver.length === 0) return 'Continue';
  const m = maneuver.toUpperCase();
  if (m === 'DEPART') return 'Head out';
  if (m === 'ARRIVE') return 'Arrive at destination';
  if (m.startsWith('TURN_LEFT')) return 'Turn left';
  if (m.startsWith('TURN_RIGHT')) return 'Turn right';
  if (m === 'STRAIGHT' || m === 'CONTINUE') return 'Continue straight';
  if (m.startsWith('RAMP_LEFT')) return 'Take the ramp on the left';
  if (m.startsWith('RAMP_RIGHT')) return 'Take the ramp on the right';
  if (m === 'MERGE') return 'Merge';
  if (m === 'FORK_LEFT') return 'Keep left at the fork';
  if (m === 'FORK_RIGHT') return 'Keep right at the fork';
  if (m === 'ROUNDABOUT_LEFT') return 'At the roundabout, take the exit on the left';
  if (m === 'ROUNDABOUT_RIGHT') return 'At the roundabout, take the exit on the right';
  if (m === 'ROUNDABOUT_STRAIGHT') return 'At the roundabout, continue straight';
  if (m === 'NAME_CHANGE') return 'Continue';
  return 'Continue';
}
