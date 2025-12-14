import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IStore, StoreStatus } from "@adipeli/shared-types/src/store";
import axios from "axios";

const router = express.Router();

const add = async (req: Request) => {
  const { ownerId, name, category, description, location, photos, gstDocument, licenseDocument, metadata } = req.body;
  const Store = (req as any).models.store;

  // Validate required fields
  if (!ownerId) {
    throw new Exception("Owner ID is required", Exception.Type.InvalidParam);
  }

  if (!name) {
    throw new Exception("Store name is required", Exception.Type.InvalidParam);
  }

  // Validate and sanitize location coordinates if provided
  let sanitizedLocation = location || {};
  if (location?.geo?.coordinates) {
    const [lng, lat] = location.geo.coordinates;
    
    // Validate longitude: must be between -180 and 180
    if (typeof lng !== 'number' || lng < -180 || lng > 180) {
      throw new Exception(`Invalid longitude: ${lng}. Longitude must be between -180 and 180.`, Exception.Type.InvalidParam);
    }
    
    // Validate latitude: must be between -90 and 90
    if (typeof lat !== 'number' || lat < -90 || lat > 90) {
      throw new Exception(`Invalid latitude: ${lat}. Latitude must be between -90 and 90.`, Exception.Type.InvalidParam);
    }
    
    // Ensure coordinates array is properly formatted
    sanitizedLocation = {
      ...location,
      geo: {
        ...location.geo,
        coordinates: [lng, lat]
      }
    };
  }

  const newStore: Partial<IStore> = {
    ownerId,
    name,
    category,
    description,
    location: sanitizedLocation,
    photos: photos || [],
    gstDocument,
    licenseDocument,
    verified: true, // Set to true by default for testing - can be changed later for admin approval
    status: StoreStatus.ACTIVE,
    metadata: metadata || {},
  };

  try {
    // Check if store with same name already exists for this owner
    const existingStore = await Store.findOne({
      ownerId,
      name: { $regex: new RegExp(`^${name}$`, 'i') }
    });

    if (existingStore) {
      throw new Exception("Store with this name already exists for this owner", Exception.Type.InvalidParam);
    }

    // Save the store to the database
    const storeInstance = new Store(newStore);
    const savedStore = await storeInstance.save();

    return savedStore;
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Store creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const Store = (req as any).models.store;
  const { ownerId, name, category, verified, status } = req.query;

  // Build filter object
  const filter: any = {};
  if (ownerId) filter.ownerId = ownerId;
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };
  if (category) filter.category = category;
  if (verified !== undefined) filter.verified = verified === "true";
  if (status) filter.status = status;

  const stores = await Store.find(filter).populate('ownerId', 'name email phone');
  return stores;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Store = (req as any).models.store;
  const store = await Store.findById(id).populate('ownerId', 'name email phone');

  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  return store;
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { name, category, description, location, photos, gstDocument, licenseDocument, metadata } = req.body;
  const Store = (req as any).models.store;

  const store = await Store.findById(id);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  if (name !== undefined) store.name = name;
  if (category !== undefined) store.category = category;
  if (description !== undefined) store.description = description;
  if (location !== undefined) {
    // Validate and sanitize location coordinates if provided
    let sanitizedLocation = { ...store.location, ...location };
    if (location?.geo?.coordinates) {
      const [lng, lat] = location.geo.coordinates;
      
      // Validate longitude: must be between -180 and 180
      if (typeof lng !== 'number' || lng < -180 || lng > 180) {
        throw new Exception(`Invalid longitude: ${lng}. Longitude must be between -180 and 180.`, Exception.Type.InvalidParam);
      }
      
      // Validate latitude: must be between -90 and 90
      if (typeof lat !== 'number' || lat < -90 || lat > 90) {
        throw new Exception(`Invalid latitude: ${lat}. Latitude must be between -90 and 90.`, Exception.Type.InvalidParam);
      }
      
      // Ensure coordinates array is properly formatted
      sanitizedLocation = {
        ...sanitizedLocation,
        geo: {
          ...sanitizedLocation.geo,
          ...location.geo,
          coordinates: [lng, lat]
        }
      };
    }
    store.location = sanitizedLocation;
  }
  if (photos !== undefined) store.photos = photos;
  if (gstDocument !== undefined) store.gstDocument = gstDocument;
  if (licenseDocument !== undefined) store.licenseDocument = licenseDocument;
  if (metadata !== undefined) store.metadata = metadata;

  const updatedStore = await store.save();
  return updatedStore;
};

const updateStatus = async (req: Request) => {
  const { id } = req.params;
  const { status } = req.body;
  const Store = (req as any).models.store;

  if (!status || !Object.values(StoreStatus).includes(status)) {
    throw new Exception("Valid status is required (active, inactive, suspended)", Exception.Type.InvalidParam);
  }

  const store = await Store.findById(id);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  store.status = status;
  await store.save();

  return store;
};

const updateVerification = async (req: Request) => {
  const { id } = req.params;
  const { verified } = req.body;
  const Store = (req as any).models.store;

  if (verified === undefined) {
    throw new Exception("Verified status is required", Exception.Type.InvalidParam);
  }

  const store = await Store.findById(id);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  store.verified = verified;
  await store.save();

  return store;
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Store = (req as any).models.store;

  const store = await Store.findByIdAndDelete(id);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  return store;
};

