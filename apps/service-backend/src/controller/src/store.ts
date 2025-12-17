import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IStore, StoreStatus } from "@adipeli/shared-types/src/store";
// Import Google Service
import { googleMapsService, LatLng } from "./googleMaps";

const router = express.Router();

// --- HELPERS ---

const extractCoords = (store: any): LatLng | null => {
  if (!store) return null;
  if (store.location?.geo?.coordinates?.length >= 2) {
    return { lat: Number(store.location.geo.coordinates[1]), lng: Number(store.location.geo.coordinates[0]) };
  }
  if (store.location?.coordinates?.length >= 2) {
    return { lat: Number(store.location.coordinates[1]), lng: Number(store.location.coordinates[0]) };
  }
  if (store.lat != null && store.lng != null) {
    return { lat: Number(store.lat), lng: Number(store.lng) };
  }
  return null;
};

// Fallback calculation in case Google Matrix fails/limits reached
function calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return 0;
  const R = 6371e3; 
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;
  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Relaxed Matcher (Consistent with Search Controller)
const matchGooglePlacesToMongoStores = (googlePlaces: any[], mongoStores: any[]) => {
  const matchedStoreIds: string[] = [];
  const placeMap = new Map<string, any>();
  const DISTANCE_THRESHOLD = 0.05; // ~5.5 km buffer

  for (const ms of mongoStores) {
    const coords = extractCoords(ms);
    if(!coords) continue;

    const bestMatch = googlePlaces.find(gp => {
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
};

// --- CRUD HANDLERS ---

const add = async (req: Request) => {
  const { ownerId, name, category, description, location, photos, gstDocument, licenseDocument, metadata } = req.body;
  const Store = (req as any).models.store;

  if (!ownerId) throw new Exception("Owner ID is required", Exception.Type.InvalidParam);
  if (!name) throw new Exception("Store name is required", Exception.Type.InvalidParam);

  let sanitizedLocation = location || {};
  if (location?.geo?.coordinates) {
    const [lng, lat] = location.geo.coordinates;
    if (typeof lng !== 'number' || lng < -180 || lng > 180) throw new Exception(`Invalid longitude: ${lng}`, Exception.Type.InvalidParam);
    if (typeof lat !== 'number' || lat < -90 || lat > 90) throw new Exception(`Invalid latitude: ${lat}`, Exception.Type.InvalidParam);
    sanitizedLocation = { ...location, geo: { ...location.geo, coordinates: [lng, lat] } };
  }

  const newStore: Partial<IStore> = {
    ownerId, name, category, description, location: sanitizedLocation, photos: photos || [],
    gstDocument, licenseDocument, verified: true, status: StoreStatus.ACTIVE, metadata: metadata || {},
  };

  try {
    const existingStore = await Store.findOne({ ownerId, name: { $regex: new RegExp(`^${name}$`, 'i') } });
    if (existingStore) throw new Exception("Store with this name already exists", Exception.Type.InvalidParam);
    
    const storeInstance = new Store(newStore);
    return await storeInstance.save();
  } catch (err: any) {
    throw new Exception(`Store creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

const find = async (req: Request) => {
  const Store = (req as any).models.store;
  const { ownerId, name, category, verified, status } = req.query;
  const filter: any = {};
  if (ownerId) filter.ownerId = ownerId;
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };
  if (category) filter.category = category;
  if (verified !== undefined) filter.verified = verified === "true";
  if (status) filter.status = status;
  return await Store.find(filter).populate('ownerId', 'name email phone');
};

// UPDATED GET: Calculates Google Distance/Time if lat/lng provided
const get = async (req: Request) => {
  const { id } = req.params;
  const lat = req.query.lat ? parseFloat(req.query.lat as string) : NaN;
  const lng = req.query.lng ? parseFloat(req.query.lng as string) : NaN;

  const Store = (req as any).models.store;
  const store = await Store.findById(id).populate('ownerId', 'name email phone').lean();
  
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);

  // If user location is provided, calculate real-time distance
  if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      const storeCoords = extractCoords(store);
      
      if (storeCoords) {
          try {
              // Call Google Matrix API for accurate ETA
              const matrix = await googleMapsService.getDistanceMatrix(
                  { lat, lng }, 
                  [storeCoords]
              );
              
              // FIX: Check for distanceValue instead of status
              if (matrix && matrix[0] && matrix[0].distanceValue) {
                  store._distanceText = matrix[0].distanceText; 
                  store._durationText = matrix[0].durationText; 
                  store._distanceMeters = matrix[0].distanceValue;
                  store._durationSeconds = matrix[0].durationValue;
              } else {
                  throw new Error("Google Matrix returned no valid route");
              }
          } catch (e) {
              // Fallback to Haversine
              const dist = calculateHaversineDistance(lat, lng, storeCoords.lat, storeCoords.lng);
              store._distanceText = dist < 1000 ? `${Math.round(dist)} m` : `${(dist / 1000).toFixed(1)} km`;
              store._durationText = `${Math.ceil(dist / 500)} min`;
              store._distanceMeters = dist;
          }
      }
  }

  return store;
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { name, category, description, location, photos, gstDocument, licenseDocument, metadata } = req.body;
  const Store = (req as any).models.store;
  const store = await Store.findById(id);
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);

  if (name !== undefined) store.name = name;
  if (category !== undefined) store.category = category;
  if (description !== undefined) store.description = description;
  if (location !== undefined) {
    let sanitizedLocation = { ...store.location, ...location };
    if (location?.geo?.coordinates) {
      const [lng, lat] = location.geo.coordinates;
      sanitizedLocation = { ...sanitizedLocation, geo: { ...sanitizedLocation.geo, ...location.geo, coordinates: [lng, lat] } };
    }
    store.location = sanitizedLocation;
  }
  if (photos !== undefined) store.photos = photos;
  if (gstDocument !== undefined) store.gstDocument = gstDocument;
  if (licenseDocument !== undefined) store.licenseDocument = licenseDocument;
  if (metadata !== undefined) store.metadata = metadata;
  return await store.save();
};

const updateStatus = async (req: Request) => {
  const { id } = req.params;
  const { status } = req.body;
  const Store = (req as any).models.store;
  if (!status || !Object.values(StoreStatus).includes(status)) throw new Exception("Valid status required", Exception.Type.InvalidParam);
  const store = await Store.findById(id);
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);
  store.status = status;
  return await store.save();
};

const updateVerification = async (req: Request) => {
  const { id } = req.params;
  const { verified } = req.body;
  const Store = (req as any).models.store;
  if (verified === undefined) throw new Exception("Verified status required", Exception.Type.InvalidParam);
  const store = await Store.findById(id);
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);
  store.verified = verified;
  return await store.save();
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Store = (req as any).models.store;
  const store = await Store.findByIdAndDelete(id);
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);
  return store;
};

export const getNearestStores = async (req: Request) => {
  const Store = (req as any).models.store;
  const { lat, lng, radius = 50000, limit = 50 } = req.body;

  if (typeof lat !== "number" || typeof lng !== "number") {
    throw new Exception("Latitude and longitude required", Exception.Type.InvalidParam);
  }

  try {
    // 1. FETCH GOOGLE PLACES
    const googlePlaces = await googleMapsService.getNearbyPlaces(lat, lng, Number(radius));

    if (googlePlaces.length === 0) return [];

    // 2. FETCH MONGO STORES (Bounding Box)
    const bboxBuffer = 0.5; // ~55km
    const candidateStores = await Store.find({
        "location.geo.coordinates.1": { $gte: lat - bboxBuffer, $lte: lat + bboxBuffer },
        "location.geo.coordinates.0": { $gte: lng - bboxBuffer, $lte: lng + bboxBuffer },
        status: StoreStatus.ACTIVE
    }).lean();

    if (candidateStores.length === 0) return [];

    // 3. MATCH (Relaxed Matcher)
    const { matchedStoreIds } = matchGooglePlacesToMongoStores(googlePlaces, candidateStores);

    if (matchedStoreIds.length === 0) return [];

    // Filter to verified only
    const verifiedStores = candidateStores
        .filter((s: any) => matchedStoreIds.includes(s._id.toString()))
        .slice(0, Number(limit));

    // 4. GOOGLE DISTANCE MATRIX
    const destinations: LatLng[] = [];
    const storesToEnrich: any[] = [];

    verifiedStores.forEach((s: any) => {
      const c = extractCoords(s);
      if (c) {
        destinations.push(c);
        storesToEnrich.push(s);
      }
    });

    let distanceData: any[] = [];
    if (destinations.length > 0) {
        // Fetch accurate Distance/Time from Google
        distanceData = await googleMapsService.getDistanceMatrix({ lat, lng }, destinations);
    }

    // 5. MERGE & FORMAT
    const enriched = storesToEnrich.map((s: any, idx: number) => {
      const gData = distanceData[idx] || {};
      
      // Add Maps URL
      if (destinations[idx]) {
        s.mapsUrl = `http://googleusercontent.com/maps.google.com/?saddr=${lat},${lng}&daddr=${destinations[idx].lat},${destinations[idx].lng}`;
      } else {
        s.mapsUrl = null;
      }

      if (gData.distanceValue) {
        // Use Google API Data
        s._distanceMeters = gData.distanceValue;
        s._distanceText = gData.distanceText;
        s._durationSeconds = gData.durationValue;
        s._durationText = gData.durationText;
      } else {
        // Fallback: Haversine
        const dist = calculateHaversineDistance(lat, lng, destinations[idx]?.lat || 0, destinations[idx]?.lng || 0);
        s._distanceMeters = dist;
        s._distanceText = dist < 1000 ? `${Math.round(dist)} m` : `${(dist / 1000).toFixed(1)} km`;
        s._durationSeconds = null;
        s._durationText = `${Math.ceil(dist / 500)} min`;
      }

      return s;
    });

    // Sort by Distance
    enriched.sort((a: any, b: any) => (a._distanceMeters ?? Infinity) - (b._distanceMeters ?? Infinity));
    
    return enriched;

  } catch (ex: any) {
    console.error("getNearestStores error:", ex?.message ?? ex);
    return [];
  }
};

router.post("/nearby-stores", json(getNearestStores));
router.post("/", json(add));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/verification", json(updateVerification));
router.delete("/:id", json(remove));

export { router };