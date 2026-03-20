import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IPurchase, PaymentType, PurchaseStatus } from "@adipeli/shared-types/src/purchase";

const router = express.Router();

// Helper function to calculate totals
const calculateTotals = (items: any[], taxRate: number = 0) => {
  const subTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const tax = subTotal * taxRate;
  const grandTotal = subTotal + tax;
  
  return { subTotal, tax, grandTotal };
};

const add = async (req: Request) => {
  const { ownerId, storeId, warehouseId, items, payment, status, notes, taxRate } = req.body;
  const Purchase = (req as any).models.purchase;
  const Product = (req as any).models.product;

  // Validate required fields
  if (!items || items.length === 0) {
    throw new Exception("At least one item is required", Exception.Type.InvalidParam);
  }

  // Process items and create snapshots
  const processedItems = [];
  
  for (const item of items) {
    if (!item.productId) {
      throw new Exception("Product ID is required for all items", Exception.Type.InvalidParam);
    }

    if (!item.qty || item.qty <= 0) {
      throw new Exception("Valid quantity is required for all items", Exception.Type.InvalidParam);
    }

    // Fetch product for snapshot if not provided
    const product = await Product.findById(item.productId);
    if (!product) {
      throw new Exception(`Product ${item.productId} not found`, Exception.Type.NotFound);
    }

    // Persist a complete snapshot for receipt rendering.
    // Even if client sends a partial snapshot, we always ensure UPC comes from the product.
    const snapshot = {
      name: item.snapshot?.name ?? product.name,
      price: item.snapshot?.price ?? product.price,
      sku: item.snapshot?.sku ?? product.sku,
      images:
        item.snapshot?.images ??
        (product.images && Array.isArray(product.images) ? product.images : undefined),
      upc: item.snapshot?.upc ?? product.upc,
    };

    const unitPrice = item.unitPrice !== undefined ? item.unitPrice : product.price;
    const totalPrice = unitPrice * item.qty;

    processedItems.push({
      productId: item.productId,
      snapshot,
      qty: item.qty,
      unitPrice,
      totalPrice,
    });
  }

  // Calculate totals
  const totals = calculateTotals(processedItems, taxRate || 0);

  const newPurchase: Partial<IPurchase> = {
    ownerId,
    storeId,
    warehouseId,
    createdAt: new Date(),
    items: processedItems,
    totals,
    payment: payment || PaymentType.COD,
    status: status || PurchaseStatus.CREATED,
    notes,
  };

  try {
    // Save the purchase to the database
    const purchaseInstance = new Purchase(newPurchase);
    const savedPurchase = await purchaseInstance.save();

    return savedPurchase;
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Purchase creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const Purchase = (req as any).models.purchase;
  const { ownerId, storeId, warehouseId, payment, status, startDate, endDate } = req.query;

  // Build filter object
  const filter: any = {};
  if (ownerId) filter.ownerId = ownerId;
  if (storeId) filter.storeId = storeId;
  if (warehouseId) filter.warehouseId = warehouseId;
  if (payment) filter.payment = payment;
  if (status) filter.status = status;

  // Date range filter
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate as string);
    if (endDate) filter.createdAt.$lte = new Date(endDate as string);
  }

  const purchases = await Purchase.find(filter)
    .populate('ownerId', 'name email phone')
    .populate('storeId', 'name ownerId verified')
    .populate('warehouseId', 'name location')
    .populate('items.productId', 'name productId price upc sku')
    .sort({ createdAt: -1 });

  return purchases;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Purchase = (req as any).models.purchase;
  const purchase = await Purchase.findById(id)
    .populate('ownerId', 'name email phone')
    .populate('storeId', 'name ownerId verified')
    .populate('warehouseId', 'name location')
    .populate('items.productId', 'name productId price upc sku');

  if (!purchase) {
    throw new Exception("Purchase not found", Exception.Type.NotFound);
  }

  return purchase;
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { notes, payment } = req.body;
  const Purchase = (req as any).models.purchase;

  const purchase = await Purchase.findById(id);
  if (!purchase) {
    throw new Exception("Purchase not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  if (notes !== undefined) purchase.notes = notes;
  if (payment !== undefined) {
    if (!Object.values(PaymentType).includes(payment)) {
      throw new Exception("Invalid payment type", Exception.Type.InvalidParam);
    }
    purchase.payment = payment;
  }

  const updatedPurchase = await purchase.save();
  return updatedPurchase;
};

const updateStatus = async (req: Request) => {
  const { id } = req.params;
  const { status } = req.body;
  const Purchase = (req as any).models.purchase;

  if (!status || !Object.values(PurchaseStatus).includes(status)) {
    throw new Exception("Valid status is required (created, fulfilled, partial, cancelled)", Exception.Type.InvalidParam);
  }

  const purchase = await Purchase.findById(id);
  if (!purchase) {
    throw new Exception("Purchase not found", Exception.Type.NotFound);
  }

  purchase.status = status;
  await purchase.save();

  return purchase;
};

const updateItems = async (req: Request) => {
  const { id } = req.params;
  const { items, taxRate } = req.body;
  const Purchase = (req as any).models.purchase;
  const Product = (req as any).models.product;

  if (!items || items.length === 0) {
    throw new Exception("At least one item is required", Exception.Type.InvalidParam);
  }

  const purchase = await Purchase.findById(id);
  if (!purchase) {
    throw new Exception("Purchase not found", Exception.Type.NotFound);
  }

  // Process items
  const processedItems = [];
  
  for (const item of items) {
    if (!item.productId) {
      throw new Exception("Product ID is required for all items", Exception.Type.InvalidParam);
    }

    if (!item.qty || item.qty <= 0) {
      throw new Exception("Valid quantity is required for all items", Exception.Type.InvalidParam);
    }

    const product = await Product.findById(item.productId);
    if (!product) {
      throw new Exception(`Product ${item.productId} not found`, Exception.Type.NotFound);
    }

    // Persist a complete snapshot for receipt rendering.
    // Even if client sends a partial snapshot, we always ensure UPC comes from the product.
    const snapshot = {
      name: item.snapshot?.name ?? product.name,
      price: item.snapshot?.price ?? product.price,
      sku: item.snapshot?.sku ?? product.sku,
      images:
        item.snapshot?.images ??
        (product.images && Array.isArray(product.images) ? product.images : undefined),
      upc: item.snapshot?.upc ?? product.upc,
    };

    const unitPrice = item.unitPrice !== undefined ? item.unitPrice : product.price;
    const totalPrice = unitPrice * item.qty;

    processedItems.push({
      productId: item.productId,
      snapshot,
      qty: item.qty,
      unitPrice,
      totalPrice,
    });
  }

  // Update items and recalculate totals
  purchase.items = processedItems;
  purchase.totals = calculateTotals(processedItems, taxRate || 0);

  await purchase.save();

  return purchase;
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Purchase = (req as any).models.purchase;

  const purchase = await Purchase.findByIdAndDelete(id);
  if (!purchase) {
    throw new Exception("Purchase not found", Exception.Type.NotFound);
  }

  return purchase;
};

router.post("/", json(add));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/items", json(updateItems));
router.delete("/:id", json(remove));

export { router, add };

