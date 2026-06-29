import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IStore, StoreStatus } from "@adipeli/shared-types/src/store";
import { UserRole, AuthType } from "@adipeli/shared-types/src/user";
import Crypt from "../../utils/src/crypt";
const crypt = new Crypt();
import { googleMapsService, formatDistanceMiles, LatLng } from "./googleMaps";
import { extractStoreCoords as extractCoords, findNearestVerifiedStoreDocs } from "./storeGeoQueries";
import { bucket, bucketName } from "../../config/storage";
import { sendStoreApprovedNotification, getStoreNotificationRecipients } from "./helper/pushNotification";
import { generateUserCode } from "./helper/userCode";
import { assertPasswordStrength } from "./helper/passwordValidation";
import {
  enrichStoreForHome,
  filterStoresByHomeFilter,
  resolveStoreType,
} from "./helper/homeEnrichment";

const router = express.Router();

// Simple in-memory cache for pincode -> city mapping to avoid excessive API calls
// Format: { "500001": "Hyderabad", ... }
const PINCODE_CITY_CACHE = new Map<string, string>();

// Fallback map when store and Google don't have city (e.g. no API key). Add more as needed.
// Source: India Post / common knowledge for these pincodes
const PINCODE_CITY_FALLBACK: Record<string, string> = {
  "313001": "Udaipur",
  "452015": "Indore",
  "452016": "Indore",
  "458664": "Mandsaur",
  "458895": "Mandsaur",
};

// --- HELPERS ---

const signDocumentUrl = async (url: string | undefined): Promise<string | undefined> => {
  if (!url) return undefined;

  // Check if it's a GCS URL
  if (typeof url !== 'string' || !url.includes('storage.googleapis.com')) return url;

  try {
    // Extract filename from URL
    // Format: https://storage.googleapis.com/BUCKET_NAME/FILENAME
    const parts = url.split(`${bucketName}/`);
    if (parts.length < 2) return url;

    const filename = parts[1].split('?')[0].split('#')[0];

    // Generate Signed URL
    const [signedUrl] = await bucket.file(filename).getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + 60 * 60 * 1000, // 1 hour
    });

    return signedUrl;
  } catch (error) {
    console.error("Error signing URL:", error);
    return url; // Fallback to original
  }
};

// Fallback calculation in case Google Matrix fails/limits reached
function calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return 0;
  const R = 6371e3;
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const isGasStation = (store: any): boolean => {
  const cats = store?.categories || (store?.category ? [store.category] : []);
  return cats.some((c: string) => String(c).toLowerCase().replace(/_/g, " ") === "gas station");
};

/** Returns effective price: if 3+ users reported same price use that; else current user's report; else store's gasStationPrice. */
const computeEffectiveGasStationPrice = async (req: Request, storeId: string, storeGasPrice: number | undefined): Promise<number | undefined> => {
  const Report = (req as any).models?.gasStationPriceReport;
  if (!Report) return storeGasPrice;

  const reports = await Report.find({ storeId }).lean();
  if (reports.length === 0) return storeGasPrice;

  const userId = (req as any).user?._id?.toString?.() ?? (req as any).user?.id?.toString?.();

  const byPrice = new Map<number, number>();
  for (const r of reports) {
    const p = Number(r.price);
    if (!Number.isFinite(p)) continue;
    byPrice.set(p, (byPrice.get(p) ?? 0) + 1);
  }
  let consensusPrice: number | undefined;
  let maxCount = 0;
  for (const [price, count] of byPrice) {
    if (count >= 3 && count > maxCount) {
      maxCount = count;
      consensusPrice = price;
    }
  }
  if (consensusPrice != null) return consensusPrice;

  const currentUserReport = userId ? reports.find((r: any) => String(r.userId) === userId) : null;
  if (currentUserReport != null && Number.isFinite(Number(currentUserReport.price))) return Number(currentUserReport.price);

  return storeGasPrice;
};

type GasPriceFields = { regularCash?: number; regularCredit?: number; midgradeCash?: number; midgradeCredit?: number; dieselCash?: number; dieselCredit?: number };

/** Compute effective price for one field: 3+ same → consensus; else current user report; else store value. */
const computeEffectiveOne = (
  reports: any[],
  userId: string | undefined,
  storeVal: number | undefined,
  getReportVal: (r: any) => number | undefined
): number | undefined => {
  const byVal = new Map<number, number>();
  for (const r of reports) {
    const v = getReportVal(r);
    if (v == null || !Number.isFinite(v)) continue;
    byVal.set(v, (byVal.get(v) ?? 0) + 1);
  }
  let consensus: number | undefined;
  let maxCount = 0;
  for (const [v, count] of byVal) {
    if (count >= 3 && count > maxCount) {
      maxCount = count;
      consensus = v;
    }
  }
  if (consensus != null) return consensus;
  const current = userId ? reports.find((r: any) => String(r.userId) === userId) : null;
  const currentVal = current ? getReportVal(current) : undefined;
  if (currentVal != null && Number.isFinite(currentVal)) return currentVal;
  return storeVal;
};

