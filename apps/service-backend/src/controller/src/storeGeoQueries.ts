/**
 * Shared nearest-store geo queries (used by store controller and smart notifications).
 */
import { StoreStatus } from "@adipeli/shared-types/src/store";
import { googleMapsService } from "./googleMaps";

export function extractStoreCoords(store: any): { lat: number; lng: number } | null {
  if (!store) return null;
  if (store.location?.geo?.coordinates?.length >= 2) {
    return {
      lat: Number(store.location.geo.coordinates[1]),
      lng: Number(store.location.geo.coordinates[0]),
    };
  }
  if (store.location?.coordinates?.length >= 2) {
    return {
      lat: Number(store.location.coordinates[1]),
      lng: Number(store.location.coordinates[0]),
    };
  }
  if (store.lat != null && store.lng != null) {
    return { lat: Number(store.lat), lng: Number(store.lng) };
  }
  return null;
}

/** Relaxed matcher (consistent with store search controller). */
export function matchGooglePlacesToMongoStores(googlePlaces: any[], mongoStores: any[]) {
  const matchedStoreIds: string[] = [];
  const placeMap = new Map<string, any>();
  const DISTANCE_THRESHOLD = 0.05; // ~5.5 km buffer

  for (const ms of mongoStores) {
    const coords = extractStoreCoords(ms);
    if (!coords) continue;

    const bestMatch = googlePlaces.find((gp) => {
      const latDiff = Math.abs(coords.lat - gp.lat);
      const lngDiff = Math.abs(coords.lng - gp.lng);
      return latDiff < DISTANCE_THRESHOLD && lngDiff < DISTANCE_THRESHOLD;
    });

    if (bestMatch) {
      const idStr = ms._id.toString();
      matchedStoreIds.push(idStr);
      placeMap.set(idStr, bestMatch);
    }
  }
  return { matchedStoreIds, placeMap };
}

/**
 * Returns verified active store documents near lat/lng (same selection as nearby-stores before distance enrichment).
 */
export async function findNearestVerifiedStoreDocs(
  Store: any,
  lat: number,
  lng: number,
  radius: number,
  limit: number
): Promise<any[]> {
  const googlePlaces = await googleMapsService.getNearbyPlaces(lat, lng, Number(radius));

  let verifiedStores: any[] = [];

  if (googlePlaces.length > 0) {
    const bboxBuffer = 0.5;
    const candidateStores = await Store.find({
      "location.geo.coordinates.1": { $gte: lat - bboxBuffer, $lte: lat + bboxBuffer },
      "location.geo.coordinates.0": { $gte: lng - bboxBuffer, $lte: lng + bboxBuffer },
      status: StoreStatus.ACTIVE,
      verified: true,
    }).lean();

    if (candidateStores.length > 0) {
      const { matchedStoreIds } = matchGooglePlacesToMongoStores(googlePlaces, candidateStores);

      if (matchedStoreIds.length > 0) {
        verifiedStores = candidateStores
          .filter((s: any) => matchedStoreIds.includes(s._id.toString()))
          .slice(0, Number(limit));
      }
    }
  }

  if (verifiedStores.length === 0) {
    verifiedStores = await Store.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [lng, lat] },
          distanceField: "_distanceMeters",
          maxDistance: Number(radius),
          query: {
            status: StoreStatus.ACTIVE,
            verified: true,
          },
          spherical: true,
        },
      },
      { $limit: Number(limit) },
    ]);
  }

  return verifiedStores;
}