const getNearestStores = async (req: Request) => {
  const Store = (req as any).models.store;
  const {
    lat,
    lng,
    radius = 5000,
    limit = 50,
    mode = "driving",
  } = req.body;

  if (typeof lat !== "number" || typeof lng !== "number") {
    throw new Exception("Latitude and longitude required", Exception.Type.InvalidParam);
  }

  const GOOGLE_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
  if (!GOOGLE_API_KEY) {
    throw new Error("GOOGLE_MAPS_API_KEY missing");
  }

  try {
    // ---- 1) Load stores with Mongo distance ----
    const candidates: any[] = await Store.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [lng, lat] },
          distanceField: "distanceMeters",
          spherical: true,
          maxDistance: radius,
        },
      },
      {
        $addFields: {
          "rating": { $ifNull: ["$rating", { avg: null, count: 0 }] },
          "location.geo.coordinates": { $ifNull: ["$location.geo.coordinates", []] }
        }
      },
      { $limit: limit },
    ]);

    if (!candidates.length) return [];

    // ---- 2) Extract coords from store (returns lat/lng only, no structure changes) ----
    const extractCoords = (s: any) => {
      if (s.location?.geo?.coordinates?.length >= 2) {
        return { lat: s.location.geo.coordinates[1], lng: s.location.geo.coordinates[0] };
      }
      if (s.location?.coordinates?.length >= 2) {
        return { lat: s.location.coordinates[1], lng: s.location.coordinates[0] };
      }
      if (typeof s.lat === "number" && typeof s.lng === "number") {
        return { lat: s.lat, lng: s.lng };
      }
      return null;
    };

    // ---- 3) Build Google DM destination list ----
    const destList: { index: number; dest: string }[] = [];
    candidates.forEach((s, i) => {
      const c = extractCoords(s);
      if (c) destList.push({ index: i, dest: `${c.lat},${c.lng}` });
    });

    // If no coords, fallback to mongo-only
    if (destList.length === 0) {
      return candidates.map((s) => {
        const c = extractCoords(s);
        if (c) {
          s.lat = c.lat;
          s.lng = c.lng;
          s.mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${c.lat},${c.lng}&travelmode=${mode}`;
        }

        s._distanceMeters = s.distanceMeters ?? null;
        s._distanceText = s._distanceMeters
          ? s._distanceMeters < 1000
            ? `${Math.round(s._distanceMeters)} m`
            : `${(s._distanceMeters / 1000).toFixed(1)} km`
          : null;
        s._durationSeconds = null;
        s._durationText = s._distanceMeters ? `${Math.round((s._distanceMeters ?? 0) / 80)} min` : null;

        return s; // return original store object unchanged
      });
    }

    // ---- 4) Google DM ----
    const MAX = 25;
    const dmByIndex: Record<number, any> = {};

    for (let i = 0; i < destList.length; i += MAX) {
      const chunk = destList.slice(i, i + MAX);
      try {
        const dm = await axios.get(
          "https://maps.googleapis.com/maps/api/distancematrix/json",
          {
            params: {
              origins: `${lat},${lng}`,
              destinations: chunk.map((d) => d.dest).join("|"),
              key: GOOGLE_API_KEY,
              mode,
              units: "metric",
            },
            timeout: 10000,
          }
        );

        const elements = dm?.data?.rows?.[0]?.elements ?? [];
        chunk.forEach((c, idx) => {
          dmByIndex[c.index] = elements[idx];
        });
      } catch (err: any) {
        console.error("DM chunk error:", err?.message ?? err);
      }
    }

    // ---- 5) Merge Google results WITHOUT modifying store structure ----
    const enriched = candidates.map((s, idx) => {
      const c = extractCoords(s);
      if (c) {
        s.lat = c.lat;
        s.lng = c.lng;
        s.mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${c.lat},${c.lng}&travelmode=${mode}`;
      }

      const elem = dmByIndex[idx];
      if (elem?.status === "OK") {
        s._distanceMeters = elem.distance?.value ?? s.distanceMeters ?? null;
        s._distanceText = elem.distance?.text ?? null;
        s._durationSeconds = elem.duration?.value ?? null;
        s._durationText = elem.duration?.text ?? null;
      } else {
        s._distanceMeters = s.distanceMeters ?? null;
        s._distanceText =
          typeof s._distanceMeters === "number"
            ? s._distanceMeters < 1000
              ? `${Math.round(s._distanceMeters)} m`
              : `${(s._distanceMeters / 1000).toFixed(1)} km`
            : null;
        s._durationSeconds = null;
        s._durationText = s._distanceMeters
          ? `${Math.round((s._distanceMeters ?? 0) / 80)} min`
          : null;
      }

      return s; // return original DB object with added fields
    });

    // ---- 6) Sort by best distance ----
    enriched.sort(
      (a: any, b: any) =>
        (a._distanceMeters ?? Infinity) - (b._distanceMeters ?? Infinity)
    );

    return enriched;
  } catch (ex: any) {
    console.error("getNearestStores error:", ex?.message ?? ex);
    return [];
  }
};

router.post("/nearby-stores", json(getNearestStores)); // New route for nearest stores
router.post("/", json(add));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/verification", json(updateVerification));
router.delete("/:id", json(remove));

export { router };