/** Returns effective gas station prices for US grades (Regular + Midgrade, Cash + Credit). */
const computeEffectiveGasStationPrices = async (
  req: Request,
  storeId: string,
  store: any
): Promise<GasPriceFields> => {
  const Report = (req as any).models?.gasStationPriceReport;
  if (!Report) {
    return {
      regularCash: store?.gasStationPriceRegularCash ?? store?.gasStationPrice,
      regularCredit: store?.gasStationPriceRegularCredit,
      midgradeCash: store?.gasStationPriceMidgradeCash,
      midgradeCredit: store?.gasStationPriceMidgradeCredit,
      dieselCash: store?.gasStationPriceDieselCash,
      dieselCredit: store?.gasStationPriceDieselCredit,
    };
  }
  const reports = await Report.find({ storeId }).lean();
  const userId = (req as any).user?._id?.toString?.() ?? (req as any).user?.id?.toString?.();
  return {
    regularCash: computeEffectiveOne(reports, userId, store?.gasStationPriceRegularCash ?? store?.gasStationPrice, (r) => r.regularCash ?? r.price),
    regularCredit: computeEffectiveOne(reports, userId, store?.gasStationPriceRegularCredit, (r) => r.regularCredit),
    midgradeCash: computeEffectiveOne(reports, userId, store?.gasStationPriceMidgradeCash, (r) => r.midgradeCash),
    midgradeCredit: computeEffectiveOne(reports, userId, store?.gasStationPriceMidgradeCredit, (r) => r.midgradeCredit),
    dieselCash: computeEffectiveOne(reports, userId, store?.gasStationPriceDieselCash, (r) => r.dieselCash),
    dieselCredit: computeEffectiveOne(reports, userId, store?.gasStationPriceDieselCredit, (r) => r.dieselCredit),
  };
};

// --- CRUD HANDLERS ---

const add = async (req: Request) => {
  const {
    ownerId, name, category, categories,
    gasStationPrice, gasStationPriceUnit,
    gasStationPriceRegularCash, gasStationPriceRegularCredit,
    gasStationPriceMidgradeCash, gasStationPriceMidgradeCredit,
    gasStationPriceDieselCash, gasStationPriceDieselCredit,
    description, location, photos, gstDocument, licenseDocument, metadata, openingHours, companyId,
  } = req.body;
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

  const cats = Array.isArray(categories) && categories.length > 0
    ? categories.filter((c: any) => typeof c === 'string')
    : (category != null && category !== '' ? [category] : undefined);
  const primaryCategory = cats && cats.length > 0 ? cats[0] : category;

  const isGasStation = cats?.some((c: string) => String(c).toLowerCase().replace(/_/g, " ") === "gas station");
  const toNum = (v: any) => (v != null && !isNaN(Number(v)) ? Number(v) : undefined);
  const regularCash = toNum(gasStationPriceRegularCash);
  const regularCredit = toNum(gasStationPriceRegularCredit);
  const midgradeCash = toNum(gasStationPriceMidgradeCash);
  const midgradeCredit = toNum(gasStationPriceMidgradeCredit);
  const dieselCash = toNum(gasStationPriceDieselCash);
  const dieselCredit = toNum(gasStationPriceDieselCredit);
  const primaryPrice = gasStationPrice != null && !isNaN(Number(gasStationPrice))
    ? Number(gasStationPrice)
    : (regularCash ?? regularCredit ?? midgradeCash ?? midgradeCredit ?? dieselCash ?? dieselCredit);
  const gasPayload = isGasStation && primaryPrice != null
    ? {
        gasStationPrice: primaryPrice,
        gasStationPriceUnit: gasStationPriceUnit === "GALLON" ? "GALLON" : "LTR",
        ...(regularCash != null && { gasStationPriceRegularCash: regularCash }),
        ...(regularCredit != null && { gasStationPriceRegularCredit: regularCredit }),
        ...(midgradeCash != null && { gasStationPriceMidgradeCash: midgradeCash }),
        ...(midgradeCredit != null && { gasStationPriceMidgradeCredit: midgradeCredit }),
        ...(dieselCash != null && { gasStationPriceDieselCash: dieselCash }),
        ...(dieselCredit != null && { gasStationPriceDieselCredit: dieselCredit }),
      }
    : {};
  const newStore: Partial<IStore> = {
    ownerId, name,
    category: primaryCategory,
    categories: cats,
    ...gasPayload,
    description, location: sanitizedLocation, photos: photos || [],
    gstDocument, licenseDocument, verified: false, status: StoreStatus.ACTIVE,
    openingHours: Array.isArray(openingHours) ? openingHours : undefined,
    metadata: metadata || {},
    ...(companyId != null && companyId !== '' && { companyId }),
  };
  const existingStore = await Store.findOne({ ownerId, name: { $regex: new RegExp(`^${name}$`, 'i') } });
  if (existingStore) throw new Exception("Store with this name already exists", Exception.Type.InvalidParam);

  const storeInstance = new Store(newStore);
  return await storeInstance.save();
};

