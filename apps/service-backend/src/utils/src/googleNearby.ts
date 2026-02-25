import axios from "axios";

const GOOGLE_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

if (!GOOGLE_API_KEY) {
  console.warn("GOOGLE_MAPS_API_KEY is not set. Google nearby functions will fail.");
}

export async function findNearbyPlaces(
  lat: number,
  lng: number,
  radiusMeters: number,
  keyword?: string,
  pageToken?: string
): Promise<{ places: any[]; next_page_token?: string }> {
  const params: any = {
    key: GOOGLE_API_KEY,
    location: `${lat},${lng}`,
    radius: Math.round(radiusMeters),
    // Removed strict type to allow finding all stores
    keyword: keyword || "store",
  };

  if (pageToken) params.pagetoken = pageToken;

  try {
    const resp = await axios.get("https://maps.googleapis.com/maps/api/place/nearbysearch/json", {
      params,
      timeout: 8000,
    });

    const data = resp?.data ?? {};
    const results = Array.isArray(data.results) ? data.results : [];

    const mapped = results.map((r: any) => ({
      place_id: r.place_id,
      name: r.name,
      lat: r.geometry?.location?.lat,
      lng: r.geometry?.location?.lng,
      vicinity: r.vicinity,
      business_status: r.business_status,
      types: r.types,
      rating: r.rating,
      user_ratings_total: r.user_ratings_total,
    }));

    return { places: mapped, next_page_token: data.next_page_token };
  } catch (error) {
    console.error("Google Nearby Search Error", error);
    return { places: [] };
  }
}

export async function getDistanceMatrix(
  originLat: number,
  originLng: number,
  destinations: { lat: number; lng: number }[],
  mode: "driving" | "walking" | "bicycling" | "transit" = "driving"
): Promise<({ distance?: { text: string, value: number }, duration?: { text: string, value: number }, status?: string } | null)[]> {
  if (!destinations.length) return [];

  const destParam = destinations.map(d => `${d.lat},${d.lng}`).join("|");
  try {
    const resp = await axios.get("https://maps.googleapis.com/maps/api/distancematrix/json", {
      params: {
        key: GOOGLE_API_KEY,
        origins: `${originLat},${originLng}`,
        destinations: destParam,
        mode,
        units: "metric",
      },
      timeout: 8000,
    });

    const rows = resp?.data?.rows ?? [];
    const elements = rows[0]?.elements ?? [];
    return elements.map((el: any) => el || null);
  } catch (err) {
    console.error("Distance Matrix Error", err);
    return destinations.map(() => null);
  }
}