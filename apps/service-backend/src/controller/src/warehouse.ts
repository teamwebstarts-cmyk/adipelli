import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { InferSchemaType } from "../../models/src";

const router = express.Router();

const add = async (req: Request) => {
  const { name, location, contact, stockSyncAt, metadata } = req.body;
  const Warehouse = (req as any).models.warehouse;

  // Validate required fields
  if (!name) {
    throw new Exception("Warehouse name is required", Exception.Type.InvalidParam);
  }

  // Define a POJO of type IWarehouse
  type IWarehouse = InferSchemaType<typeof Warehouse.schema>;

  const newWarehouse: Partial<IWarehouse> = {
    name,
    location: location || {},
    contact: contact || {},
    stockSyncAt: stockSyncAt ? new Date(stockSyncAt) : undefined,
    metadata: metadata || {},
  };

  try {
    // Check if warehouse with same name already exists
    const existingWarehouse = await Warehouse.findOne({
      name: { $regex: new RegExp(`^${name}$`, 'i') }
    });

    if (existingWarehouse) {
      throw new Exception("Warehouse with this name already exists", Exception.Type.InvalidParam);
    }

    // Save the warehouse to the database
    const warehouseInstance = new Warehouse(newWarehouse);
    const savedWarehouse = await warehouseInstance.save();

    return {
      warehouse: {
        _id: savedWarehouse._id,
        name: savedWarehouse.name,
        location: savedWarehouse.location,
        contact: savedWarehouse.contact,
      }
    };
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Warehouse creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

const bulkAdd = async (req: Request) => {
  const { warehouses } = req.body;
  const Warehouse = (req as any).models.warehouse;

  if (!warehouses || warehouses.length === 0) {
    throw new Exception("No warehouses provided", Exception.Type.InvalidParam);
  }

  type IWarehouse = InferSchemaType<typeof Warehouse.schema>;

  const results: { name: string; _id: string }[] = [];
  const errors: { name?: string; error: string }[] = [];

  for (const warehouseDetails of warehouses) {
    try {
      // Validate required fields
      if (!warehouseDetails.name) {
        throw new Exception("Warehouse name is required", Exception.Type.InvalidParam);
      }

      // Check if warehouse already exists
      const existingWarehouse = await Warehouse.findOne({
        name: { $regex: new RegExp(`^${warehouseDetails.name}$`, 'i') }
      });

      if (existingWarehouse) {
        throw new Exception("Warehouse already exists", Exception.Type.InvalidParam);
      }

      // Build new warehouse object
      const newWarehouse: Partial<IWarehouse> = {
        name: warehouseDetails.name,
        location: warehouseDetails.location || {},
        contact: warehouseDetails.contact || {},
        stockSyncAt: warehouseDetails.stockSyncAt ? new Date(warehouseDetails.stockSyncAt) : undefined,
        metadata: warehouseDetails.metadata || {},
      };

      // Save warehouse to DB
      const warehouseInstance = new Warehouse(newWarehouse);
      const savedWarehouse = await warehouseInstance.save();

      results.push({
        name: savedWarehouse.name,
        _id: savedWarehouse._id.toString()
      });
    } catch (error: any) {
      errors.push({
        name: warehouseDetails.name,
        error: error.message
      });
    }
  }

  return { results, errors };
};

const find = async (req: Request) => {
  const Warehouse = (req as any).models.warehouse;
  const { name, phone, email } = req.query;

  // Build filter object
  const filter: any = {};
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };
  if (phone) filter["contact.phone"] = phone;
  if (email) filter["contact.email"] = email;

  const warehouses = await Warehouse.find(filter);
  return warehouses;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Warehouse = (req as any).models.warehouse;
  const warehouse = await Warehouse.findById(id);

  if (!warehouse) {
    throw new Exception("Warehouse not found", Exception.Type.NotFound);
  }

  return warehouse;
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { name, location, contact, stockSyncAt, metadata } = req.body;
  const Warehouse = (req as any).models.warehouse;

  const warehouse = await Warehouse.findById(id);
  if (!warehouse) {
    throw new Exception("Warehouse not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  if (name !== undefined) warehouse.name = name;
  if (location !== undefined) warehouse.location = { ...warehouse.location, ...location };
  if (contact !== undefined) warehouse.contact = { ...warehouse.contact, ...contact };
  if (stockSyncAt !== undefined) warehouse.stockSyncAt = new Date(stockSyncAt);
  if (metadata !== undefined) warehouse.metadata = { ...warehouse.metadata, ...metadata };

  const updatedWarehouse = await warehouse.save();
  return updatedWarehouse;
};

const updateStockSync = async (req: Request) => {
  const { id } = req.params;
  const { stockSyncAt } = req.body;
  const Warehouse = (req as any).models.warehouse;

  const warehouse = await Warehouse.findById(id);
  if (!warehouse) {
    throw new Exception("Warehouse not found", Exception.Type.NotFound);
  }

  warehouse.stockSyncAt = stockSyncAt ? new Date(stockSyncAt) : new Date();
  await warehouse.save();

  return { message: "Stock sync timestamp updated successfully", stockSyncAt: warehouse.stockSyncAt };
};

const findNearby = async (req: Request) => {
  const { longitude, latitude, maxDistance } = req.query;
  const Warehouse = (req as any).models.warehouse;

  if (!longitude || !latitude) {
    throw new Exception("Longitude and latitude are required", Exception.Type.InvalidParam);
  }

  const long = parseFloat(longitude as string);
  const lat = parseFloat(latitude as string);
  const distance = maxDistance ? parseFloat(maxDistance as string) : 10000; // Default 10km

  if (isNaN(long) || isNaN(lat)) {
    throw new Exception("Invalid longitude or latitude", Exception.Type.InvalidParam);
  }

  const warehouses = await Warehouse.find({
    "location.geo": {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: [long, lat]
        },
        $maxDistance: distance
      }
    }
  });

  return warehouses;
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Warehouse = (req as any).models.warehouse;

  const warehouse = await Warehouse.findByIdAndDelete(id);
  if (!warehouse) {
    throw new Exception("Warehouse not found", Exception.Type.NotFound);
  }

  return { message: "Warehouse deleted successfully", _id: id };
};

router.post("/", json(add));
router.post("/bulk", json(bulkAdd));
router.get("/", json(find));
router.get("/nearby", json(findNearby));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/stock-sync", json(updateStockSync));
router.delete("/:id", json(remove));

export { router, add };