const find = async (req: Request) => {
  const Store = (req as any).models.store;
  const { ownerId, name, category, verified, status, search } = req.query;
  const filter: any = {};
  if (ownerId) filter.ownerId = ownerId;
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };
  const searchTerm = search && typeof search === 'string' ? (search as string).trim() : '';
  const hasSearch = searchTerm.length > 0;
  const hasCategory = Boolean(category);
  if (hasSearch) {
    const regex = new RegExp(searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const searchOr = [
      { name: regex },
      { 'location.address': regex },
      { 'location.city': regex },
      { 'location.zip': regex },
    ];
    if (hasCategory) {
      filter.$and = filter.$and || [];
      filter.$and.push({ $or: searchOr });
    } else {
      filter.$or = searchOr;
    }
  }
  if (hasCategory) {
    const catOr = [{ category }, { categories: category }];
    if (filter.$and) filter.$and.push({ $or: catOr });
    else filter.$or = catOr;
  }
  if (verified !== undefined) filter.verified = verified === "true";
  if (status) filter.status = status;

  const stores = await Store.find(filter).populate('ownerId', 'name email phone').lean();

  // Sign documents for each store
  await Promise.all(stores.map(async (store: any) => {
    if (store.gstDocument) store.gstDocument = await signDocumentUrl(store.gstDocument);
    if (store.licenseDocument) store.licenseDocument = await signDocumentUrl(store.licenseDocument);
  }));

  return stores;
};

const get = async (req: Request) => {
  const id = typeof req.params.id === 'string' ? req.params.id : req.params.id?.[0] ?? '';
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

        if (matrix && matrix[0] && matrix[0].distanceValue) {
          store._distanceText = matrix[0].distanceText;
          store._durationText = matrix[0].durationText;
          store._distanceMeters = matrix[0].distanceValue;
          store._durationSeconds = matrix[0].durationValue;
        } else {
          throw new Exception("Google Matrix returned no valid route");
        }
      } catch (e) {
        // Fallback to Haversine
        const dist = calculateHaversineDistance(lat, lng, storeCoords.lat, storeCoords.lng);
        store._distanceText = formatDistanceMiles(dist);
        store._durationText = `${Math.ceil(dist / 500)} min`;
        store._distanceMeters = dist;
      }
    }
  }

  if (store.gstDocument) store.gstDocument = await signDocumentUrl(store.gstDocument);
  if (store.licenseDocument) store.licenseDocument = await signDocumentUrl(store.licenseDocument);

  if (isGasStation(store)) {
    const effective = await computeEffectiveGasStationPrice(req, id, store.gasStationPrice);
    if (effective != null) (store as any).effectiveGasStationPrice = effective;
    const prices = await computeEffectiveGasStationPrices(req, id, store);
    (store as any).effectiveGasStationPrices = prices;
  }

  return store;
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { name, category, categories, gasStationPrice, gasStationPriceUnit, gasStationPriceRegularCash, gasStationPriceRegularCredit, gasStationPriceMidgradeCash, gasStationPriceMidgradeCredit, gasStationPriceDieselCash, gasStationPriceDieselCredit, description, location, photos, gstDocument, licenseDocument, metadata, openingHours, companyId } = req.body;
  const Store = (req as any).models.store;
  const store = await Store.findById(id);
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);

  if (name !== undefined) store.name = name;
  if (category !== undefined) store.category = category;
  if (categories !== undefined) {
    const cats = Array.isArray(categories) ? categories.filter((c: any) => typeof c === 'string') : [];
    store.categories = cats.length > 0 ? cats : undefined;
    if (cats.length > 0 && store.category === undefined) store.category = cats[0];
  }
  const currentCats = store.categories || [];
  const isGasStation = currentCats.some((c: string) => String(c).toLowerCase().replace(/_/g, " ") === "gas station");
  if (gasStationPrice !== undefined) {
    if (isGasStation && gasStationPrice != null && !isNaN(Number(gasStationPrice))) (store as any).gasStationPrice = Number(gasStationPrice);
    else if (!isGasStation) (store as any).gasStationPrice = undefined;
  }
  if (gasStationPriceUnit !== undefined) {
    if (isGasStation) (store as any).gasStationPriceUnit = gasStationPriceUnit === "GALLON" ? "GALLON" : "LTR";
    else (store as any).gasStationPriceUnit = undefined;
  }
  if (gasStationPriceRegularCash !== undefined && isGasStation) (store as any).gasStationPriceRegularCash = gasStationPriceRegularCash != null && !isNaN(Number(gasStationPriceRegularCash)) ? Number(gasStationPriceRegularCash) : undefined;
  if (gasStationPriceRegularCredit !== undefined && isGasStation) (store as any).gasStationPriceRegularCredit = gasStationPriceRegularCredit != null && !isNaN(Number(gasStationPriceRegularCredit)) ? Number(gasStationPriceRegularCredit) : undefined;
  if (gasStationPriceMidgradeCash !== undefined && isGasStation) (store as any).gasStationPriceMidgradeCash = gasStationPriceMidgradeCash != null && !isNaN(Number(gasStationPriceMidgradeCash)) ? Number(gasStationPriceMidgradeCash) : undefined;
  if (gasStationPriceMidgradeCredit !== undefined && isGasStation) (store as any).gasStationPriceMidgradeCredit = gasStationPriceMidgradeCredit != null && !isNaN(Number(gasStationPriceMidgradeCredit)) ? Number(gasStationPriceMidgradeCredit) : undefined;
  if (gasStationPriceDieselCash !== undefined && isGasStation) (store as any).gasStationPriceDieselCash = gasStationPriceDieselCash != null && !isNaN(Number(gasStationPriceDieselCash)) ? Number(gasStationPriceDieselCash) : undefined;
  if (gasStationPriceDieselCredit !== undefined && isGasStation) (store as any).gasStationPriceDieselCredit = gasStationPriceDieselCredit != null && !isNaN(Number(gasStationPriceDieselCredit)) ? Number(gasStationPriceDieselCredit) : undefined;
  if (description !== undefined) store.description = description;
  if (openingHours !== undefined) store.openingHours = Array.isArray(openingHours) ? openingHours : store.openingHours;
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
  if (companyId !== undefined) (store as any).companyId = companyId == null || companyId === '' ? undefined : companyId;
  return await store.save();
};

