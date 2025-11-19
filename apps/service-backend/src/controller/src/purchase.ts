import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { InferSchemaType } from "../../models/src";
import { PaymentType, PurchaseStatus } from "../../models/src/purchase";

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

  // Define a POJO of type IPurchase
  type IPurchase = InferSchemaType<typeof Purchase.schema>;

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

    const snapshot = item.snapshot || {
      name: product.name,
      price: product.price,
      sku: product.sku,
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

    return {
      purchase: {
        _id: savedPurchase._id,
        ownerId: savedPurchase.ownerId,
        storeId: savedPurchase.storeId,
        warehouseId: savedPurchase.warehouseId,
        items: savedPurchase.items,
        totals: savedPurchase.totals,
        payment: savedPurchase.payment,
        status: savedPurchase.status,
      }
    };
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Purchase creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

const bulkAdd = async (req: Request) => {
  const { purchases } = req.body;
  const Purchase = (req as any).models.purchase;
  const Product = (req as any).models.product;

  if (!purchases || purchases.length === 0) {
    throw new Exception("No purchases provided", Exception.Type.InvalidParam);
  }

  type IPurchase = InferSchemaType<typeof Purchase.schema>;

  const results: { _id: string; storeId?: string; ownerId?: string }[] = [];
  const errors: { error: string; storeId?: string; ownerId?: string }[] = [];

  for (const purchaseDetails of purchases) {
    try {
      // Validate items
      if (!purchaseDetails.items || purchaseDetails.items.length === 0) {
        throw new Exception("At least one item is required", Exception.Type.InvalidParam);
      }

      // Process items
      const processedItems = [];
      
      for (const item of purchaseDetails.items) {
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

        const snapshot = item.snapshot || {
          name: product.name,
          price: product.price,
          sku: product.sku,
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
      const totals = calculateTotals(processedItems, purchaseDetails.taxRate || 0);

      // Build new purchase object
      const newPurchase: Partial<IPurchase> = {
        ownerId: purchaseDetails.ownerId,
        storeId: purchaseDetails.storeId,
        warehouseId: purchaseDetails.warehouseId,
        createdAt: new Date(),
        items: processedItems,
        totals,
        payment: purchaseDetails.payment || PaymentType.COD,
        status: purchaseDetails.status || PurchaseStatus.CREATED,
        notes: purchaseDetails.notes,
      };

      // Save purchase to DB
      const purchaseInstance = new Purchase(newPurchase);
      const savedPurchase = await purchaseInstance.save();

      results.push({
        _id: savedPurchase._id.toString(),
        storeId: savedPurchase.storeId?.toString(),
        ownerId: savedPurchase.ownerId?.toString()
      });
    } catch (error: any) {
      errors.push({
        error: error.message,
        storeId: purchaseDetails.storeId,
        ownerId: purchaseDetails.ownerId
      });
    }
  }

  return { results, errors };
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
    .populate('items.productId', 'name productId price')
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
    .populate('items.productId', 'name productId price');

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

  return { message: "Purchase status updated successfully", status };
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

    const snapshot = item.snapshot || {
      name: product.name,
      price: product.price,
      sku: product.sku,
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

  return { message: "Purchase items updated successfully", purchase };
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Purchase = (req as any).models.purchase;

  const purchase = await Purchase.findByIdAndDelete(id);
  if (!purchase) {
    throw new Exception("Purchase not found", Exception.Type.NotFound);
  }

  return { message: "Purchase deleted successfully", _id: id };
};

router.post("/", json(add));
router.post("/bulk", json(bulkAdd));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/items", json(updateItems));
router.delete("/:id", json(remove));

export { router, add };

