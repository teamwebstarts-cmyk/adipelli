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
 *
 * This function NEVER throws. Each strategy (Google Places → $geoNear) is
 * wrapped in try/catch so a Google Maps API outage or a missing 2dsphere
 * index on the cloud MongoDB degrades to an empty result rather than 500ing
 * the calling endpoint (e.g. `/home/feed`, `/stores/nearby-stores`).
 */
export async function findNearestVerifiedStoreDocs(
  Store: any,
  lat: number,
  lng: number,
  radius: number,
  limit: number
): Promise<any[]> {
  let googlePlaces: any[] = [];
  try {
    googlePlaces = await googleMapsService.getNearbyPlaces(lat, lng, Number(radius));
  } catch (e) {
    // Google Maps API may be down / key invalid / quota exceeded on cloud.
    // We don't want this to break the whole feed — fall through to $geoNear.
    // eslint-disable-next-line no-console
    console.warn("[findNearestVerifiedStoreDocs] googleMapsService.getNearbyPlaces failed:", e);
    googlePlaces = [];
  }

  let verifiedStores: any[] = [];

  if (googlePlaces.length > 0) {
    const bboxBuffer = 0.5;
    let candidateStores: any[] = [];
    try {
      candidateStores = await Store.find({
        "location.geo.coordinates.1": { $gte: lat - bboxBuffer, $lte: lat + bboxBuffer },
        "location.geo.coordinates.0": { $gte: lng - bboxBuffer, $lte: lng + bboxBuffer },
        status: StoreStatus.ACTIVE,
        verified: true,
      }).lean();
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn("[findNearestVerifiedStoreDocs] candidate Store.find failed:", e);
      candidateStores = [];
    }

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
    try {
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
    } catch (e) {
      // $geoNear throws if the `location.geo` 2dsphere index is missing or
      // the stored coordinates aren't valid GeoJSON Points. Surface the
      // underlying error in the logs (so a future deploy can fix it) but
      // degrade gracefully — return [] so callers can fall back further.
      // eslint-disable-next-line no-console
      console.error(
        "[findNearestVerifiedStoreDocs] $geoNear aggregate failed (likely missing 2dsphere index on stores.location.geo):",
        e,
      );
      verifiedStores = [];
    }
  }

  return verifiedStores;
}
