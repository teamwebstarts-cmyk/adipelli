import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IInventory, IInventoryProduct, InventoryStatus } from "@adipeli/shared-types/src/inventory";
import { Types } from "mongoose";
import { sendLowStockAlert, sendOutOfStockAlert, removeStockAlertsForProduct } from "./helper/pushNotification";
import { bucket, bucketName } from "../../config/storage";

const router = express.Router();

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
    // Get store to find owner
    const store = await Store.findById(storeId);
    if (!store || !store.ownerId) return;

    // Get owner to get push token
    const owner = await User.findById(store.ownerId);
    if (!owner) return;

    // Case 1: Status IMPROVED to IN_STOCK - remove existing stock alerts
    if (newStatus === InventoryStatus.IN_STOCK) {
      // Stock was replenished - remove low stock and out of stock notifications
      await removeStockAlertsForProduct(
        Notification,
        owner._id.toString(),
        productName
      );
      return;
    }

    // Case 2: Status WORSENED - send new alert
    if (newStatus === InventoryStatus.OUT_OF_STOCK) {
      // First remove any existing low stock alerts for this product
      await removeStockAlertsForProduct(
        Notification,
        owner._id.toString(),
        productName
      );
      // Then send out of stock alert
      await sendOutOfStockAlert(
        Notification,
        owner._id.toString(),
        owner.pushToken,
        productName
      );
    } else if (newStatus === InventoryStatus.LOW_STOCK) {
      // Remove any existing out of stock alerts (if going from OUT_OF_STOCK to LOW_STOCK)
      if (previousStatus === InventoryStatus.OUT_OF_STOCK) {
        await removeStockAlertsForProduct(
          Notification,
          owner._id.toString(),
          productName
        );
      }
      // Send low stock alert
      await sendLowStockAlert(
        Notification,
        owner._id.toString(),
        owner.pushToken,
        productName,
        currentStock,
        threshold
      );
    }
  } catch (error) {
    console.error('[Inventory] Error sending stock alert:', error);
    // Don't throw - notification failure shouldn't block inventory update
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

// Get inventory by storeId (convenience method). Optional query param: search (filters products by name, sku, upc, barcode).
const getByStore = async (req: Request) => {
  const { storeId } = req.params;
  const search = (req.query.search as string)?.trim();
  const Inventory = (req as any).models.inventory;
  const inventory = await Inventory.findOne({ storeId })
    .populate('storeId', 'name ownerId verified location metadata rating')
    .populate('products.productId', 'name productId price category brand description barcode sku upc skuOrUPC variants images tag');

  if (!inventory) {
    // Return empty inventory structure if not found
    return {
      storeId,
      products: [],
      lastUpdatedAt: new Date(),
    };
  }

  // Server-side search: filter products by name, sku, upc, skuOrUPC, barcode
  if (search && search.length > 0 && inventory.products && Array.isArray(inventory.products)) {
    const q = search.toLowerCase();
    const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const term = new RegExp(escapeRegex(q), 'i');
    (inventory as any).products = inventory.products.filter((p: any) => {
      const prod = p.productId;
      if (!prod) return false;
      const name = (typeof prod === 'object' && prod.name) ? String(prod.name) : '';
      const sku = (typeof prod === 'object' && (prod.sku || prod.skuOrUPC)) ? String(prod.sku || prod.skuOrUPC || '') : '';
      const upc = (typeof prod === 'object' && prod.upc) ? String(prod.upc) : '';
      const barcode = (typeof prod === 'object' && prod.barcode) ? String(prod.barcode) : '';
      return term.test(name) || term.test(sku) || term.test(upc) || term.test(barcode);
    });
  }

  // Sign product images before returning
  return await signInventoryProductImages(inventory);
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

  // If quantity becomes 0 or less, remove the product from inventory using atomic $pull
  if (newQuantity <= 0) {
    try {
      // Use atomic $pull to remove the product - this is safe for concurrent operations
      const updateResult = await Inventory.findByIdAndUpdate(
        id,
        {
          $pull: { products: { productId: originalProductId } },
          $set: { lastUpdatedAt: new Date() }
        },
        { new: true }
      );

      if (!updateResult) {
        throw new Exception("Inventory not found during update", Exception.Type.NotFound);
      }

      await recordInventoryHistory(req, updateResult.storeId, updateResult._id, originalProductId, 0, thresholdLow, InventoryStatus.OUT_OF_STOCK);

      // Populate for response
      await updateResult.populate('products.productId', 'name productId price category brand description barcode variants images tag');
      await updateResult.populate('storeId', 'name ownerId verified location metadata rating');

      // Send out of stock notification (don't await to avoid blocking)
      sendStockAlertIfNeeded(
        previousStatus,
        InventoryStatus.OUT_OF_STOCK,
        updateResult.storeId,
        productName,
        0,
        0,
        req
      ).catch(err => console.error('[updateQuantity] Error sending stock alert:', err));

      // Sign product images before returning
      const signedInventory = await signInventoryProductImages(updateResult);
      return { ...signedInventory, productRemoved: true, removedProductName: productName };
    } catch (err: any) {
      console.error('[updateQuantity] Error during product removal:', err);
      // If the product was already removed by another request, just return current state
      const currentInventory = await Inventory.findById(id)
        .populate('products.productId', 'name productId price category brand description barcode variants images tag')
        .populate('storeId', 'name ownerId verified location metadata rating');
      if (currentInventory) {
        const signedInventory = await signInventoryProductImages(currentInventory);
        return { ...signedInventory, productAlreadyRemoved: true };
      }
      throw err;
    }
  }

  // Update quantity using atomic operation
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

router.post("/", json(add));
router.get("/", json(find));
router.get("/store/:storeId", json(getByStore));
router.get("/:id/products/:productId/history", json(getProductHistory));
router.get("/:id", json(get));
router.put("/:id/products/:productId", json(update));
router.put("/:id/products/:productId/quantity", json(updateQuantity));
router.put("/:id/products/:productId/status", json(updateStatus));
router.delete("/:id/products/:productId", json(remove));
router.delete("/:id", json(deleteInventory));

export { router, add };