const updateStatus = async (req: Request) => {
  const { id } = req.params;
  const { status, verified } = req.body; // Allow setting verified=true in same call
  const Store = (req as any).models.store;
  const User = (req as any).models.user;
  const Notification = (req as any).models.notification;
  if (!status || !Object.values(StoreStatus).includes(status)) throw new Exception("Valid status required", Exception.Type.InvalidParam);
  const store = await Store.findById(id);
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);
  const wasVerified = store.verified;
  store.status = status;

  // CONSTRAINT: Store cannot be ACTIVE unless it is VERIFIED
  if (status === StoreStatus.ACTIVE) {
    // If we are also passing verified=true, apply it first
    if (verified === true) {
      (store as any).verified = true;
    }

    if (!(store as any).verified) {
      throw new Exception("Store must be verified before it can be active", Exception.Type.InvalidData);
    }
  }

  const savedStore = await store.save();

  // Send push notification when store becomes verified (to owner + store managers)
  if (status === StoreStatus.ACTIVE && !wasVerified) {
    try {
      const recipients = await getStoreNotificationRecipients(Store, User, store);
      const storeName = store.name || "Your store";
      for (const { userId, pushToken } of recipients) {
        await sendStoreApprovedNotification(Notification, userId, pushToken, storeName);
      }
    } catch (notifErr) {
      console.error("[Store Status] Error sending approval notification:", notifErr);
    }
  }

  return savedStore;
};

