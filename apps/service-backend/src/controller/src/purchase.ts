import express, { Request } from "express";
import { Types } from "mongoose";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IPurchase, PaymentType, PurchaseStatus } from "@adipeli/shared-types/src/purchase";
import { UserRole } from "@adipeli/shared-types/src/user";
import { extractReceiptLinesFromImageBase64 } from "../../utils/src/receiptOcrOpenRouter";
import { add as inventoryAddProduct, updateQuantity as inventoryUpdateQuantity } from "./inventory";

const router = express.Router();

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Helper function to calculate totals
const calculateTotals = (items: any[], taxRate: number = 0) => {
  const subTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const tax = subTotal * taxRate;
  const grandTotal = subTotal + tax;

  return { subTotal, tax, grandTotal };
};

async function assertUserCanManageStore(req: Request, storeId: string) {
  const Store = (req as any).models.store;
  const user = (req as any).user;
  if (!user?._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }
  const store = await Store.findById(storeId).lean();
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }
  const uid = String(user._id);
  if (user.role === UserRole.ADMIN) {
    return store;
  }
  if (String(store.ownerId) === uid) {
    return store;
  }
  const managers = ((store as any).storeManagers || []).map((m: any) => String(m));
  if (managers.includes(uid)) {
    return store;
  }
  throw new Exception("You do not have access to this store", Exception.Type.AuthFailed);
}

async function findBestProductMatch(Product: any, rawName: string): Promise<any | null> {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return null;
  }
  const escaped = escapeRegex(trimmed);
  let p = await Product.findOne({ name: new RegExp(`^${escaped}$`, "i") }).lean();
  if (p) {
    return p;
  }
  const words = trimmed.split(/\s+/).filter((w) => w.length > 1);
  if (words.length > 0) {
    const and = words.map((w) => ({ name: new RegExp(escapeRegex(w), "i") }));
    const candidates = await Product.find({ $and: and }).limit(15).lean();
    if (candidates.length === 1) {
      return candidates[0];
    }
    if (candidates.length > 1) {
      const lower = trimmed.toLowerCase();
      const ranked = candidates
        .map((c: any) => {
          const n = String(c.name || "").toLowerCase();
          let score = 0;
          if (n === lower) {
            score = 100;
          } else if (n.includes(lower)) {
            score = 80;
          } else if (lower.includes(n) && n.length >= 3) {
            score = 70;
          } else {
            score = 40;
          }
          return { c, score };
        })
        .sort((a: any, b: any) => b.score - a.score);
      if (ranked[0].score >= 70) {
        return ranked[0].c;
      }
      return null;
    }
  }
  const fb = await Product.find({ name: new RegExp(escaped, "i") }).limit(5).lean();
  if (fb.length === 1) {
    return fb[0];
  }
  return null;
}

/** Normalizes one incoming purchase line (catalog or manual snapshot-only). */
async function processPurchaseItemInput(req: Request, item: any, Product: any): Promise<any> {
  if (!item.qty || item.qty <= 0) {
    throw new Exception("Valid quantity is required for all items", Exception.Type.InvalidParam);
  }

  if (!item.productId) {
    const name = String(item.snapshot?.name ?? "").trim();
    if (!name) {
      throw new Exception("Manual line items require snapshot.name", Exception.Type.InvalidParam);
    }
    const unitPriceRaw = item.unitPrice !== undefined ? item.unitPrice : item.snapshot?.price;
    const unitPrice = Number(unitPriceRaw);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new Exception("Manual line items require a valid unit price", Exception.Type.InvalidParam);
    }
    const totalPrice = unitPrice * item.qty;
    return {
      snapshot: { name, price: unitPrice },
      qty: item.qty,
      unitPrice,
      totalPrice,
    };
  }

  const product = await Product.findById(item.productId);
  if (!product) {
    throw new Exception(`Product ${item.productId} not found`, Exception.Type.NotFound);
  }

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

  return {
    productId: item.productId,
    snapshot,
    qty: item.qty,
    unitPrice,
    totalPrice,
  };
}

