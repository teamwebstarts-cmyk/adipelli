import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { InferSchemaType } from "../../models/src";
import { StoreStatus } from "../../models/src/store";

const router = express.Router();

const add = async (req: Request) => {
  const { ownerId, name, category, description, location, photos, gstDocument, metadata } = req.body;
  const Store = (req as any).models.store;

  // Validate required fields
  if (!ownerId) {
    throw new Exception("Owner ID is required", Exception.Type.InvalidParam);
  }

  if (!name) {
    throw new Exception("Store name is required", Exception.Type.InvalidParam);
  }

  // Define a POJO of type IStore
  type IStore = InferSchemaType<typeof Store.schema>;

  const newStore: Partial<IStore> = {
    ownerId,
    name,
    category,
    description,
    location: location || {},
    photos: photos || [],
    gstDocument,
    verified: false,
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

    return {
      store: {
        _id: savedStore._id,
        ownerId: savedStore.ownerId,
        name: savedStore.name,
        category: savedStore.category,
        description: savedStore.description,
        location: savedStore.location,
        verified: savedStore.verified,
        status: savedStore.status,
      }
    };
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Store creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

const bulkAdd = async (req: Request) => {
  const { stores } = req.body;
  const Store = (req as any).models.store;

  if (!stores || stores.length === 0) {
    throw new Exception("No stores provided", Exception.Type.InvalidParam);
  }

  type IStore = InferSchemaType<typeof Store.schema>;

  const results: { ownerId: string; name: string; _id: string }[] = [];
  const errors: { ownerId?: string; name?: string; error: string }[] = [];

  for (const storeDetails of stores) {
    try {
      // Validate required fields
      if (!storeDetails.ownerId) {
        throw new Exception("Owner ID is required", Exception.Type.InvalidParam);
      }

      if (!storeDetails.name) {
        throw new Exception("Store name is required", Exception.Type.InvalidParam);
      }

      // Check if store already exists
      const existingStore = await Store.findOne({
        ownerId: storeDetails.ownerId,
        name: { $regex: new RegExp(`^${storeDetails.name}$`, 'i') }
      });

      if (existingStore) {
        throw new Exception("Store already exists for this owner", Exception.Type.InvalidParam);
      }

      // Build new store object
      const newStore: Partial<IStore> = {
        ownerId: storeDetails.ownerId,
        name: storeDetails.name,
        category: storeDetails.category,
        description: storeDetails.description,
        location: storeDetails.location || {},
        photos: storeDetails.photos || [],
        gstDocument: storeDetails.gstDocument,
        verified: false,
        status: StoreStatus.ACTIVE,
        metadata: storeDetails.metadata || {},
      };

      // Save store to DB
      const storeInstance = new Store(newStore);
      const savedStore = await storeInstance.save();

      results.push({
        ownerId: savedStore.ownerId.toString(),
        name: savedStore.name,
        _id: savedStore._id.toString()
      });
    } catch (error: any) {
      errors.push({
        ownerId: storeDetails.ownerId,
        name: storeDetails.name,
        error: error.message
      });
    }
  }

  return { results, errors };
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
  const { name, category, description, location, photos, gstDocument, metadata } = req.body;
  const Store = (req as any).models.store;

  const store = await Store.findById(id);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  if (name !== undefined) store.name = name;
  if (category !== undefined) store.category = category;
  if (description !== undefined) store.description = description;
  if (location !== undefined) store.location = { ...store.location, ...location };
  if (photos !== undefined) store.photos = photos;
  if (gstDocument !== undefined) store.gstDocument = gstDocument;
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

  return { message: "Store status updated successfully", status };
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

  return { message: "Store verification status updated successfully", verified };
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Store = (req as any).models.store;

  const store = await Store.findByIdAndDelete(id);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  return { message: "Store deleted successfully", _id: id };
};

router.post("/", json(add));
router.post("/bulk", json(bulkAdd));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/verification", json(updateVerification));
router.delete("/:id", json(remove));

export { router, add };