const updateVerification = async (req: Request) => {
  const { id } = req.params;
  const { verified } = req.body;
  const Store = (req as any).models.store;
  const User = (req as any).models.user;
  const Notification = (req as any).models.notification;
  const user = (req as any).user;

  // Check if user is admin - only admins can verify stores
  if (!user || user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can verify stores", Exception.Type.AuthFailed);
  }

  if (verified === undefined) throw new Exception("Verified status required", Exception.Type.InvalidParam);
  const store = await Store.findById(id);
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);
  store.verified = verified;
  const savedStore = await store.save();

  // Send push notification to store owner and store managers when approved
  if (verified) {
    try {
      const recipients = await getStoreNotificationRecipients(Store, User, store);
      const storeName = store.name || "Your store";
      for (const { userId, pushToken } of recipients) {
        await sendStoreApprovedNotification(Notification, userId, pushToken, storeName);
      }
    } catch (notifErr) {
      console.error("[Store Verify] Error sending approval notification:", notifErr);
      // Don't throw - notification failure shouldn't block store approval
    }
  }

  return savedStore;
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Store = (req as any).models.store;
  const DeletedStore = (req as any).models.deletedStore;
  const Inventory = (req as any).models.inventory;
  const Purchase = (req as any).models.purchase;
  const Cart = (req as any).models.cart;
  const Event = (req as any).models.event;
  const CouponRedemption = (req as any).models.couponRedemption;
  const user = (req as any).user; // Get current admin user

  // Find the store first to get its details
  const store = await Store.findById(id).lean();
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);

  // Count related records for metadata
  const inventoryCount = await Inventory.countDocuments({ storeId: id });
  const purchaseCount = await Purchase.countDocuments({ storeId: id });
  const cartCount = await Cart.countDocuments({ storeId: id });
  const eventCount = await Event.countDocuments({ storeId: id });
  const couponRedemptionCount = await CouponRedemption.countDocuments({ storeId: id });

  // Create deletion record
  const deletionRecord = new DeletedStore({
    storeId: store._id,
    storeName: store.name,
    ownerId: store.ownerId,
    category: store.category,
    location: {
      address: store.location?.address,
      zip: store.location?.zip,
    },
    deletedAt: new Date(),
    deletedBy: user?._id || user?.id, // Admin who performed the deletion
    metadata: {
      totalInventoryItems: inventoryCount,
      totalPurchases: purchaseCount,
      totalCarts: cartCount,
      totalEvents: eventCount,
      totalCouponRedemptions: couponRedemptionCount,
      verified: store.verified,
      status: store.status,
    },
  });

  try {
    // Save deletion record first
    await deletionRecord.save();

    // Cascade delete: Remove all related records
    await Promise.all([
      Inventory.deleteMany({ storeId: id }),
      Purchase.deleteMany({ storeId: id }),
      Cart.deleteMany({ storeId: id }),
      Event.deleteMany({ storeId: id }),
      CouponRedemption.deleteMany({ storeId: id }),
    ]);

    // Finally, delete the store
    await Store.findByIdAndDelete(id);

    return {
      success: true,
      deletedStore: store,
      deletionRecord: deletionRecord,
      cascadeDeleted: {
        inventoryRecords: inventoryCount,
        purchaseRecords: purchaseCount,
        cartRecords: cartCount,
        eventRecords: eventCount,
        couponRedemptionRecords: couponRedemptionCount,
      },
    };
  } catch (error) {
    // If cascade deletion fails, we still have the deletion record
    console.error("Error during store deletion cascade:", error);
    throw new Exception("Failed to delete store and related records", Exception.Type.InternalError);
  }
};

const addStoreManager = async (req: Request) => {
  const { id } = req.params;
  const { name, email, password } = req.body;
  const Store = (req as any).models.store;
  const User = (req as any).models.user;
  const user = (req as any).user;

  // Validate required fields
  if (!name || !email || !password) {
    throw new Exception("Name, email, and password are required", Exception.Type.InvalidParam);
  }

  assertPasswordStrength(String(password));

  // Find store
  const store = await Store.findById(id);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  const ownerId = store.ownerId?.toString?.() ?? String(store.ownerId ?? "");
  const isOwner = user?._id?.toString?.() === ownerId;
  const isAdmin = user?.role === UserRole.ADMIN;
  if (!isOwner && !isAdmin) {
    throw new Exception("Only the store owner or an admin can add store managers", Exception.Type.AuthFailed);
  }

  // Check if user with email already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  let savedUser;

  if (existingUser) {
    // Add existing user as store manager (don't create new account)
    if (store.storeManagers?.some((mId: any) => mId.toString() === existingUser._id.toString())) {
      throw new Exception("This user is already a store manager for this store", Exception.Type.InvalidParam);
    }
    savedUser = existingUser;
  } else {
    // Create new store manager user
    const userCode = await generateUserCode(User, UserRole.STORE_MANAGER);
    const newUser = new User({
      role: UserRole.STORE_MANAGER,
      userCode,
      email: email.toLowerCase(),
      name,
      authType: AuthType.local,
      local: {
        password: await crypt.encrypt(password),
      },
    });
    savedUser = await newUser.save();
  }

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
  const user = (req as any).user;

  const store = await Store.findById(id);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  const ownerId = store.ownerId?.toString?.() ?? String(store.ownerId ?? "");
  const isOwner = user?._id?.toString?.() === ownerId;
  const isAdmin = user?.role === UserRole.ADMIN;
  if (!isOwner && !isAdmin) {
    throw new Exception("Only the store owner or an admin can remove store managers", Exception.Type.AuthFailed);
  }

  if (store.storeManagers) {
    store.storeManagers = store.storeManagers.filter(
      (mId: any) => mId.toString() !== managerId
    );
    await store.save();
  }

  return store;
};

