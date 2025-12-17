import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IStore, StoreStatus } from "@adipeli/shared-types/src/store";
import { UserRole, AuthType } from "@adipeli/shared-types/src/user";
import Crypt from "../../utils/src/crypt";
const crypt = new Crypt();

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

const addStoreManager = async (req: Request) => {
  const { id } = req.params;
  const { name, email, password } = req.body;
  const Store = (req as any).models.store;
  const User = (req as any).models.user;

  // Validate required fields
  if (!name || !email || !password) {
    throw new Exception("Name, email, and password are required", Exception.Type.InvalidParam);
  }

  // Find store
  const store = await Store.findById(id);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  // Check if user with email already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new Exception("User with this email already exists", Exception.Type.InvalidParam);
  }

  // Create store manager user
  const newUser = new User({
    role: UserRole.STORE_MANAGER,
    email: email.toLowerCase(),
    name,
    authType: AuthType.local,
    local: {
      password: await crypt.encrypt(password),
    },
  });

  const savedUser = await newUser.save();

  // Add store manager to store
  if (!store.storeManagers) {
    store.storeManagers = [];
  }
  if (!store.storeManagers.includes(savedUser._id)) {
    store.storeManagers.push(savedUser._id);
    await store.save();
  }

  return {
    storeManager: {
      _id: savedUser._id,
      name: savedUser.name,
      email: savedUser.email,
      role: savedUser.role,
    },
    store: store,
  };
};

const removeStoreManager = async (req: Request) => {
  const { id, managerId } = req.params;
  const Store = (req as any).models.store;

  const store = await Store.findById(id);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  if (store.storeManagers) {
    store.storeManagers = store.storeManagers.filter(
      (mId: any) => mId.toString() !== managerId
    );
    await store.save();
  }

  return store;
};

router.post("/", json(add));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/verification", json(updateVerification));
router.post("/:id/store-managers", json(addStoreManager));
router.delete("/:id/store-managers/:managerId", json(removeStoreManager));
router.delete("/:id", json(remove));

export { router };

