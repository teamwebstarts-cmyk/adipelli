import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IInventory, InventoryStatus } from "@adipeli/shared-types/src/inventory";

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

const add = async (req: Request) => {
  const { storeId, productId, sku, quantity, thresholdLow } = req.body;
  const Inventory = (req as any).models.inventory;

  // Validate required fields
  if (!storeId) {
    throw new Exception("Store ID is required", Exception.Type.InvalidParam);
  }

  // Validate productId - should be an array (can be single item array)
  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  // Convert single productId to array if needed (for backward compatibility)
  const productIds = Array.isArray(productId) ? productId : [productId];
  
  if (productIds.length === 0) {
    throw new Exception("At least one Product ID is required", Exception.Type.InvalidParam);
  }

  if (quantity === undefined || quantity < 0) {
    throw new Exception("Valid quantity is required", Exception.Type.InvalidParam);
  }

  const thresholdValue = thresholdLow !== undefined ? thresholdLow : 0;
  const status = calculateStatus(quantity, thresholdValue);

  const newInventory: Partial<IInventory> = {
    storeId,
    productId: productIds,
    sku,
    quantity,
    thresholdLow: thresholdValue,
    lastUpdatedAt: new Date(),
    status,
  };

  try {
    // Check if inventory entry already exists for this store with any of these products
    // Using $in to check if any productId in the array matches existing inventory
    const existingInventory = await Inventory.findOne({
      storeId,
      productId: { $in: productIds },
    });

    if (existingInventory) {
      throw new Exception("Inventory entry already exists for this store with one or more of these products", Exception.Type.InvalidParam);
    }

    // Save the inventory to the database
    const inventoryInstance = new Inventory(newInventory);
    const savedInventory = await inventoryInstance.save();

    return savedInventory;
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Inventory creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const Inventory = (req as any).models.inventory;
  const { storeId, productId, status, minQuantity, maxQuantity } = req.query;

  // Build filter object
  const filter: any = {};
  if (storeId) filter.storeId = storeId;
  // For productId, use $in to find inventories that contain this productId in their array
  if (productId) {
    filter.productId = { $in: Array.isArray(productId) ? productId : [productId] };
  }
  if (status) filter.status = status;

  // Quantity range filter
  if (minQuantity || maxQuantity) {
    filter.quantity = {};
    if (minQuantity) filter.quantity.$gte = parseInt(minQuantity as string);
    if (maxQuantity) filter.quantity.$lte = parseInt(maxQuantity as string);
  }

  const inventories = await Inventory.find(filter)
    .populate('storeId', 'name ownerId verified')
    .populate('productId', 'name productId price category brand description barcode variants');
  return inventories;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Inventory = (req as any).models.inventory;
  const inventory = await Inventory.findById(id)
    .populate('storeId', 'name ownerId verified')
    .populate('productId', 'name productId price category brand description barcode variants');

  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  return inventory;
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { sku, quantity, thresholdLow, productId } = req.body;
  const Inventory = (req as any).models.inventory;

  const inventory = await Inventory.findById(id);
  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  if (sku !== undefined) inventory.sku = sku;
  if (quantity !== undefined) {
    if (quantity < 0) {
      throw new Exception("Quantity cannot be negative", Exception.Type.InvalidParam);
    }
    inventory.quantity = quantity;
  }
  if (thresholdLow !== undefined) inventory.thresholdLow = thresholdLow;
  
  // Update productId array if provided
  if (productId !== undefined) {
    const productIds = Array.isArray(productId) ? productId : [productId];
    if (productIds.length === 0) {
      throw new Exception("At least one Product ID is required", Exception.Type.InvalidParam);
    }
    inventory.productId = productIds;
  }

  // Recalculate status based on new values
  inventory.status = calculateStatus(inventory.quantity, inventory.thresholdLow);
  inventory.lastUpdatedAt = new Date();

  const updatedInventory = await inventory.save();
  return updatedInventory;
};

const updateQuantity = async (req: Request) => {
  const { id } = req.params;
  const { quantity, operation } = req.body;
  const Inventory = (req as any).models.inventory;

  if (quantity === undefined || quantity < 0) {
    throw new Exception("Valid quantity is required", Exception.Type.InvalidParam);
  }

  const inventory = await Inventory.findById(id);
  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  // Handle different operations: 'set', 'add', 'subtract'
  let newQuantity = inventory.quantity;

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

  inventory.quantity = newQuantity;
  inventory.status = calculateStatus(inventory.quantity, inventory.thresholdLow);
  inventory.lastUpdatedAt = new Date();

  await inventory.save();

  return inventory;
};

const updateStatus = async (req: Request) => {
  const { id } = req.params;
  const { status } = req.body;
  const Inventory = (req as any).models.inventory;

  if (!status || !Object.values(InventoryStatus).includes(status)) {
    throw new Exception("Valid status is required (in_stock, low_stock, out_of_stock)", Exception.Type.InvalidParam);
  }

  const inventory = await Inventory.findById(id);
  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  inventory.status = status;
  inventory.lastUpdatedAt = new Date();
  await inventory.save();

  return inventory;
};

const remove = async (req: Request) => {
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
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/quantity", json(updateQuantity));
router.put("/:id/status", json(updateStatus));
router.delete("/:id", json(remove));

export { router, add };

