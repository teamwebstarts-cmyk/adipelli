import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IInventory, IInventoryProduct, InventoryStatus } from "@adipeli/shared-types/src/inventory";
import { Types } from "mongoose";

const router = express.Router();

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

// Normalize a productId param (could be ObjectId or productId string)
const normalizeProductId = (productId: string) => {
  if (!productId) return null;
  return Types.ObjectId.isValid(productId) ? new Types.ObjectId(productId) : productId;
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

    // Populate product and store for the response like you had
    await savedInventory.populate('products.productId', 'name productId price category brand description barcode variants images');
    await savedInventory.populate('storeId', 'name ownerId verified location metadata rating');

    return savedInventory;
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

          await savedInventory.populate('products.productId', 'name productId price category brand description barcode variants images');
          await savedInventory.populate('storeId', 'name ownerId verified location metadata rating');

          return savedInventory;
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
    .populate('products.productId', 'name productId price category brand description barcode variants images');
  
  return inventories;
};

// Get inventory by ID
const get = async (req: Request) => {
  const { id } = req.params;
  const Inventory = (req as any).models.inventory;
  const inventory = await Inventory.findById(id)
    .populate('storeId', 'name ownerId verified location metadata rating')
    .populate('products.productId', 'name productId price category brand description barcode variants images');

  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  return inventory;
};

// Get inventory by storeId (convenience method)
const getByStore = async (req: Request) => {
  const { storeId } = req.params;
  const Inventory = (req as any).models.inventory;
  const inventory = await Inventory.findOne({ storeId })
    .populate('storeId', 'name ownerId verified location metadata rating')
    .populate('products.productId', 'name productId price category brand description barcode variants images');

  if (!inventory) {
    // Return empty inventory structure if not found
    return {
      storeId,
      products: [],
      lastUpdatedAt: new Date(),
    };
  }

  return inventory;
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
  
  // Populate for response
  await updatedInventory.populate('products.productId', 'name productId price category brand description barcode variants images');
  await updatedInventory.populate('storeId', 'name ownerId verified location metadata rating');

  return updatedInventory;
};

// Update quantity for a specific product
const updateQuantity = async (req: Request) => {
  const { id, productId } = req.params;
  const { quantity, operation } = req.body;
  const Inventory = (req as any).models.inventory;

  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  if (quantity === undefined || quantity < 0) {
    throw new Exception("Valid quantity is required", Exception.Type.InvalidParam);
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

  // Handle different operations: 'set', 'add', 'subtract'
  let newQuantity = inventory.products[productIndex].quantity;

  if (operation === "add") {
    newQuantity += quantity;
  } else if (operation === "subtract") {
    newQuantity -= quantity;
    if (newQuantity < 0) {
      throw new Exception("Quantity cannot be negative after subtraction", Exception.Type.InvalidParam);
    }
  } else {
    // Default to 'set' operation
    newQuantity = quantity;
  }

  inventory.products[productIndex].quantity = newQuantity;
  inventory.products[productIndex].status = calculateStatus(
    newQuantity,
    inventory.products[productIndex].thresholdLow
  );
  inventory.lastUpdatedAt = new Date();

  await inventory.save();

  // Populate for response
  await inventory.populate('products.productId', 'name productId price category brand description barcode variants images');
  await inventory.populate('storeId', 'name ownerId verified location metadata rating');

  return inventory;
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
  await inventory.populate('products.productId', 'name productId price category brand description barcode variants images');
  await inventory.populate('storeId', 'name ownerId verified location metadata rating');

  return inventory;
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

router.post("/", json(add));
router.get("/", json(find));
router.get("/store/:storeId", json(getByStore));
router.get("/:id", json(get));
router.put("/:id/products/:productId", json(update));
router.put("/:id/products/:productId/quantity", json(updateQuantity));
router.put("/:id/products/:productId/status", json(updateStatus));
router.delete("/:id/products/:productId", json(remove));
router.delete("/:id", json(deleteInventory));

export { router, add };