export const getNearestStores = async (req: Request) => {
  const Store = (req as any).models.store;
  const Category = (req as any).models.category;
  const {
    lat,
    lng,
    radius = 50000,
    limit = 50,
    categoryIds,
    categoryNames,
    storeTypes,
    storeFilter,
  } = req.body;

  console.log(req.user);

  if (typeof lat !== "number" || typeof lng !== "number") {
    throw new Exception("Latitude and longitude required", Exception.Type.InvalidParam);
  }

  const verifiedStores = await findNearestVerifiedStoreDocs(Store, lat, lng, Number(radius), Number(limit));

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
    try {
      distanceData = await googleMapsService.getDistanceMatrix({ lat, lng }, destinations);
    } catch (e) {
      // A Google Maps Distance Matrix outage must NOT 500 the
      // `/stores/nearby-stores` endpoint. The Haversine fallback below
      // (in the per-store mapping loop) already handles this — we just
      // skip the call entirely and let it kick in for every store.
      // eslint-disable-next-line no-console
      console.warn("[getNearestStores] googleMapsService.getDistanceMatrix failed:", e);
      distanceData = [];
    }
  }

  const enriched = storesToEnrich.map((s: any, idx: number) => {
    const gData = distanceData[idx] || {};

    if (destinations[idx]) {
      s.mapsUrl = `http://googleusercontent.com/maps.google.com/?saddr=${lat},${lng}&daddr=${destinations[idx].lat},${destinations[idx].lng}`;
    } else {
      s.mapsUrl = null;
    }

    if (gData.distanceValue) {
      s._distanceMeters = gData.distanceValue;
      s._distanceText = gData.distanceText;
      s._durationSeconds = gData.durationValue;
      s._durationText = gData.durationText;
    } else {
      const dist = calculateHaversineDistance(lat, lng, destinations[idx]?.lat || 0, destinations[idx]?.lng || 0);
      s._distanceMeters = dist;
      s._distanceText = formatDistanceMiles(dist);
      s._durationSeconds = null;
      s._durationText = `${Math.ceil(dist / 500)} min`;
    }

    return s;
  });

  // Sort by Distance
  enriched.sort((a: any, b: any) => (a._distanceMeters ?? Infinity) - (b._distanceMeters ?? Infinity));

  // Attach effective gas station prices (user-reported / consensus) so dashboard shows Regular/Midgrade/Diesel cash and credit
  for (const s of enriched) {
    if (isGasStation(s)) {
      const effective = await computeEffectiveGasStationPrice(req, s._id.toString(), s.gasStationPrice);
      if (effective != null) (s as any).effectiveGasStationPrice = effective;
      const prices = await computeEffectiveGasStationPrices(req, s._id.toString(), s);
      (s as any).effectiveGasStationPrices = prices;
    }
  }

  let result = enriched.map((s: any) => enrichStoreForHome(s));

  if (Array.isArray(categoryIds) && categoryIds.length > 0 && Category) {
    const cats = await Category.find({ _id: { $in: categoryIds } }).select("name filterKey").lean();
    const needles = cats
      .flatMap((c: any) => [String(c.name || ""), String(c.filterKey || "")])
      .map((v: string) => v.toLowerCase().replace(/_/g, " ").trim())
      .filter(Boolean);
    if (needles.length > 0) {
      result = result.filter((store: any) => {
        const storeCats = store.categories?.length ? store.categories : store.category ? [store.category] : [];
        return storeCats.some((cat: string) => {
          const n = String(cat).toLowerCase().replace(/_/g, " ").trim();
          return needles.some((needle: string) => n === needle || n.includes(needle) || needle.includes(n));
        });
      });
    }
  }

  if (Array.isArray(categoryNames) && categoryNames.length > 0) {
    const needles = categoryNames.map((n: string) => String(n).toLowerCase().replace(/_/g, " ").trim());
    result = result.filter((store: any) => {
      const storeCats = store.categories?.length ? store.categories : store.category ? [store.category] : [];
      return storeCats.some((cat: string) => {
        const n = String(cat).toLowerCase().replace(/_/g, " ").trim();
        return needles.some((needle: string) => n === needle || n.includes(needle) || needle.includes(n));
      });
    });
  }

  if (Array.isArray(storeTypes) && storeTypes.length > 0) {
    const allowed = new Set(storeTypes.map((t: string) => String(t)));
    result = result.filter((store: any) => allowed.has(resolveStoreType(store)));
  }

  if (storeFilter) {
    result = filterStoresByHomeFilter(result, storeFilter);
  }

  return result;
};

const getUniqueLocations = async (req: Request) => {
  const Store = (req as any).models.store;
  // Get distinct zip codes from active stores
  const locations = await Store.distinct("location.zip", { status: StoreStatus.ACTIVE });
  // Filter out any null/undefined values and sort
  const validPincodes = locations.filter((zip: string) => zip).sort();

  const results = [];

  for (const pincode of validPincodes) {
    let cityName: string | undefined;

    // 1. Prefer city from store document (saved when store was created/updated)
    const storeWithCity = await Store.findOne(
      { status: StoreStatus.ACTIVE, "location.zip": pincode, "location.city": { $exists: true, $ne: "" } },
      { "location.city": 1 }
    ).lean();
    if (storeWithCity?.location?.city) {
      cityName = storeWithCity.location.city;
    }

    // 2. Check in-memory cache (from previous Google lookups)
    if (!cityName && PINCODE_CITY_CACHE.has(pincode)) {
      cityName = PINCODE_CITY_CACHE.get(pincode);
    }

    // 3. Fetch from Google Maps if still no city
    if (!cityName) {
      try {
        const details = await googleMapsService.getPincodeDetails(pincode);
        if (details?.city) {
          cityName = details.city;
          PINCODE_CITY_CACHE.set(pincode, cityName);
        }
      } catch (e) {
        // Ignore; fallback below
      }
    }

    // 4. Use static fallback map (for known Indian pincodes when API/store have no city)
    if (!cityName && PINCODE_CITY_FALLBACK[pincode]) {
      cityName = PINCODE_CITY_FALLBACK[pincode];
    }

    // 5. Fallback to pincode only when no city could be resolved
    if (!cityName) {
      cityName = pincode;
    }
    results.push({ pincode, city: cityName });
  }

  return { locations: results };
};