const add = async (req: Request) => {
  const { ownerId, storeId, warehouseId, items, payment, status, notes, taxRate } = req.body;
  const Purchase = (req as any).models.purchase;
  const Product = (req as any).models.product;

  if (!items || items.length === 0) {
    throw new Exception("At least one item is required", Exception.Type.InvalidParam);
  }

  const processedItems = [];
  for (const item of items) {
    const row = await processPurchaseItemInput(req, item, Product);
    processedItems.push(row);
  }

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
    const purchaseInstance = new Purchase(newPurchase);
    const savedPurchase = await purchaseInstance.save();

    return savedPurchase;
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Purchase creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

const fromReceipt = async (req: Request) => {
  const user = (req as any).user;
  if (!user?._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }

  let { storeId, imageBase64, mimeType = "image/jpeg" } = req.body;

  if (!storeId) {
    throw new Exception("Store ID is required", Exception.Type.InvalidParam);
  }
  if (!imageBase64 || typeof imageBase64 !== "string") {
    throw new Exception("imageBase64 is required", Exception.Type.InvalidParam);
  }

  if (imageBase64.startsWith("data:")) {
    const m = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
    if (m) {
      mimeType = m[1] || mimeType;
      imageBase64 = m[2];
    }
  }

  await assertUserCanManageStore(req, storeId);

  const Product = (req as any).models.product;
  const Purchase = (req as any).models.purchase;
  const Inventory = (req as any).models.inventory;

  let lines;
  try {
    lines = await extractReceiptLinesFromImageBase64(imageBase64, mimeType || "image/jpeg");
  } catch (e: any) {
    console.error("[fromReceipt] OCR error:", e);
    throw new Exception(e?.message || "Receipt scan failed", Exception.Type.InternalError);
  }

  if (!lines.length) {
    throw new Exception("No product lines could be read from this receipt", Exception.Type.InvalidData);
  }

  let inventory = await Inventory.findOne({ storeId });
  if (!inventory) {
    inventory = new Inventory({
      storeId,
      products: [],
      lastUpdatedAt: new Date(),
    });
    await inventory.save();
  }

  const summary = {
    linesParsed: lines.length,
    matchedCatalog: 0,
    inventoryAdded: 0,
    inventoryUpdated: 0,
    manualOnly: 0,
  };

  const processedItems: any[] = [];

  for (const line of lines) {
    const product = await findBestProductMatch(Product, line.name);

    if (!product) {
      processedItems.push({
        snapshot: { name: line.name, price: line.unitPrice },
        qty: line.qty,
        unitPrice: line.unitPrice,
        totalPrice: line.unitPrice * line.qty,
      });
      summary.manualOnly += 1;
      continue;
    }

    summary.matchedCatalog += 1;
    const pid = String(product._id);
    const idx = inventory!.products.findIndex((p: any) => String(p.productId) === pid);

    const prevBody = req.body;
    if (idx === -1) {
      (req as any).body = {
        storeId,
        productId: pid,
        quantity: line.qty,
        thresholdLow: 0,
      };
      try {
        await inventoryAddProduct(req);
      } finally {
        (req as any).body = prevBody;
      }
      summary.inventoryAdded += 1;
    } else {
      const prevParams = (req as any).params;
      (req as any).params = { id: String(inventory!._id), productId: pid };
      (req as any).body = { quantity: line.qty, operation: "add" };
      try {
        await inventoryUpdateQuantity(req);
      } finally {
        (req as any).params = prevParams;
        (req as any).body = prevBody;
      }
      summary.inventoryUpdated += 1;
    }

    inventory = await Inventory.findOne({ storeId });

    const unitPrice =
      line.unitPrice > 0 && Number.isFinite(line.unitPrice) ? line.unitPrice : Number(product.price) || 0;
    const snapshot = {
      name: product.name,
      price: unitPrice,
      sku: product.sku,
      images: product.images && Array.isArray(product.images) ? product.images : undefined,
      upc: product.upc,
    };

    processedItems.push({
      productId: product._id,
      snapshot,
      qty: line.qty,
      unitPrice,
      totalPrice: unitPrice * line.qty,
    });
  }

  const totals = calculateTotals(processedItems, 0);
  const notesPrefix = "Imported from receipt scan.";
  const newPurchase: Partial<IPurchase<Types.ObjectId>> = {
    ownerId: new Types.ObjectId(String(user._id)),
    storeId: new Types.ObjectId(String(storeId)),
    createdAt: new Date(),
    items: processedItems,
    totals,
    payment: PaymentType.COD,
    status: PurchaseStatus.FULFILLED,
    notes: notesPrefix,
  };

  try {
    const purchaseInstance = new Purchase(newPurchase);
    const savedPurchase = await purchaseInstance.save();
    return { purchase: savedPurchase, summary };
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
    .populate("ownerId", "name email phone")
    .populate("storeId", "name ownerId verified")
    .populate("warehouseId", "name location")
    .populate("items.productId", "name productId price upc sku")
    .sort({ createdAt: -1 });

  return purchases;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Purchase = (req as any).models.purchase;
  const purchase = await Purchase.findById(id)
    .populate("ownerId", "name email phone")
    .populate("storeId", "name ownerId verified")
    .populate("warehouseId", "name location")
    .populate("items.productId", "name productId price upc sku");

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

  const processedItems = [];

  for (const item of items) {
    const row = await processPurchaseItemInput(req, item, Product);
    processedItems.push(row);
  }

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

router.post("/from-receipt", json(fromReceipt));
router.post("/", json(add));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/items", json(updateItems));
router.delete("/:id", json(remove));

export { router, add, fromReceipt };
