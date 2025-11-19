import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { InferSchemaType } from "../../models/src";
import { InventoryStatus } from "../../models/src/inventory";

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

  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  if (quantity === undefined || quantity < 0) {
    throw new Exception("Valid quantity is required", Exception.Type.InvalidParam);
  }

  // Define a POJO of type IInventory
  type IInventory = InferSchemaType<typeof Inventory.schema>;

  const thresholdValue = thresholdLow !== undefined ? thresholdLow : 0;
  const status = calculateStatus(quantity, thresholdValue);

  const newInventory: Partial<IInventory> = {
    storeId,
    productId,
    sku,
    quantity,
    thresholdLow: thresholdValue,
    lastUpdatedAt: new Date(),
    status,
  };

  try {
    // Check if inventory entry already exists for this store-product combination
    const existingInventory = await Inventory.findOne({
      storeId,
      productId,
    });

    if (existingInventory) {
      throw new Exception("Inventory entry already exists for this store-product combination", Exception.Type.InvalidParam);
    }

    // Save the inventory to the database
    const inventoryInstance = new Inventory(newInventory);
    const savedInventory = await inventoryInstance.save();

    return {
      inventory: {
        _id: savedInventory._id,
        storeId: savedInventory.storeId,
        productId: savedInventory.productId,
        quantity: savedInventory.quantity,
        thresholdLow: savedInventory.thresholdLow,
        status: savedInventory.status,
      }
    };
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Inventory creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

const bulkAdd = async (req: Request) => {
  const { inventories } = req.body;
  const Inventory = (req as any).models.inventory;

  if (!inventories || inventories.length === 0) {
    throw new Exception("No inventories provided", Exception.Type.InvalidParam);
  }

  type IInventory = InferSchemaType<typeof Inventory.schema>;

  const results: { storeId: string; productId: string; _id: string }[] = [];
  const errors: { storeId?: string; productId?: string; error: string }[] = [];

  for (const inventoryDetails of inventories) {
    try {
      // Validate required fields
      if (!inventoryDetails.storeId) {
        throw new Exception("Store ID is required", Exception.Type.InvalidParam);
      }

      if (!inventoryDetails.productId) {
        throw new Exception("Product ID is required", Exception.Type.InvalidParam);
      }

      if (inventoryDetails.quantity === undefined || inventoryDetails.quantity < 0) {
        throw new Exception("Valid quantity is required", Exception.Type.InvalidParam);
      }

      // Check if inventory already exists
      const existingInventory = await Inventory.findOne({
        storeId: inventoryDetails.storeId,
        productId: inventoryDetails.productId,
      });

      if (existingInventory) {
        throw new Exception("Inventory entry already exists", Exception.Type.InvalidParam);
      }

      const thresholdValue = inventoryDetails.thresholdLow !== undefined ? inventoryDetails.thresholdLow : 0;
      const status = calculateStatus(inventoryDetails.quantity, thresholdValue);

      // Build new inventory object
      const newInventory: Partial<IInventory> = {
        storeId: inventoryDetails.storeId,
        productId: inventoryDetails.productId,
        sku: inventoryDetails.sku,
        quantity: inventoryDetails.quantity,
        thresholdLow: thresholdValue,
        lastUpdatedAt: new Date(),
        status,
      };

      // Save inventory to DB
      const inventoryInstance = new Inventory(newInventory);
      const savedInventory = await inventoryInstance.save();

      results.push({
        storeId: savedInventory.storeId.toString(),
        productId: savedInventory.productId.toString(),
        _id: savedInventory._id.toString()
      });
    } catch (error: any) {
      errors.push({
        storeId: inventoryDetails.storeId,
        productId: inventoryDetails.productId,
        error: error.message
      });
    }
  }

  return { results, errors };
};

const find = async (req: Request) => {
  const Inventory = (req as any).models.inventory;
  const { storeId, productId, status, minQuantity, maxQuantity } = req.query;

  // Build filter object
  const filter: any = {};
  if (storeId) filter.storeId = storeId;
  if (productId) filter.productId = productId;
  if (status) filter.status = status;

  // Quantity range filter
  if (minQuantity || maxQuantity) {
    filter.quantity = {};
    if (minQuantity) filter.quantity.$gte = parseInt(minQuantity as string);
    if (maxQuantity) filter.quantity.$lte = parseInt(maxQuantity as string);
  }

  const inventories = await Inventory.find(filter)
    .populate('storeId', 'name ownerId verified')
    .populate('productId', 'name productId price category');
  return inventories;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Inventory = (req as any).models.inventory;
  const inventory = await Inventory.findById(id)
    .populate('storeId', 'name ownerId verified')
    .populate('productId', 'name productId price category');

  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  return inventory;
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { sku, quantity, thresholdLow } = req.body;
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

  return { 
    message: "Inventory quantity updated successfully", 
    quantity: inventory.quantity,
    status: inventory.status
  };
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

  return { message: "Inventory status updated successfully", status };
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Inventory = (req as any).models.inventory;

  const inventory = await Inventory.findByIdAndDelete(id);
  if (!inventory) {
    throw new Exception("Inventory not found", Exception.Type.NotFound);
  }

  return { message: "Inventory deleted successfully", _id: id };
};

router.post("/", json(add));
router.post("/bulk", json(bulkAdd));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/quantity", json(updateQuantity));
router.put("/:id/status", json(updateStatus));
router.delete("/:id", json(remove));

export { router, add };