const getUniqueCategories = async (req: Request) => {
  const Store = (req as any).models.store;
  // Get distinct categories from active stores
  const categories = await Store.distinct("category", { status: StoreStatus.ACTIVE });
  const validCategories = categories.filter((c: string) => c).sort();
  return { categories: validCategories };
};

// Get deleted stores history
const getDeletedStores = async (req: Request) => {
  const DeletedStore = (req as any).models.deletedStore;
  const { storeName, ownerId, startDate, endDate, limit = 50, skip = 0 } = req.query;

  const filter: any = {};

  if (storeName) {
    filter.storeName = { $regex: new RegExp(storeName as string, 'i') };
  }

  if (ownerId) {
    filter.ownerId = ownerId;
  }

  if (startDate || endDate) {
    filter.deletedAt = {};
    if (startDate) filter.deletedAt.$gte = new Date(startDate as string);
    if (endDate) filter.deletedAt.$lte = new Date(endDate as string);
  }

  const deletedStores = await DeletedStore.find(filter)
    .populate('ownerId', 'name email phone')
    .populate('deletedBy', 'name email')
    .sort({ deletedAt: -1 })
    .limit(Number(limit))
    .skip(Number(skip))
    .lean();

  const total = await DeletedStore.countDocuments(filter);

  return {
    deletedStores,
    total,
    limit: Number(limit),
    skip: Number(skip),
  };
};

// Get popular stores (Top rated nearby)
const getPopularStores = async (req: Request) => {
  const { lat, lng, radius = 15000, limit = 10 } = req.body; // Default 15km
  const Store = (req as any).models.store;

  if (typeof lat !== "number" || typeof lng !== "number") {
    throw new Exception("Latitude and longitude required", Exception.Type.InvalidParam);
  }

  // Use Aggregation for "Top Rated WITHIN Radius"
  const stores = await Store.aggregate([
    {
      $geoNear: {
        near: { type: "Point", coordinates: [lng, lat] },
        distanceField: "_distanceMeters",
        maxDistance: Number(radius),
        query: {
          status: StoreStatus.ACTIVE,
          verified: true,
          "rating.avg": { $exists: true, $ne: null }
        },
        spherical: true
      }
    },
    { $sort: { "rating.avg": -1 } }, // Then sort by rating
    { $limit: Number(limit) }
  ]);

  // Enrich with basic formatting (Google Matrix skipped to save efficiency for popular list, haversine/geoNear is enough)
  const enriched = stores.map((s: any) => {
    const dist = s._distanceMeters;
    s._distanceText = formatDistanceMiles(dist);
    s._durationText = `${Math.ceil(dist / 500)} min`; // Rough estimate
    return s;
  });

  // Attach effective gas station prices for list view (Regular/Midgrade/Diesel cash and credit)
  for (const s of enriched) {
    if (isGasStation(s)) {
      const effective = await computeEffectiveGasStationPrice(req, s._id.toString(), s.gasStationPrice);
      if (effective != null) (s as any).effectiveGasStationPrice = effective;
      const prices = await computeEffectiveGasStationPrices(req, s._id.toString(), s);
      (s as any).effectiveGasStationPrices = prices;
    }
  }

  return enriched;
};

const CONSENSUS_THRESHOLD = 3;

