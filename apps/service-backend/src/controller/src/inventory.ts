import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { InventoryStatus } from "@adipeli/shared-types/src/inventory";
import { UserRole } from "@adipeli/shared-types/src/user";
import { Types } from "mongoose";
import {
  sendLowStockAlert,
  sendOutOfStockAlert,
  removeStockAlertsForProduct,
  getStoreNotificationRecipients,
  sendNotificationToUser,
} from "./helper/pushNotification";
import { bucket, bucketName } from "../../config/storage";
import { routeParamId } from "../../utils/src/routeParams";

const router = express.Router();

const canManageStore = (user: any, store: any): boolean => {
  if (!user?._id || !store) return false;
  if (user.role === UserRole.ADMIN) return true;
  const uid = user._id.toString();
  if (store.ownerId?.toString() === uid) return true;
  if (Array.isArray(store.storeManagers) && store.storeManagers.some((m: any) => (m?.toString?.() ?? String(m)) === uid)) {
    return true;
  }
  return false;
};

// Helper to sign a single URL
const signDocumentUrl = async (url: string | undefined): Promise<string | undefined> => {
  if (!url) return undefined;

  // Check if it's a GCS URL
  if (typeof url !== 'string' || !url.includes('storage.googleapis.com')) return url;

  try {
    // Extract filename from URL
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

// Helper to sign all images in populated inventory products
const signInventoryProductImages = async (inventory: any) => {
  if (!inventory) return inventory;

  // Handle Mongoose document -> Object conversion if needed
  const inv = inventory.toObject ? inventory.toObject() : { ...inventory };

  if (inv.products && Array.isArray(inv.products)) {
    for (const product of inv.products) {
      // productId is the populated product data
      if (product.productId && product.productId.images && Array.isArray(product.productId.images)) {
        product.productId.images = await Promise.all(
          product.productId.images.map((img: string) => signDocumentUrl(img))
        );
      }
    }
  }

  return inv;
};

// Helper function to calculate inventory status
const calculateStatus = (quantity: number, thresholdLow: number): InventoryStatus => {
  if (quantity === 0) {
    return InventoryStatus.OUT_OF_STOCK;
  } else if (quantity <= thresholdLow) {
    return InventoryStatus.LOW_STOCK;
  } else {
    return InventoryStatus.IN_STOCK;
  }
};

// Helper function to send stock alerts when status changes or remove them when stock is replenished
const sendStockAlertIfNeeded = async (
  previousStatus: InventoryStatus | undefined,
  newStatus: InventoryStatus,
  storeId: any,
  productName: string,
  currentStock: number,
  threshold: number,
  req: Request
) => {
  // No change in status - nothing to do
  if (previousStatus === newStatus) return;

  const Store = (req as any).models.store;
  const User = (req as any).models.user;
  const Notification = (req as any).models.notification;

  try {
    // Get store and all recipients (owner + store managers)
    const store = await Store.findById(storeId);
    const recipients = await getStoreNotificationRecipients(Store, User, store || {});
    if (recipients.length === 0) return;

    // Case 1: Status IMPROVED to IN_STOCK - remove existing stock alerts for all recipients
    if (newStatus === InventoryStatus.IN_STOCK) {
      for (const { userId } of recipients) {
        await removeStockAlertsForProduct(Notification, userId, productName);
      }
      return;
    }

    // Case 2: Status WORSENED - send new alert to all recipients
    if (newStatus === InventoryStatus.OUT_OF_STOCK) {
      for (const { userId, pushToken } of recipients) {
        await removeStockAlertsForProduct(Notification, userId, productName);
        await sendOutOfStockAlert(Notification, userId, pushToken, productName);
      }
    } else if (newStatus === InventoryStatus.LOW_STOCK) {
      if (previousStatus === InventoryStatus.OUT_OF_STOCK) {
        for (const { userId } of recipients) {
          await removeStockAlertsForProduct(Notification, userId, productName);
        }
      }
      for (const { userId, pushToken } of recipients) {
        await sendLowStockAlert(Notification, userId, pushToken, productName, currentStock, threshold);
      }
    }
  } catch (error) {
    console.error('[Inventory] Error sending stock alert:', error);
    // Don't throw - notification failure shouldn't block inventory update
  }
};

/** One notification per recipient instead of N× per-SKU alerts (used after multi-line bulk save). */
const sendBulkInventoryStockDigest = async (
  req: Request,
  storeId: any,
  counts: { low: number; oos: number; totalLines: number }
) => {
  const Store = (req as any).models.store;
  const User = (req as any).models.user;
  const Notification = (req as any).models.notification;
  try {
    const store = await Store.findById(storeId).lean();
    if (!store) return;
    const recipients = await getStoreNotificationRecipients(Store, User, store || {});
    if (recipients.length === 0) return;

    const parts: string[] = [];
    if (counts.oos > 0) parts.push(`${counts.oos} out of stock`);
    if (counts.low > 0) parts.push(`${counts.low} low stock`);
    const body = `Inventory bulk update (${counts.totalLines} products). ${parts.join(
      ", "
    )}. Open the app for details.`;

    await Promise.all(
      recipients.map(({ userId, pushToken }) =>
        sendNotificationToUser(Notification, userId, pushToken, {
          title: "Inventory stock summary",
          body,
          data: {
            type: "bulk_stock_digest",
            outOfStock: String(counts.oos),
            lowStock: String(counts.low),
            totalLines: String(counts.totalLines),
          },
        })
      )
    );
  } catch (error) {
    console.error("[Inventory] Error sending bulk stock digest:", error);
  }
};

// Normalize a productId param (could be ObjectId or productId string)
const normalizeProductId = (productId: string) => {
  if (!productId) return null;
  return Types.ObjectId.isValid(productId) ? new Types.ObjectId(productId) : productId;
};

// Record inventory snapshot for history/charts (non-blocking)
const recordInventoryHistory = async (
  req: Request,
  storeId: Types.ObjectId,
  inventoryId: Types.ObjectId,
  productId: Types.ObjectId,
  quantity: number,
  thresholdLow: number,
  status: InventoryStatus
) => {
  try {
    const InventoryHistory = (req as any).models.inventoryHistory;
    if (!InventoryHistory) return;
    await InventoryHistory.create({
      storeId,
      inventoryId,
      productId,
      quantity: Math.max(0, quantity),
      thresholdLow,
      status,
      recordedAt: new Date(),
    });
  } catch (err) {
    console.error('[Inventory] Error recording history:', err);
  }
};

// Add or update a product in inventory
const add = async (req: Request) => {
  const { storeId, productId, quantity, thresholdLow } = req.body;
  const Inventory = (req as any).models.inventory;
  const Product = (req as any).models.product;

  // Validate required fields
  if (!storeId) {
    throw new Exception("Store ID is required", Exception.Type.InvalidParam);
  }

  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  if (quantity === undefined || quantity < 0) {
    throw new Exception("Valid quantity is required", Exception.Type.InvalidParam);
  }

  // Verify product exists (allow lookup by _id or productId)
  const productMatch = Types.ObjectId.isValid(productId)
    ? { $or: [{ _id: new Types.ObjectId(productId) }, { productId }] }
    : { productId };

  const product = await Product.findOne(productMatch).lean().exec();
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  const thresholdValue = thresholdLow !== undefined ? thresholdLow : 0;
  const status = calculateStatus(quantity, thresholdValue);

  try {
    // Find existing inventory by storeId. Use findOne to handle existing doc and create if absent
    let inventory = await Inventory.findOne({ storeId });

    if (!inventory) {
      try {
        inventory = new Inventory({
          storeId,
          products: [],
          lastUpdatedAt: new Date(),
        });
        await inventory.save();
      } catch (createErr: any) {
        // Duplicate key may happen if concurrent request created it
        if (createErr.code === 11000) {
          inventory = await Inventory.findOne({ storeId });
          if (!inventory) {
            throw new Exception("Failed to create or find inventory for this store", Exception.Type.InternalError);
          }
        } else {
          throw createErr;
        }
      }
    }

    // Product match in inventory: try by ObjectId or productId string
    const productIndex = inventory.products.findIndex((p: any) => {
      try {
        // p.productId might be ObjectId
        return String(p.productId) === String(product._id) || String(p.productId) === String(product.productId) || String(p.productId) === String(productId);
      } catch (e) {
        return false;
      }
    });

    // Store previous status for notification check
    const previousStatus = productIndex !== -1 ? inventory.products[productIndex].status : undefined;

    if (productIndex !== -1) {
      inventory.products[productIndex].quantity = quantity;
      inventory.products[productIndex].thresholdLow = thresholdValue;
      inventory.products[productIndex].status = status;
    } else {
      inventory.products.push({
        productId: product._id,
        quantity,
        thresholdLow: thresholdValue,
        status,
      });
    }

    inventory.lastUpdatedAt = new Date();
    const savedInventory = await inventory.save();

    const productEntry = savedInventory.products.find(
      (p: any) => String(p.productId) === String(product._id) || String(p.productId) === String(productId)
    );
    if (productEntry) {
      await recordInventoryHistory(
        req,
        savedInventory.storeId,
        savedInventory._id,
        productEntry.productId,
        productEntry.quantity,
        productEntry.thresholdLow,
        productEntry.status
      );
    }

    // Send stock alert if status changed
    await sendStockAlertIfNeeded(
      previousStatus,
      status,
      storeId,
      product.name || 'Unknown Product',
      quantity,
      thresholdValue,
      req
    );

    // Populate product and store for the response like you had
    await savedInventory.populate('products.productId', 'name productId price category brand description barcode variants images tag');
    await savedInventory.populate('storeId', 'name ownerId verified location metadata rating');

    // Sign product images before returning
    return await signInventoryProductImages(savedInventory);
  } catch (err: any) {
    console.error('[Inventory Add] Error:', err);
    // Retry flow in case of duplicate key
    if (err.code === 11000) {
      try {
        const existingInventory = await Inventory.findOne({ storeId });
        if (existingInventory) {
          const productIndex = existingInventory.products.findIndex(
            (p: any) => String(p.productId) === String(productId) || String(p.productId) === String((req.body.productId || ""))
          );

          if (productIndex !== -1) {
            existingInventory.products[productIndex].quantity = quantity;
            existingInventory.products[productIndex].thresholdLow = thresholdLow !== undefined ? thresholdLow : existingInventory.products[productIndex].thresholdLow;
            existingInventory.products[productIndex].status = calculateStatus(existingInventory.products[productIndex].quantity, existingInventory.products[productIndex].thresholdLow);
          } else {
            existingInventory.products.push({
              productId: normalizeProductId(productId) || productId,
              quantity,
              thresholdLow: thresholdLow !== undefined ? thresholdLow : 0,
              status,
            });
          }

          existingInventory.lastUpdatedAt = new Date();
          const savedInventory = await existingInventory.save();

          const productEntry = savedInventory.products.find(
            (p: any) => String(p.productId) === String(productId) || String(p.productId) === String((req.body.productId || ""))
          );
          if (productEntry) {
            await recordInventoryHistory(
              req,
              savedInventory.storeId,
              savedInventory._id,
              productEntry.productId,
              productEntry.quantity,
              productEntry.thresholdLow,
              productEntry.status
            );
          }

          await savedInventory.populate('products.productId', 'name productId price category brand description barcode variants images tag');
          await savedInventory.populate('storeId', 'name ownerId verified location metadata rating');

          // Sign product images before returning
          return await signInventoryProductImages(savedInventory);
        }
      } catch (retryErr: any) {
        console.error('[Inventory Add] Retry failed:', retryErr);
        throw new Exception(`Inventory operation failed: ${retryErr.message}`, Exception.Type.InternalError);
      }
    }
    throw new Exception(`Inventory operation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

type BulkAddItem = {
  productId: string;
  quantity: number;
  thresholdLow?: number;
  /** If true and the product is already in this store inventory, add `quantity` to the existing stock (same as PUT .../quantity with operation "add"). Otherwise the line quantity is set to `quantity` (same as POST /). */
  mergeQuantity?: boolean;
};

/** Add or update many products in one request (single DB round-trip for the inventory document). */
const bulkAdd = async (req: Request) => {
  const { storeId, items } = req.body as { storeId?: string; items?: BulkAddItem[] };
  const Inventory = (req as any).models.inventory;
  const Product = (req as any).models.product;

  if (!storeId) {
    throw new Exception("Store ID is required", Exception.Type.InvalidParam);
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new Exception("items must be a non-empty array", Exception.Type.InvalidParam);
  }

  const errors: { productId: string; message: string }[] = [];

  const uniqueRawIds = [...new Set(items.map((i) => String(i.productId ?? "").trim()).filter(Boolean))];
  const orConditions: any[] = [];
  for (const rid of uniqueRawIds) {
    if (Types.ObjectId.isValid(rid)) {
      orConditions.push({ _id: new Types.ObjectId(rid) });
      orConditions.push({ productId: rid });
    } else {
      orConditions.push({ productId: rid });
    }
  }

  const productDocs =
    orConditions.length > 0
      ? await Product.find({ $or: orConditions }).lean().exec()
      : [];

  const resolveRawToProduct = (rawId: string): any | null => {
    const rid = String(rawId).trim();
    if (!rid) return null;
    for (const p of productDocs) {
      if (String(p._id) === rid || String(p.productId) === rid) {
        return p;
      }
    }
    return null;
  };

  type Agg = { product: any; quantity: number; thresholdLow: number; mergeQuantity: boolean };
  const aggregated = new Map<string, Agg>();

  for (const row of items) {
    const rawPid = row.productId;
    if (rawPid === undefined || rawPid === null || String(rawPid).trim() === "") {
      errors.push({ productId: String(rawPid), message: "Product ID is required" });
      continue;
    }
    if (row.quantity === undefined || row.quantity < 0 || !Number.isFinite(Number(row.quantity))) {
      errors.push({ productId: String(rawPid), message: "Valid quantity is required" });
      continue;
    }
    const product = resolveRawToProduct(String(rawPid));
    if (!product) {
      errors.push({ productId: String(rawPid), message: "Product not found" });
      continue;
    }
    const key = String(product._id);
    const thresholdValue = row.thresholdLow !== undefined ? row.thresholdLow : 0;
    const merge = Boolean(row.mergeQuantity);
    const prev = aggregated.get(key);
    if (!prev) {
      aggregated.set(key, {
        product,
        quantity: Number(row.quantity),
        thresholdLow: thresholdValue,
        mergeQuantity: merge,
      });
    } else {
      const nextQty = merge ? prev.quantity + Number(row.quantity) : Number(row.quantity);
      aggregated.set(key, {
        product,
        quantity: nextQty,
        thresholdLow: thresholdValue,
        mergeQuantity: merge || prev.mergeQuantity,
      });
    }
  }

  if (aggregated.size === 0) {
    throw new Exception(
      errors.length ? `No valid products to add: ${errors[0].message}` : "No valid products to add",
      Exception.Type.InvalidParam
    );
  }

  let inventory = await Inventory.findOne({ storeId });
  if (!inventory) {
    try {
      inventory = new Inventory({
        storeId,
        products: [],
        lastUpdatedAt: new Date(),
      });
      await inventory.save();
    } catch (createErr: any) {
      if (createErr.code === 11000) {
        inventory = await Inventory.findOne({ storeId });
        if (!inventory) {
          throw new Exception("Failed to create or find inventory for this store", Exception.Type.InternalError);
        }
      } else {
        throw createErr;
      }
    }
  }

  const previousStatusByProductKey = new Map<string, InventoryStatus | undefined>();
  for (const [, agg] of aggregated) {
    const idx = inventory.products.findIndex((p: any) => {
      try {
        return (
          String(p.productId) === String(agg.product._id) ||
          String(p.productId) === String(agg.product.productId)
        );
      } catch {
        return false;
      }
    });
    previousStatusByProductKey.set(
      String(agg.product._id),
      idx !== -1 ? inventory.products[idx].status : undefined
    );
  }

  for (const [, agg] of aggregated) {
    const { product, quantity: incomingQty, thresholdLow, mergeQuantity } = agg;
    const thresholdValue = thresholdLow !== undefined ? thresholdLow : 0;

    const productIndex = inventory.products.findIndex((p: any) => {
      try {
        return (
          String(p.productId) === String(product._id) ||
          String(p.productId) === String(product.productId)
        );
      } catch {
        return false;
      }
    });

    let nextQuantity = incomingQty;
    if (productIndex !== -1 && mergeQuantity) {
      const current = Number(inventory.products[productIndex].quantity) || 0;
      nextQuantity = current + incomingQty;
    }

    const status = calculateStatus(nextQuantity, thresholdValue);

    if (productIndex !== -1) {
      inventory.products[productIndex].quantity = nextQuantity;
      inventory.products[productIndex].thresholdLow = thresholdValue;
      inventory.products[productIndex].status = status;
    } else {
      inventory.products.push({
        productId: product._id,
        quantity: nextQuantity,
        thresholdLow: thresholdValue,
        status,
      });
    }
  }

  inventory.lastUpdatedAt = new Date();
  const savedInventory = await inventory.save();

  const multiLine = aggregated.size > 1;

  await Promise.all(
    [...aggregated.values()].map(async (agg) => {
      const productEntry = savedInventory.products.find(
        (p: any) =>
          String(p.productId) === String(agg.product._id) || String(p.productId) === String(agg.product.productId)
      );
      if (!productEntry) return;
      await recordInventoryHistory(
        req,
        savedInventory.storeId,
        savedInventory._id,
        productEntry.productId,
        productEntry.quantity,
        productEntry.thresholdLow,
        productEntry.status
      );
      if (!multiLine) {
        const previousStatus = previousStatusByProductKey.get(String(agg.product._id));
        await sendStockAlertIfNeeded(
          previousStatus,
          productEntry.status,
          storeId,
          agg.product.name || "Unknown Product",
          productEntry.quantity,
          productEntry.thresholdLow,
          req
        );
      }
    })
  );

  if (multiLine) {
    let low = 0;
    let oos = 0;
    for (const agg of aggregated.values()) {
      const productEntry = savedInventory.products.find(
        (p: any) =>
          String(p.productId) === String(agg.product._id) || String(p.productId) === String(agg.product.productId)
      );
      if (!productEntry) continue;
      const prev = previousStatusByProductKey.get(String(agg.product._id));
      if (prev === productEntry.status) continue;
      if (productEntry.status === InventoryStatus.OUT_OF_STOCK) oos += 1;
      else if (productEntry.status === InventoryStatus.LOW_STOCK) low += 1;
    }
    if (low + oos > 0) {
      await sendBulkInventoryStockDigest(req, storeId, {
        low,
        oos,
        totalLines: aggregated.size,
      });
    }
  }

  await savedInventory.populate(
    "products.productId",
    "name productId price category brand description barcode variants images tag"
  );
  await savedInventory.populate("storeId", "name ownerId verified location metadata rating");

  const signed = await signInventoryProductImages(savedInventory);
  return { inventory: signed, appliedCount: aggregated.size, errors: errors.length ? errors : undefined };
};

// Find inventory by storeId or productId
const find = async (req: Request) => {
  const Inventory = (req as any).models.inventory;
  const { storeId, productId, status, minQuantity, maxQuantity } = req.query;

  // Build filter object
  const filter: any = {};
  if (storeId) filter.storeId = storeId;

  // Filter by productId in products array - allow both ObjectId and string productId
  if (productId) {
    const pid = productId as string;
    if (Types.ObjectId.isValid(pid)) {
      filter["products.productId"] = new Types.ObjectId(pid);
    } else {
      filter["products.productId"] = pid;
    }
  }

  // Filter by status in products array
  if (status) {
    filter["products.status"] = status;
  }

  // Quantity range filter in products array
  if (minQuantity || maxQuantity) {
    filter["products.quantity"] = {};
    if (minQuantity) filter["products.quantity"].$gte = parseInt(minQuantity as string);
    if (maxQuantity) filter["products.quantity"].$lte = parseInt(maxQuantity as string);
  }

  const inventories = await Inventory.find(filter)
    .populate('storeId', 'name ownerId verified location metadata rating')
    .populate('products.productId', 'name productId price category brand description barcode variants images tag');

  // Sign product images for all inventories
  const signedInventories = await Promise.all(
    inventories.map((inv: any) => signInventoryProductImages(inv))
  );

  return signedInventories;
};

// Get inventory by ID
const get = async (req: Request) => {
  const { id } = req.params;
  const Inventory = (req as any).models.inventory;
  const inventory = await Inventory.findById(id)
    .populate('storeId', 'name ownerId verified location metadata rating')
    .populate('products.productId', 'name productId price category brand description barcode variants images tag');

  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  // Sign product images before returning
  return await signInventoryProductImages(inventory);
};

// Get inventory by storeId (convenience method). Optional query params: search, limit, skip (for batch/pagination).
const getByStore = async (req: Request) => {
  const { storeId } = req.params;
  const search = (req.query.search as string)?.trim();
  const limitParam = req.query.limit != null ? parseInt(req.query.limit as string, 10) : null;
  const skipParam = req.query.skip != null ? parseInt(req.query.skip as string, 10) : null;
  const usePagination = limitParam != null && limitParam > 0 && skipParam != null && skipParam >= 0;

  const Inventory = (req as any).models.inventory;
  let inventory = await Inventory.findOne({ storeId })
    .populate('storeId', 'name ownerId verified location metadata rating')
    .populate('products.productId', 'name productId price category brand description barcode sku upc variants images tag')
    .lean();

  if (!inventory) {
    // Return empty inventory structure if not found
    return {
      storeId,
      products: [],
      lastUpdatedAt: new Date(),
      totalProducts: 0,
    };
  }

  // Server-side search: filter products by name, brand, category, sku, upc, barcode (aligned with product find)
  if (search && search.length > 0 && inventory.products && Array.isArray(inventory.products)) {
    const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const term = new RegExp(escapeRegex(search), 'i');
    (inventory as any).products = inventory.products.filter((p: any) => {
      const prod = p?.productId;
      if (!prod || typeof prod !== 'object') return false;
      const name = String(prod.name ?? '').trim();
      const brand = String(prod.brand ?? '').trim();
      const category = String(prod.category ?? '').trim();
      const sku = String(prod.sku ?? '').trim();
      const upc = String(prod.upc ?? '').trim();
      const barcode = String(prod.barcode ?? '').trim();
      return term.test(name) || term.test(brand) || term.test(category) || term.test(sku) || term.test(upc) || term.test(barcode);
    });
  }

  const products = (inventory as any).products || [];
  const totalProducts = products.length;

  // Pagination: return only a slice for batch loading (smaller payload, fewer image signings, better UX)
  if (usePagination && products.length > 0) {
    const skip = Math.max(0, skipParam);
    const limit = Math.min(100, Math.max(1, limitParam));
    (inventory as any).products = products.slice(skip, skip + limit);
  }
  (inventory as any).totalProducts = totalProducts;

  // Sign product images before returning
  return await signInventoryProductImages(inventory);
};

/** Aggregated cost / retail / margin for dashboard (owners & managers only). */
const getMarginSummary = async (req: Request) => {
  const user = (req as any).user;
  if (!user?._id) throw new Exception("Unauthorized", Exception.Type.AuthFailed);

  const storeIdRaw = req.params.storeId;
  const storeId = Array.isArray(storeIdRaw) ? storeIdRaw[0] : storeIdRaw;
  if (!storeId || typeof storeId !== "string") throw new Exception("storeId is required", Exception.Type.InvalidParam);

  const Store = (req as any).models.store;
  const Inventory = (req as any).models.inventory;
  const Product = (req as any).models.product;
  const StoreProductConfig = (req as any).models.storeProductConfig;

  const store = await Store.findById(storeId).lean();
  if (!store) throw new Exception("Store not found", Exception.Type.NotFound);
  if (!canManageStore(user, store)) {
    throw new Exception("Forbidden", Exception.Type.AuthFailed);
  }

  const storeOid = new Types.ObjectId(storeId);
  const inventory = await Inventory.findOne({ storeId: storeOid }).lean();
  if (!inventory?.products?.length) {
    return {
      totalInventoryValue: 0,
      totalValueCostPrice: 0,
      totalValueSellingPrice: 0,
      potentialGrossProfit: 0,
      totalSku: 0,
      totalUnits: 0,
      averageMarginPercent: 0,
    };
  }

  const lines = inventory.products as any[];
  const uniqueOidList = [
    ...new Set(
      lines.map((line) => {
        const raw = line.productId;
        const id = raw && typeof raw === "object" && raw._id ? raw._id : raw;
        return String(id);
      })
    ),
  ].filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  const [configs, products] = await Promise.all([
    StoreProductConfig.find({ storeId: storeOid, productId: { $in: uniqueOidList } }).lean().exec(),
    Product.find({ _id: { $in: uniqueOidList } }).select("price").lean().exec(),
  ]);

  const configByPid = new Map<string, any>();
  for (const c of configs as any[]) {
    configByPid.set(String(c.productId), c);
  }
  const productByPid = new Map<string, any>();
  for (const p of products as any[]) {
    productByPid.set(String(p._id), p);
  }

  let totalCost = 0;
  let totalSelling = 0;
  let totalUnits = 0;

  for (const line of lines) {
    const raw = line.productId;
    const pid = String(raw && typeof raw === "object" && raw._id ? raw._id : raw);
    const qty = Math.max(0, Number(line.quantity) || 0);
    if (qty <= 0) continue;

    const cfg = configByPid.get(pid);
    const prod = productByPid.get(pid);
    let unitSell = 0;
    if (cfg?.productPrice != null && Number.isFinite(Number(cfg.productPrice))) {
      unitSell = Number(cfg.productPrice);
    } else if (prod?.price != null && Number.isFinite(Number(prod.price))) {
      unitSell = Number(prod.price);
    }

    let unitCost = 0;
    if (cfg?.costPrice != null && Number.isFinite(Number(cfg.costPrice))) {
      unitCost = Number(cfg.costPrice);
    }

    totalCost += unitCost * qty;
    totalSelling += unitSell * qty;
    totalUnits += qty;
  }

  const totalSku = lines.length;
  const profit = totalSelling - totalCost;
  const avgMargin = totalSelling > 0 ? (profit / totalSelling) * 100 : 0;

  return {
    totalInventoryValue: Math.round(totalSelling * 100) / 100,
    totalValueCostPrice: Math.round(totalCost * 100) / 100,
    totalValueSellingPrice: Math.round(totalSelling * 100) / 100,
    potentialGrossProfit: Math.round(profit * 100) / 100,
    totalSku,
    totalUnits,
    averageMarginPercent: Math.round(avgMargin * 100) / 100,
  };
};

// Update a specific product in inventory
const update = async (req: Request) => {
  const { id } = req.params;
  const { productId, quantity, thresholdLow } = req.body;
  const Inventory = (req as any).models.inventory;

  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  const inventory = await Inventory.findById(id);
  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  // Find the product in the products array (support both objectid & string)
  const productIndex = inventory.products.findIndex(
    (p: any) => String(p.productId) === String(productId)
  );

  if (productIndex === -1) {
    throw new Exception("Product not found in inventory", Exception.Type.NotFound);
  }

  // Update product fields
  if (quantity !== undefined) {
    if (quantity < 0) {
      throw new Exception("Quantity cannot be negative", Exception.Type.InvalidParam);
    }
    inventory.products[productIndex].quantity = quantity;
  }

  if (thresholdLow !== undefined) {
    inventory.products[productIndex].thresholdLow = thresholdLow;
  }

  // Recalculate status based on new values
  const currentQuantity = inventory.products[productIndex].quantity;
  const currentThreshold = inventory.products[productIndex].thresholdLow;
  inventory.products[productIndex].status = calculateStatus(currentQuantity, currentThreshold);

  inventory.lastUpdatedAt = new Date();

  const updatedInventory = await inventory.save();

  const productEntry = updatedInventory.products[productIndex];
  if (productEntry) {
    await recordInventoryHistory(
      req,
      updatedInventory.storeId,
      updatedInventory._id,
      productEntry.productId,
      productEntry.quantity,
      productEntry.thresholdLow,
      productEntry.status
    );
  }

  // Populate for response
  await updatedInventory.populate('products.productId', 'name productId price category brand description barcode variants images tag');
  await updatedInventory.populate('storeId', 'name ownerId verified location metadata rating');

  // Sign product images before returning
  return await signInventoryProductImages(updatedInventory);
};

// Update quantity for a specific product
const updateQuantity = async (req: Request) => {
  const { id, productId } = req.params;
  const { quantity, operation } = req.body;
  const Inventory = (req as any).models.inventory;
  const Product = (req as any).models.product;

  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  if (quantity === undefined || quantity < 0) {
    throw new Exception("Valid quantity is required", Exception.Type.InvalidParam);
  }

  // Get the current state to calculate new quantity
  const inventory = await Inventory.findById(id);
  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  // Find the product in the products array
  const productIndex = inventory.products.findIndex(
    (p: any) => String(p.productId) === String(productId)
  );

  if (productIndex === -1) {
    // Product might have been removed by a concurrent request - this is not an error
    // Just return the current inventory state
    console.log('[updateQuantity] Product already removed from inventory, returning current state');
    await inventory.populate('products.productId', 'name productId price category brand description barcode variants images tag');
    await inventory.populate('storeId', 'name ownerId verified location metadata rating');
    const signedInventory = await signInventoryProductImages(inventory);
    return { ...signedInventory, productAlreadyRemoved: true };
  }

  // Store previous status for notification check
  const previousStatus = inventory.products[productIndex].status;
  const currentQuantityInDb = inventory.products[productIndex].quantity;
  const thresholdLow = inventory.products[productIndex].thresholdLow;
  const originalProductId = inventory.products[productIndex].productId;

  // Get product name from Product collection (more reliable than populate during race conditions)
  let productName = 'Unknown Product';
  try {
    const productRecord = await Product.findById(productId).lean();
    if (productRecord) {
      productName = productRecord.name || 'Unknown Product';
    }
  } catch (err) {
    console.log('[updateQuantity] Could not fetch product name:', err);
  }

  // Handle different operations: 'set', 'add', 'subtract'
  let newQuantity = currentQuantityInDb;

  if (operation === "add") {
    newQuantity += quantity;
  } else if (operation === "subtract") {
    newQuantity -= quantity;
    // Allow quantity to go to 0 or below - we'll handle removal below
    if (newQuantity < 0) {
      newQuantity = 0;
    }
  } else {
    // Default to 'set' operation
    newQuantity = quantity;
  }

  // If quantity becomes 0 or less, set to 0 and mark as OUT_OF_STOCK (keep product in inventory)
  if (newQuantity < 0) {
    newQuantity = 0;
  }

  // Update quantity using atomic operation (including 0 = Out of Stock)
  const newStatus = calculateStatus(newQuantity, thresholdLow);

  try {
    const updateResult = await Inventory.findOneAndUpdate(
      {
        _id: id,
        'products.productId': originalProductId
      },
      {
        $set: {
          'products.$.quantity': newQuantity,
          'products.$.status': newStatus,
          lastUpdatedAt: new Date()
        }
      },
      { new: true }
    );

    if (!updateResult) {
      // Product might have been removed by a concurrent request
      console.log('[updateQuantity] Product was removed during update, fetching current state');
      const currentInventory = await Inventory.findById(id)
        .populate('products.productId', 'name productId price category brand description barcode variants images tag')
        .populate('storeId', 'name ownerId verified location metadata rating');
      if (currentInventory) {
        const signedInventory = await signInventoryProductImages(currentInventory);
        return { ...signedInventory, productAlreadyRemoved: true };
      }
      throw new Exception("Inventory not found", Exception.Type.NotFound);
    }

    await recordInventoryHistory(req, updateResult.storeId, updateResult._id, originalProductId, newQuantity, thresholdLow, newStatus);

    // Populate for response
    await updateResult.populate('products.productId', 'name productId price category brand description barcode variants images tag');
    await updateResult.populate('storeId', 'name ownerId verified location metadata rating');

    // Send stock alert if status changed (don't await to avoid blocking)
    if (previousStatus !== newStatus) {
      sendStockAlertIfNeeded(
        previousStatus,
        newStatus,
        updateResult.storeId,
        productName,
        newQuantity,
        thresholdLow,
        req
      ).catch(err => console.error('[updateQuantity] Error sending stock alert:', err));
    }

    // Sign product images before returning
    return await signInventoryProductImages(updateResult);
  } catch (err: any) {
    console.error('[updateQuantity] Error updating quantity:', err);
    // If error during update, return current state instead of throwing
    const currentInventory = await Inventory.findById(id)
      .populate('products.productId', 'name productId price category brand description barcode variants images tag')
      .populate('storeId', 'name ownerId verified location metadata rating');
    if (currentInventory) {
      const signedInventory = await signInventoryProductImages(currentInventory);
      return signedInventory;
    }
    throw err;
  }
};

// Update status for a specific product
const updateStatus = async (req: Request) => {
  const { id, productId } = req.params;
  const { status } = req.body;
  const Inventory = (req as any).models.inventory;

  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  if (!status || !Object.values(InventoryStatus).includes(status)) {
    throw new Exception("Valid status is required (in_stock, low_stock, out_of_stock)", Exception.Type.InvalidParam);
  }

  const inventory = await Inventory.findById(id);
  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  // Find the product in the products array
  const productIndex = inventory.products.findIndex(
    (p: any) => String(p.productId) === String(productId)
  );

  if (productIndex === -1) {
    throw new Exception("Product not found in inventory", Exception.Type.NotFound);
  }

  inventory.products[productIndex].status = status;
  inventory.lastUpdatedAt = new Date();
  await inventory.save();

  // Populate for response
  await inventory.populate('products.productId', 'name productId price category brand description barcode variants images tag');
  await inventory.populate('storeId', 'name ownerId verified location metadata rating');

  // Sign product images before returning
  return await signInventoryProductImages(inventory);
};

// Remove a product from inventory
const remove = async (req: Request) => {
  const { id, productId } = req.params;
  const Inventory = (req as any).models.inventory;

  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  const inventory = await Inventory.findById(id);
  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  // Find and remove the product from the products array
  const productIndex = inventory.products.findIndex(
    (p: any) => String(p.productId) === String(productId)
  );

  if (productIndex === -1) {
    throw new Exception("Product not found in inventory", Exception.Type.NotFound);
  }

  inventory.products.splice(productIndex, 1);
  inventory.lastUpdatedAt = new Date();
  await inventory.save();

  return inventory;
};

// Delete entire inventory (for a store)
const deleteInventory = async (req: Request) => {
  const { id } = req.params;
  const Inventory = (req as any).models.inventory;

  const inventory = await Inventory.findByIdAndDelete(id);
  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  return inventory;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function toDateKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Local date key so "today" in user's timezone groups correctly (updates now → today's bucket). */
function toDateKeyLocal(d: Date, tzOffsetMinutes: number): string {
  const localMs = d.getTime() + tzOffsetMinutes * 60 * 1000;
  const t = new Date(localMs);
  const y = t.getUTCFullYear();
  const m = String(t.getUTCMonth() + 1).padStart(2, "0");
  const day = String(t.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Day-of-month (1-31) in user's local timezone. */
function getLocalDayOfMonth(d: Date, tzOffsetMinutes: number): number {
  const localMs = d.getTime() + tzOffsetMinutes * 60 * 1000;
  return new Date(localMs).getUTCDate();
}

/** Local year and month (1-12) for in-month bucket. */
function getLocalYearMonth(d: Date, tzOffsetMinutes: number): { y: number; m: number } {
  const localMs = d.getTime() + tzOffsetMinutes * 60 * 1000;
  const t = new Date(localMs);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1 };
}

function getMonthKey(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

// Get product inventory history for charts (week = by day, month = by week, year = by month)
const getProductHistory = async (req: Request) => {
  const { id: inventoryId, productId } = req.params;
  const inventoryIdStr = Array.isArray(inventoryId) ? inventoryId[0] : inventoryId;
  const productIdStr = Array.isArray(productId) ? productId[0] : productId;
  const period = (req.query.period as string) || "week";
  const month = req.query.month != null ? parseInt(req.query.month as string, 10) : new Date().getUTCMonth() + 1;
  const year = req.query.year != null ? parseInt(req.query.year as string, 10) : new Date().getUTCFullYear();
  const tzOffsetMinutes = req.query.timezoneOffsetMinutes != null ? parseInt(req.query.timezoneOffsetMinutes as string, 10) : null;

  const Inventory = (req as any).models.inventory;
  const InventoryHistory = (req as any).models.inventoryHistory;
  if (!InventoryHistory) {
    return [];
  }

  const inventory = await Inventory.findById(inventoryIdStr).lean();
  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }
  const productInInv = (inventory as any).products?.find((p: any) => String(p.productId) === String(productIdStr));
  const currentQuantity = productInInv ? productInInv.quantity : 0;
  const currentStatus = productInInv ? productInInv.status : InventoryStatus.OUT_OF_STOCK;

  const productIdObj = Types.ObjectId.isValid(productIdStr) ? new Types.ObjectId(productIdStr) : productIdStr;
  let startDate: Date;
  let endDate: Date;
  const now = new Date();

  if (period === "week") {
    if (tzOffsetMinutes != null) {
      const localMs = now.getTime() + tzOffsetMinutes * 60 * 1000;
      const todayLocalStart = Math.floor(localMs / DAY_MS) * DAY_MS;
      const todayLocalEnd = todayLocalStart + DAY_MS - 1;
      startDate = new Date(todayLocalStart - 6 * DAY_MS - tzOffsetMinutes * 60 * 1000);
      endDate = new Date(todayLocalEnd - tzOffsetMinutes * 60 * 1000);
    } else {
      endDate = new Date(now);
      endDate.setUTCHours(23, 59, 59, 999);
      startDate = new Date(endDate.getTime() - 6 * DAY_MS);
      startDate.setUTCHours(0, 0, 0, 0);
    }
  } else if (period === "month") {
    startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
    endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  } else if (period === "year") {
    startDate = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
    endDate = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
  } else {
    throw new Exception("Invalid period (week|month|year)", Exception.Type.InvalidParam);
  }

  const records = await InventoryHistory.find({
    inventoryId: new Types.ObjectId(inventoryIdStr),
    productId: productIdObj,
    recordedAt: { $gte: startDate, $lte: endDate },
  })
    .sort({ recordedAt: 1 })
    .lean();

  type Point = { date: string; label: string; quantity: number; status: string };
  const weekDayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  if (period === "month") {
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const ranges: { start: number; end: number }[] = [
      { start: 1, end: 7 },
      { start: 8, end: 14 },
      { start: 15, end: 21 },
      { start: 22, end: 28 },
    ];
    if (lastDay >= 29) ranges.push({ start: 29, end: lastDay });

    const tz = tzOffsetMinutes ?? 0;
    const byKey: Record<string, { quantity: number; status: string; recordedAt: Date }> = {};
    for (const r of records as any[]) {
      const { y: ry, m: rm } = getLocalYearMonth(r.recordedAt, tz);
      if (ry !== year || rm !== month) continue;
      const day = getLocalDayOfMonth(r.recordedAt, tz);
      let bucketKey: string | null = null;
      for (const { start, end } of ranges) {
        const endInMonth = Math.min(end, lastDay);
        if (day >= start && day <= endInMonth) {
          bucketKey = `${start}-${endInMonth}`;
          break;
        }
      }
      if (!bucketKey) continue;
      if (!byKey[bucketKey] || new Date(r.recordedAt) > new Date(byKey[bucketKey].recordedAt)) {
        byKey[bucketKey] = { quantity: r.quantity, status: r.status, recordedAt: r.recordedAt };
      }
    }

    const points: Point[] = [];
    for (const { start, end } of ranges) {
      const endInMonth = Math.min(end, lastDay);
      const label = `${start}-${endInMonth}`;
      const point = byKey[label];
      if (point) {
        points.push({ date: label, label, quantity: point.quantity, status: point.status });
      }
    }
    return points;
  }

  const byKey: Record<string, { quantity: number; status: string; recordedAt: Date }> = {};
  const useLocal = tzOffsetMinutes != null;
  for (const r of records as any[]) {
    const key =
      period === "week"
        ? useLocal
          ? toDateKeyLocal(r.recordedAt, tzOffsetMinutes)
          : toDateKey(r.recordedAt)
        : getMonthKey(r.recordedAt);
    if (!byKey[key] || new Date(r.recordedAt) > new Date(byKey[key].recordedAt)) {
      byKey[key] = { quantity: r.quantity, status: r.status, recordedAt: r.recordedAt };
    }
  }

  const sortedKeys = Object.keys(byKey).sort();
  const points: Point[] = [];

  if (period === "week") {
    sortedKeys.forEach((key, i) => {
      const [y, m, day] = key.split("-").map(Number);
      const d = new Date(Date.UTC(y, m - 1, day));
      const dayName = weekDayNames[d.getUTCDay()];
      const label = i === 0 ? `${dayName} ${d.getUTCDate()}` : dayName;
      points.push({ date: key, label, quantity: byKey[key].quantity, status: byKey[key].status });
    });
  } else {
    for (const key of sortedKeys) {
      const [, monthPart] = key.split("-");
      const m = parseInt(monthPart, 10);
      points.push({ date: key, label: monthNames[m - 1], quantity: byKey[key].quantity, status: byKey[key].status });
    }
  }

  return points;
};

// Get inventory by productId (across all stores that carry this product).
// Returns the matching product entry per store, with store metadata populated.
const getByProduct = async (req: Request) => {
  const Inventory = (req as any).models.inventory;
  const productId = routeParamId(req.params.productId);
  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  // Match by ObjectId _id or string productId, mirroring the find handler.
  const filter: any = Types.ObjectId.isValid(productId)
    ? { "products.productId": new Types.ObjectId(productId) }
    : { "products.productId": productId };

  const inventories = await Inventory.find(filter)
    .populate('storeId', 'name ownerId verified location metadata rating')
    .populate('products.productId', 'name productId price category brand description barcode variants images tag');

  return Promise.all(inventories.map((inv: any) => signInventoryProductImages(inv)));
};

router.post("/", json(add));
router.post("/bulk", json(bulkAdd));
router.get("/", json(find));
router.get("/by-product/:productId", json(getByProduct));
router.get("/store/:storeId/margin-summary", json(getMarginSummary));
router.get("/store/:storeId", json(getByStore));
router.get("/:id/products/:productId/history", json(getProductHistory));
router.get("/:id", json(get));
router.put("/:id/products/:productId", json(update));
router.put("/:id/products/:productId/quantity", json(updateQuantity));
router.put("/:id/products/:productId/status", json(updateStatus));
router.delete("/:id/products/:productId", json(remove));
router.delete("/:id", json(deleteInventory));

/** Used when a pending catalog product is approved: add the line item using the same rules as POST /inventory. */
const attachProductToStoreInventory = async (
  req: Request,
  payload: { storeId: string; productId: string; quantity: number; thresholdLow: number }
) => {
  const prevBody = req.body;
  (req as any).body = payload;
  try {
    return await add(req);
  } finally {
    (req as any).body = prevBody;
  }
};

export { router, add, attachProductToStoreInventory, updateQuantity };