const reportGasPrice = async (req: Request) => {
  const storeId = typeof req.params.id === 'string' ? req.params.id : req.params.id?.[0] ?? '';
  const { price: priceBody, regularCash: rc, regularCredit: rcred, midgradeCash: mc, midgradeCredit: mcred, dieselCash: dc, dieselCredit: dcred } = req.body;
  const user = (req as any).user;
  if (!user || !user._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const legacyPrice = priceBody != null ? Number(priceBody) : NaN;
  const regularCash = rc != null ? Number(rc) : (Number.isFinite(legacyPrice) && legacyPrice >= 0 ? legacyPrice : undefined);
  const regularCredit = rcred != null ? Number(rcred) : undefined;
  const midgradeCash = mc != null ? Number(mc) : undefined;
  const midgradeCredit = mcred != null ? Number(mcred) : undefined;
  const dieselCash = dc != null ? Number(dc) : undefined;
  const dieselCredit = dcred != null ? Number(dcred) : undefined;

  const hasAny = [regularCash, regularCredit, midgradeCash, midgradeCredit, dieselCash, dieselCredit].some(
    (v) => v != null && Number.isFinite(v) && v >= 0
  );
  if (!hasAny) throw new Exception("At least one valid price is required (e.g. regularCash or price)", Exception.Type.InvalidParam);

  const Store = (req as any).models.store;
  const Report = (req as any).models.gasStationPriceReport;
  if (!Report) throw new Exception("Gas price reporting not available", Exception.Type.InternalError);

  const store = await Store.findById(storeId);
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);
  if (!isGasStation(store)) throw new Exception("Store is not a gas station", Exception.Type.InvalidParam);

  const update: any = {};
  if (regularCash != null && Number.isFinite(regularCash) && regularCash >= 0) update.regularCash = regularCash;
  if (regularCredit != null && Number.isFinite(regularCredit) && regularCredit >= 0) update.regularCredit = regularCredit;
  if (midgradeCash != null && Number.isFinite(midgradeCash) && midgradeCash >= 0) update.midgradeCash = midgradeCash;
  if (midgradeCredit != null && Number.isFinite(midgradeCredit) && midgradeCredit >= 0) update.midgradeCredit = midgradeCredit;
  if (dieselCash != null && Number.isFinite(dieselCash) && dieselCash >= 0) update.dieselCash = dieselCash;
  if (dieselCredit != null && Number.isFinite(dieselCredit) && dieselCredit >= 0) update.dieselCredit = dieselCredit;
  if (Number.isFinite(legacyPrice) && legacyPrice >= 0) update.price = legacyPrice;
  else if (regularCash != null && Number.isFinite(regularCash)) update.price = regularCash;

  await Report.findOneAndUpdate(
    { storeId, userId: user._id },
    { $set: update },
    { upsert: true, new: true }
  );

  const reports = await Report.find({ storeId }).lean();
  const fields: { key: keyof GasPriceFields; reportKey: string; storeKey: string }[] = [
    { key: "regularCash", reportKey: "regularCash", storeKey: "gasStationPriceRegularCash" },
    { key: "regularCredit", reportKey: "regularCredit", storeKey: "gasStationPriceRegularCredit" },
    { key: "midgradeCash", reportKey: "midgradeCash", storeKey: "gasStationPriceMidgradeCash" },
    { key: "midgradeCredit", reportKey: "midgradeCredit", storeKey: "gasStationPriceMidgradeCredit" },
    { key: "dieselCash", reportKey: "dieselCash", storeKey: "gasStationPriceDieselCash" },
    { key: "dieselCredit", reportKey: "dieselCredit", storeKey: "gasStationPriceDieselCredit" },
  ];
  for (const { reportKey, storeKey } of fields) {
    const values: number[] = [];
    for (const r of reports) {
      const v = r[reportKey] ?? (reportKey === "regularCash" ? r.price : undefined);
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) continue;
      values.push(n);
    }
    if (values.length < CONSENSUS_THRESHOLD) continue;

    const byVal = new Map<number, number>();
    for (const n of values) {
      byVal.set(n, (byVal.get(n) ?? 0) + 1);
    }
    let consensus: number | undefined;
    let maxCount = 0;
    for (const [v, count] of byVal) {
      if (count >= CONSENSUS_THRESHOLD && count > maxCount) {
        maxCount = count;
        consensus = v;
      }
    }
    // ponytail: 3+ matching reports → that price; else average of all reports for this grade
    const next =
      consensus ??
      Number((values.reduce((sum, n) => sum + n, 0) / values.length).toFixed(2));
    (store as any)[storeKey] = next;
  }
  const newRegularCash = (store as any).gasStationPriceRegularCash ?? (store as any).gasStationPrice;
  if (newRegularCash != null) (store as any).gasStationPrice = newRegularCash;
  await store.save();

  const effectivePrices = await computeEffectiveGasStationPrices(req, storeId, store);
  const singleEffective = await computeEffectiveGasStationPrice(req, storeId, store.gasStationPrice);
  return {
    success: true,
    effectiveGasStationPrice: singleEffective ?? regularCash ?? legacyPrice,
    gasStationPrice: (store as any).gasStationPrice,
    effectiveGasStationPrices: effectivePrices,
  };
};

router.post("/nearby-stores", json(getNearestStores));
router.post("/nearby-popular", json(getPopularStores));
router.get("/locations", json(getUniqueLocations));
router.get("/categories", json(getUniqueCategories));
router.get("/deleted", json(getDeletedStores));
router.post("/", json(add));
router.get("/", json(find));
router.put("/:id/gas-price", json(reportGasPrice));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/verification", json(updateVerification));
router.post("/:id/store-managers", json(addStoreManager));
router.delete("/:id/store-managers/:managerId", json(removeStoreManager));
router.delete("/:id", json(remove));

export { router };