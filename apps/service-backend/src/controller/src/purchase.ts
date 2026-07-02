import express, { Request } from "express";
import { Types } from "mongoose";
import { createHash } from "crypto";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IPurchase, PaymentType, PurchaseStatus } from "@adipeli/shared-types/src/purchase";
import { UserRole } from "@adipeli/shared-types/src/user";
import { TASK_LEVELS, TaskLevel } from "@adipeli/shared-types/src/task";
import { extractReceiptFromImageBase64, inferPaymentTypeFromReceiptOcr } from "../../utils/src/receiptOcrOpenRouter";
import logger from "../../utils/src/logger";
import {
  applyMonthlyTierBalanceTransfers,
  sumCustomerRewardsMonthSpend,
  UNLOCK_GOLD_MONTH_USD,
  UNLOCK_SILVER_MONTH_USD,
  utcMonthKey,
} from "../../utils/src/customerRewardsTier";
import { add as inventoryAddProduct, updateQuantity as inventoryUpdateQuantity } from "./inventory";
import { evaluateCustomerTasks } from "../../services/src/taskProgressService";
import { clearUserPurchaseProfile } from "../../services/src/userProfileBuilder";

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

async function findBestWarehouseMatch(Warehouse: any, rawName: string | null | undefined): Promise<any | null> {
  if (!rawName || !String(rawName).trim()) {
    return null;
  }
  const trimmed = String(rawName).trim();
  const escaped = escapeRegex(trimmed);
  let w = await Warehouse.findOne({ name: new RegExp(`^${escaped}$`, "i") }).lean();
  if (w) {
    return w;
  }
  const list = await Warehouse.find({ name: new RegExp(escaped, "i") }).limit(5).lean();
  if (list.length === 1) {
    return list[0];
  }
  return null;
}

function normalizeReceiptSupplierLabel(name: string | null | undefined): string {
  return String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function ledgerSupplierMatchesStoredPurchase(
  doc: { warehouseId?: unknown; receiptWarehouseName?: string | null },
  warehouseObjectId: Types.ObjectId | undefined,
  receiptWarehouseName: string | undefined
): boolean {
  if (warehouseObjectId != null && doc.warehouseId) {
    return String(doc.warehouseId) === String(warehouseObjectId);
  }
  const a = normalizeReceiptSupplierLabel(receiptWarehouseName);
  const b = normalizeReceiptSupplierLabel(doc.receiptWarehouseName);
  return a.length > 0 && a === b;
}

/** Catalog product lines only (manual receipt lines skipped). */
function catalogLinesForInventory(rows: Array<{ productId?: unknown; qty?: number }>) {
  return rows.filter((r) => r.productId != null && String(r.productId).length && (Number(r.qty) || 0) > 0);
}

function ledgerItemMergeKey(it: { productId?: unknown; snapshot?: { name?: string } }): string {
  const pid = it.productId;
  if (pid != null && String(pid).length > 0) {
    return `p:${String(pid)}`;
  }
  const n = normalizeReceiptSupplierLabel(it.snapshot?.name);
  return `n:${n}`;
}

function cloneLedgerLineItem(raw: any): any {
  const row: Record<string, unknown> = {
    qty: Number(raw.qty) || 0,
    unitPrice: Number(raw.unitPrice) || 0,
    totalPrice: Number(raw.totalPrice) || 0,
  };
  if (raw.productId != null) row.productId = raw.productId;
  if (raw.snapshot != null && typeof raw.snapshot === "object") {
    row.snapshot = { ...raw.snapshot };
  }
  return row;
}

function mergeLedgerLineItems(existing: any[] | undefined | null, incoming: any[]): any[] {
  const map = new Map<string, any>();
  const orderKeys: string[] = [];

  const applyRow = (row: any) => {
    const k = ledgerItemMergeKey(row);
    const piece = cloneLedgerLineItem(row);
    const prev = map.get(k);
    if (!prev) {
      map.set(k, piece);
      orderKeys.push(k);
      return;
    }
    const qty = (Number(prev.qty) || 0) + (Number(piece.qty) || 0);
    const totalPrice =
      Math.round(((Number(prev.totalPrice) || 0) + (Number(piece.totalPrice) || 0)) * 100) / 100;
    const unitPrice = qty > 0 ? Math.round((totalPrice / qty) * 10000) / 10000 : Number(piece.unitPrice) || 0;
    map.set(k, {
      ...prev,
      qty,
      unitPrice,
      totalPrice,
      snapshot:
        prev.snapshot || piece.snapshot
          ? {
            ...(typeof prev.snapshot === "object" && prev.snapshot ? prev.snapshot : {}),
            ...(typeof piece.snapshot === "object" && piece.snapshot ? piece.snapshot : {}),
            ...(Number.isFinite(unitPrice) ? { price: unitPrice } : {}),
          }
          : undefined,
    });
  };

  for (const raw of existing || []) applyRow(raw);
  for (const raw of incoming) applyRow(raw);

  return orderKeys.map((k) => map.get(k));
}

type ReceiptLedgerSummary = {
  linesParsed: number;
  matchedCatalog: number;
  inventoryAdded: number;
  inventoryUpdated: number;
  manualOnly: number;
};

async function applyCatalogInventoryReceiptDeltas(
  req: Request,
  storeId: string,
  Inventory: any,
  lines: Array<{ productId?: unknown; qty?: number }>,
  operation: "add" | "subtract",
  summary: ReceiptLedgerSummary,
  countInReceiptSummary = true
) {
  let inventory = await Inventory.findOne({ storeId });
  if (!inventory && operation === "add") {
    inventory = new Inventory({
      storeId,
      products: [],
      lastUpdatedAt: new Date(),
    });
    await inventory.save();
  }
  if (!inventory) return;

  for (const line of catalogLinesForInventory(lines)) {
    const qty = Number(line.qty) || 0;
    const pid = String(line.productId);
    const idx = inventory.products.findIndex((p: any) => String(p.productId) === pid);

    const prevBody = req.body;
    if (operation === "add") {
      if (idx === -1) {
        (req as any).body = {
          storeId,
          productId: pid,
          quantity: qty,
          thresholdLow: 0,
        };
        try {
          await inventoryAddProduct(req);
          if (countInReceiptSummary) {
            summary.inventoryAdded += 1;
          }
        } finally {
          (req as any).body = prevBody;
        }
      } else {
        const prevParams = (req as any).params;
        (req as any).params = { id: String(inventory._id), productId: pid };
        (req as any).body = { quantity: qty, operation: "add" };
        try {
          await inventoryUpdateQuantity(req);
          if (countInReceiptSummary) {
            summary.inventoryUpdated += 1;
          }
        } finally {
          (req as any).params = prevParams;
          (req as any).body = prevBody;
        }
      }
    } else {
      if (idx !== -1) {
        const prevParams = (req as any).params;
        (req as any).params = { id: String(inventory._id), productId: pid };
        (req as any).body = { quantity: qty, operation: "subtract" };
        try {
          await inventoryUpdateQuantity(req);
          if (countInReceiptSummary) {
            summary.inventoryUpdated += 1;
          }
        } finally {
          (req as any).params = prevParams;
          (req as any).body = prevBody;
        }
      }
    }
    inventory = await Inventory.findOne({ storeId });
  }
}

async function findRecentLedgerPurchaseMatchingSupplier(Purchase: any, ownerOid: Types.ObjectId, storeOid: Types.ObjectId, wh: Types.ObjectId | undefined, warehouseName?: string): Promise<any | null> {
  const keyFromName = normalizeReceiptSupplierLabel(warehouseName);
  if (wh == null && keyFromName.length === 0) {
    return null;
  }
  const candidates = await Purchase.find({
    ownerId: ownerOid,
    storeId: storeOid,
  })
    .sort({ createdAt: -1 })
    .limit(80)
    .lean();
  for (const p of candidates) {
    if (ledgerSupplierMatchesStoredPurchase(p, wh, warehouseName)) {
      return p;
    }
  }
  return null;
}

function lineAmountsFromOcr(line: { qty: number; unitPrice: number; lineTotal?: number }, catalogUnitFallback: number) {
  let unitPrice =
    line.unitPrice > 0 && Number.isFinite(line.unitPrice)
      ? line.unitPrice
      : line.lineTotal != null && line.lineTotal > 0 && line.qty > 0
        ? line.lineTotal / line.qty
        : catalogUnitFallback;
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    unitPrice = 0;
  }
  const totalPrice =
    line.lineTotal != null && line.lineTotal > 0 && Number.isFinite(line.lineTotal)
      ? line.lineTotal
      : unitPrice * line.qty;
  return { unitPrice, totalPrice };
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
  const Warehouse = (req as any).models.warehouse;

  let ocr;
  try {
    ocr = await extractReceiptFromImageBase64(imageBase64, mimeType || "image/jpeg");
  } catch (e: any) {
    console.error("[fromReceipt] OCR error:", e);
    throw new Exception(e?.message || "Receipt scan failed", Exception.Type.InternalError);
  }

  if (ocr.isValidReceipt === false) {
    throw new Exception("The uploaded image is not a valid receipt. Please upload a clear photo of a purchase receipt.", Exception.Type.InvalidParam);
  }

  const lines = ocr.lines || [];
  if (!lines.length) {
    throw new Exception("No product lines could be read from this receipt", Exception.Type.InvalidData);
  }

  const matchedWarehouse = await findBestWarehouseMatch(Warehouse, ocr.warehouseName);
  const warehouseObjectId = matchedWarehouse?._id
    ? new Types.ObjectId(String(matchedWarehouse._id))
    : undefined;
  const receiptWarehouseName = ocr.warehouseName?.trim() || undefined;

  const summary: ReceiptLedgerSummary & {
    receiptOutcome?: "created" | "replaced" | "merged";
    purchaseId?: string;
    receiptFingerprint?: string;
  } = {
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
      const { unitPrice, totalPrice } = lineAmountsFromOcr(line, 0);
      processedItems.push({
        snapshot: { name: line.name, price: unitPrice },
        qty: line.qty,
        unitPrice,
        totalPrice,
      });
      summary.manualOnly += 1;
      continue;
    }

    summary.matchedCatalog += 1;
    const catalogFallback = Number(product.price) || 0;
    const { unitPrice, totalPrice } = lineAmountsFromOcr(line, catalogFallback);

    if (unitPrice > 0) {
      await Product.updateOne({ _id: product._id }, { $set: { price: unitPrice } });
    }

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
      totalPrice,
    });
  }

  const lineSubTotal = processedItems.reduce((s, it) => s + (it.totalPrice || 0), 0);
  const taxFromReceipt = ocr.tax != null && Number.isFinite(ocr.tax) && ocr.tax >= 0 ? ocr.tax : 0;
  const grandFromReceipt =
    ocr.grandTotal != null && Number.isFinite(ocr.grandTotal) && ocr.grandTotal >= 0 ? ocr.grandTotal : null;
  const totals = {
    subTotal: lineSubTotal,
    tax: taxFromReceipt,
    grandTotal: grandFromReceipt != null ? grandFromReceipt : lineSubTotal + taxFromReceipt,
  };

  const fingerprint = buildReceiptFingerprint({
    warehouseName: ocr.warehouseName ?? receiptWarehouseName ?? null,
    totals,
    items: processedItems.map((it) => ({
      name: it.snapshot?.name,
      qty: it.qty,
      unitPrice: it.unitPrice,
      totalPrice: it.totalPrice,
    })),
  });
  summary.receiptFingerprint = fingerprint;

  const inferredPayment = inferPaymentTypeFromReceiptOcr(ocr);
  const notesPrefix =
    ocr.paymentMethod?.trim()?.length ?
      `Imported from receipt scan. Tender: ${ocr.paymentMethod.trim()}.`
      : "Imported from receipt scan.";

  const ownerOid = new Types.ObjectId(String(user._id));
  const storeOid = new Types.ObjectId(String(storeId));

  try {
    const dupRows = await Purchase.find({
      ownerId: ownerOid,
      storeId: storeOid,
      receiptFingerprint: fingerprint,
    })
      .sort({ createdAt: -1 })
      .limit(1)
      .lean();

    const existingFingerprintMatch = dupRows[0];

    if (existingFingerprintMatch) {
      summary.receiptOutcome = "replaced";
      summary.purchaseId = String(existingFingerprintMatch._id);

      await applyCatalogInventoryReceiptDeltas(
        req,
        storeId,
        Inventory,
        existingFingerprintMatch.items || [],
        "subtract",
        summary,
        false
      );
      await applyCatalogInventoryReceiptDeltas(req, storeId, Inventory, processedItems, "add", summary, true);

      const updated = await Purchase.findByIdAndUpdate(
        existingFingerprintMatch._id,
        {
          $set: {
            warehouseId: warehouseObjectId,
            receiptWarehouseName,
            items: processedItems,
            totals,
            payment: inferredPayment,
            notes: notesPrefix,
            receiptFingerprint: fingerprint,
            status: PurchaseStatus.FULFILLED,
          },
        },
        { new: true }
      );
      if (!updated) {
        throw new Exception("Receipt purchase update failed", Exception.Type.InternalError);
      }

      const savedPurchaseDoc = typeof (updated as any).toObject === "function" ? (updated as any).toObject() : updated;
      return { purchase: savedPurchaseDoc as any, summary };
    }

    const mergeTarget = await findRecentLedgerPurchaseMatchingSupplier(
      Purchase,
      ownerOid,
      storeOid,
      warehouseObjectId,
      receiptWarehouseName
    );

    if (mergeTarget) {
      summary.receiptOutcome = "merged";
      summary.purchaseId = String(mergeTarget._id);

      await applyCatalogInventoryReceiptDeltas(req, storeId, Inventory, processedItems, "add", summary);

      const mergedItems = mergeLedgerLineItems(mergeTarget.items || [], processedItems);

      const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
      const mergedTotals = {
        subTotal: round2((Number(mergeTarget.totals?.subTotal) || 0) + totals.subTotal),
        tax: round2((Number(mergeTarget.totals?.tax) || 0) + totals.tax),
        grandTotal: round2((Number(mergeTarget.totals?.grandTotal) || 0) + totals.grandTotal),
      };

      const existingNotes =
        mergeTarget.notes && String(mergeTarget.notes).trim().length ?
          String(mergeTarget.notes).trim()
          : undefined;
      const mergeNoteTs = new Date().toISOString().slice(0, 16).replace("T", " ");
      const mergeNotePiece =
        inferredPayment ?
          `[${mergeNoteTs}] Merged receipt import (same supplier). Tender note: ${String(ocr.paymentMethod || "").slice(0, 80)}.`
          : `[${mergeNoteTs}] Merged receipt import (same supplier).`;

      const mergedNotes = existingNotes ? `${existingNotes}\n${mergeNotePiece}` : `${mergeNotePiece} ${notesPrefix}`;

      const updatedMerge = await Purchase.findByIdAndUpdate(
        mergeTarget._id,
        {
          $set: {
            warehouseId: warehouseObjectId ?? mergeTarget.warehouseId,
            receiptWarehouseName: receiptWarehouseName ?? mergeTarget.receiptWarehouseName,
            items: mergedItems,
            totals: mergedTotals,
            payment: inferredPayment,
            notes: mergedNotes.slice(0, 8000),
            status: PurchaseStatus.FULFILLED,
          },
        },
        { new: true }
      );

      if (!updatedMerge) {
        throw new Exception("Receipt merge update failed", Exception.Type.InternalError);
      }

      const savedMerged =
        typeof (updatedMerge as any).toObject === "function" ? (updatedMerge as any).toObject() : updatedMerge;
      return { purchase: savedMerged as any, summary };
    }

    summary.receiptOutcome = "created";
    await applyCatalogInventoryReceiptDeltas(req, storeId, Inventory, processedItems, "add", summary);

    const newPurchase: Partial<IPurchase<Types.ObjectId>> = {
      ownerId: ownerOid,
      storeId: storeOid,
      warehouseId: warehouseObjectId,
      receiptWarehouseName,
      createdAt: new Date(),
      items: processedItems,
      totals,
      payment: inferredPayment,
      status: PurchaseStatus.FULFILLED,
      notes: notesPrefix,
      receiptFingerprint: fingerprint,
    };

    const purchaseInstance = new Purchase(newPurchase);
    const savedPurchase = await purchaseInstance.save();
    summary.purchaseId = String(savedPurchase._id);

    const savedFresh = typeof savedPurchase?.toObject === "function" ? savedPurchase.toObject() : savedPurchase;
    return { purchase: savedFresh as any, summary };
  } catch (err: any) {
    console.error(err);
    if (err instanceof Exception) {
      throw err;
    }
    throw new Exception(`Purchase creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

/** Customer-only: OCR receipt, save snapshot-only purchase, credit tier cashback (no store / inventory). */

const BRONZE_CASHBACK_RATE = 0.008;
const BRONZE_DAILY_MIN_RECEIPTS = 10;
const BRONZE_DAILY_MIN_SPEND = 200;

const SILVER_CASHBACK_RATE = 0.01;
const SILVER_DAILY_MIN_RECEIPTS = 15;
const SILVER_DAILY_MIN_SPEND = 300;

const GOLD_CASHBACK_RATE = 0.012;
const GOLD_DAILY_MIN_RECEIPTS = 20;
const GOLD_DAILY_MIN_SPEND = 800;

function utcDayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function buildReceiptFingerprint(input: {
  warehouseName?: string | null;
  totals?: { subTotal?: number; tax?: number; grandTotal?: number };
  items: Array<{ name?: string; qty?: number; unitPrice?: number; totalPrice?: number }>;
}): string {
  const normalizedItems = (input.items || [])
    .map((it) => ({
      name: String(it?.name || "").trim().toLowerCase().replace(/\s+/g, " "),
      qty: Number(it?.qty) || 0,
      unitPrice: Math.round((Number(it?.unitPrice) || 0) * 100) / 100,
      totalPrice: Math.round((Number(it?.totalPrice) || 0) * 100) / 100,
    }))
    .filter((it) => it.name)
    .sort((a, b) => a.name.localeCompare(b.name));

  const payload = JSON.stringify({
    warehouseName: String(input.warehouseName || "").trim().toLowerCase(),
    subTotal: Math.round((Number(input.totals?.subTotal) || 0) * 100) / 100,
    tax: Math.round((Number(input.totals?.tax) || 0) * 100) / 100,
    grandTotal: Math.round((Number(input.totals?.grandTotal) || 0) * 100) / 100,
    items: normalizedItems,
  });
  return createHash("sha256").update(payload).digest("hex");
}

/** OCR-tolerant: same merchant + total + line names (ignores qty/price drift). */
function normalizeReceiptLineName(name?: string | null): string {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildReceiptLooseFingerprint(input: {
  warehouseName?: string | null;
  grandTotal?: number;
  items: Array<{ name?: string }>;
}): string {
  const names = (input.items || [])
    .map((it) => normalizeReceiptLineName(it?.name))
    .filter(Boolean)
    .sort();
  const payload = JSON.stringify({
    merchant: String(input.warehouseName || "").trim().toLowerCase(),
    grandTotal: Math.round((Number(input.grandTotal) || 0) * 100) / 100,
    names,
  });
  return createHash("sha256").update(payload).digest("hex");
}

function isMongoDuplicateKeyError(err: unknown): boolean {
  return Boolean(err && typeof err === "object" && (err as { code?: number }).code === 11000);
}

const fromReceiptRewards = async (req: Request) => {
  const user = (req as any).user;
  if (!user?._id || user.role !== UserRole.CUSTOMER) {
    throw new Exception("Customers only", Exception.Type.AuthFailed);
  }

  let { imageBase64, mimeType = "image/jpeg", rewardsTier = "bronze" } = req.body;

  if (!TASK_LEVELS.includes(rewardsTier as TaskLevel)) {
    throw new Exception(`rewardsTier must be one of: ${TASK_LEVELS.join(", ")}`, Exception.Type.InvalidParam);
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

  const Purchase = (req as any).models.purchase;
  const User = (req as any).models.user;
  const userId = String(user._id);
  const receiptImageHash = createHash("sha256").update(imageBase64).digest("hex");

  logger.info("[fromReceiptRewards] Scan started", {
    userId,
    rewardsTier,
    imageHashPrefix: receiptImageHash.slice(0, 12),
  });

  const exactDuplicate = await Purchase.findOne({
    customerId: new Types.ObjectId(userId),
    receiptImageHash,
  })
    .select("_id createdAt")
    .lean();
  if (exactDuplicate) {
    logger.warn("[fromReceiptRewards] Blocked exact-image duplicate", {
      userId,
      existingPurchaseId: String(exactDuplicate._id),
    });
    throw new Exception(
      "Duplicate receipt detected. This exact receipt image was already scanned.",
      Exception.Type.AlreadyExists
    );
  }

  let ocr;
  try {
    ocr = await extractReceiptFromImageBase64(imageBase64, mimeType || "image/jpeg");
  } catch (e: any) {
    const rawMsg = e?.message || "Receipt scan failed";
    logger.error("[fromReceiptRewards] OCR error", { message: rawMsg });
    const userMsg =
      /unexpected token|not valid json|empty response|failed to parse ocr json/i.test(rawMsg)
        ? "We couldn't read this receipt. Try a clearer, well-lit photo with the full receipt in frame."
        : rawMsg;
    throw new Exception(userMsg, Exception.Type.InvalidParam);
  }

  if (ocr.isValidReceipt === false) {
    throw new Exception("The uploaded image is not a valid receipt. Please upload a clear photo of a purchase receipt.", Exception.Type.InvalidParam);
  }

  const lines = ocr.lines || [];
  if (!lines.length) {
    throw new Exception("No product lines could be read from this receipt", Exception.Type.InvalidData);
  }

  logger.info("[fromReceiptRewards] OCR parsed", {
    userId,
    lineCount: lines.length,
    warehouseName: ocr.warehouseName ?? null,
    grandTotal: ocr.grandTotal ?? null,
    paymentMethod: ocr.paymentMethod ?? null,
  });

  const processedItems: any[] = [];
  for (const line of lines) {
    const { unitPrice, totalPrice } = lineAmountsFromOcr(line, 0);
    processedItems.push({
      snapshot: { name: line.name, price: unitPrice },
      qty: line.qty,
      unitPrice,
      totalPrice,
    });
  }

  const lineSubTotal = processedItems.reduce((s, it) => s + (it.totalPrice || 0), 0);
  const taxFromReceipt = ocr.tax != null && Number.isFinite(ocr.tax) && ocr.tax >= 0 ? ocr.tax : 0;
  const grandFromReceipt =
    ocr.grandTotal != null && Number.isFinite(ocr.grandTotal) && ocr.grandTotal >= 0 ? ocr.grandTotal : null;
  const totals = {
    subTotal: lineSubTotal,
    tax: taxFromReceipt,
    grandTotal: grandFromReceipt != null ? grandFromReceipt : lineSubTotal + taxFromReceipt,
  };
  const receiptFingerprint = buildReceiptFingerprint({
    warehouseName: ocr.warehouseName,
    totals,
    items: processedItems.map((it) => ({
      name: it?.snapshot?.name,
      qty: it?.qty,
      unitPrice: it?.unitPrice,
      totalPrice: it?.totalPrice,
    })),
  });
  const receiptLooseFingerprint = buildReceiptLooseFingerprint({
    warehouseName: ocr.warehouseName,
    grandTotal: totals.grandTotal,
    items: processedItems.map((it) => ({ name: it?.snapshot?.name })),
  });

  const duplicate = await Purchase.findOne({
    customerId: new Types.ObjectId(userId),
    receiptFingerprint,
  })
    .select("_id createdAt")
    .lean();
  if (duplicate) {
    logger.warn("[fromReceiptRewards] Blocked strict fingerprint duplicate", {
      userId,
      existingPurchaseId: String(duplicate._id),
      receiptFingerprint: receiptFingerprint.slice(0, 12),
    });
    throw new Exception(
      "Duplicate receipt detected. This receipt was already scanned.",
      Exception.Type.AlreadyExists
    );
  }

  const looseDuplicate = await Purchase.findOne({
    customerId: new Types.ObjectId(userId),
    receiptLooseFingerprint,
  })
    .select("_id createdAt")
    .lean();
  if (looseDuplicate) {
    logger.warn("[fromReceiptRewards] Blocked loose fingerprint duplicate", {
      userId,
      existingPurchaseId: String(looseDuplicate._id),
      receiptLooseFingerprint: receiptLooseFingerprint.slice(0, 12),
      grandTotal: totals.grandTotal,
      warehouseName: ocr.warehouseName ?? null,
    });
    throw new Exception(
      "Duplicate receipt detected. You already scanned this receipt.",
      Exception.Type.AlreadyExists
    );
  }

  // Legacy rows may lack receiptLooseFingerprint — compare computed loose hash.
  const legacyCandidates: any[] = await Purchase.find({
    customerId: new Types.ObjectId(userId),
    notes: { $regex: /^Rewards receipt scan/ },
    "totals.grandTotal": totals.grandTotal,
    receiptLooseFingerprint: { $exists: false },
  })
    .select("_id items receiptWarehouseName totals")
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  for (const candidate of legacyCandidates) {
    const legacyLoose = buildReceiptLooseFingerprint({
      warehouseName: candidate.receiptWarehouseName ?? ocr.warehouseName,
      grandTotal: candidate.totals?.grandTotal ?? totals.grandTotal,
      items: (candidate.items || []).map((it: any) => ({ name: it?.snapshot?.name })),
    });
    if (legacyLoose === receiptLooseFingerprint) {
      logger.warn("[fromReceiptRewards] Blocked legacy loose duplicate", {
        userId,
        existingPurchaseId: String(candidate._id),
        receiptLooseFingerprint: receiptLooseFingerprint.slice(0, 12),
      });
      throw new Exception(
        "Duplicate receipt detected. You already scanned this receipt.",
        Exception.Type.AlreadyExists
      );
    }
  }

  const baseRaw = totals.grandTotal > 0 ? totals.grandTotal : lineSubTotal;
  const base = Math.round(baseRaw * 100) / 100;

  const tier = rewardsTier as TaskLevel;
  const monthKey = utcMonthKey(new Date());
  const spendBeforeMonth = await sumCustomerRewardsMonthSpend(Purchase, String(user._id), monthKey);
  const projectedMonthSpend = Math.round((spendBeforeMonth + base) * 100) / 100;

  if (tier === "silver" && projectedMonthSpend < UNLOCK_SILVER_MONTH_USD) {
    throw new Exception(
      `Silver unlocks at $${UNLOCK_SILVER_MONTH_USD} in spending this month (rewards receipts). ` +
      `Including this receipt: $${projectedMonthSpend.toFixed(2)}.`,
      Exception.Type.InvalidParam
    );
  }
  if (tier === "gold" && projectedMonthSpend < UNLOCK_GOLD_MONTH_USD) {
    throw new Exception(
      `Gold unlocks at $${UNLOCK_GOLD_MONTH_USD} in spending this month (rewards receipts). ` +
      `Including this receipt: $${projectedMonthSpend.toFixed(2)}.`,
      Exception.Type.InvalidParam
    );
  }

  let cashback = 0;
  let notes = "";
  const dayKey = utcDayKey(new Date());

  if (tier === "bronze") {
    const u = await User.findById(user._id).select("rewardsBronzeDailyProgress").lean();
    let prog = (u as any)?.rewardsBronzeDailyProgress as
      | {
        dayKey?: string;
        receiptCount?: number;
        totalSpending?: number;
        bronzePayoutIssued?: boolean;
      }
      | undefined;

    if (!prog || prog.dayKey !== dayKey) {
      prog = { dayKey, receiptCount: 0, totalSpending: 0, bronzePayoutIssued: false };
    }

    const receiptCount = (Number(prog.receiptCount) || 0) + 1;
    const totalSpending = Math.round(((Number(prog.totalSpending) || 0) + base) * 100) / 100;
    const alreadyPaid = Boolean(prog.bronzePayoutIssued);

    if (!alreadyPaid && (receiptCount >= BRONZE_DAILY_MIN_RECEIPTS || totalSpending >= BRONZE_DAILY_MIN_SPEND)) {
      cashback = Math.round(totalSpending * BRONZE_CASHBACK_RATE * 100) / 100;
      if (!Number.isFinite(cashback) || cashback < 0) cashback = 0;

      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            rewardsBronzeDailyProgress: {
              dayKey,
              receiptCount,
              totalSpending,
              bronzePayoutIssued: true,
            },
          },
          ...(cashback > 0 ? { $inc: { "rewardsCashbackByTier.bronze": cashback } } : {}),
        }
      );

      notes =
        `Rewards receipt scan (bronze). Daily threshold met (${receiptCount} receipt(s), $${totalSpending.toFixed(2)}). ` +
        `Cashback +$${cashback.toFixed(2)} (0.8% of $${totalSpending.toFixed(2)} for the day).`;
    } else {
      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            rewardsBronzeDailyProgress: {
              dayKey,
              receiptCount,
              totalSpending,
              bronzePayoutIssued: alreadyPaid,
            },
          },
        }
      );

      if (alreadyPaid) {
        notes =
          `Rewards receipt scan (bronze). No cashback for this scan — bronze daily reward already credited today. ` +
          `(Day total: ${receiptCount} receipt(s), $${totalSpending.toFixed(2)}.)`;
      } else {
        notes =
          `Rewards receipt scan (bronze). No cashback yet — need ${BRONZE_DAILY_MIN_RECEIPTS} receipts in one day ` +
          `or $${BRONZE_DAILY_MIN_SPEND} total spending (today: ${receiptCount} receipt(s), $${totalSpending.toFixed(2)}). ` +
          `When you qualify, 0.8% of that day’s total applies once.`;
      }
    }
  } else if (tier === "silver") {
    const u = await User.findById(user._id).select("rewardsSilverDailyProgress").lean();
    let prog = (u as any)?.rewardsSilverDailyProgress as
      | { dayKey?: string; receiptCount?: number; totalSpending?: number; payoutIssued?: boolean }
      | undefined;

    if (!prog || prog.dayKey !== dayKey) {
      prog = { dayKey, receiptCount: 0, totalSpending: 0, payoutIssued: false };
    }

    const receiptCount = (Number(prog.receiptCount) || 0) + 1;
    const totalSpending = Math.round(((Number(prog.totalSpending) || 0) + base) * 100) / 100;
    const alreadyPaid = Boolean(prog.payoutIssued);

    if (!alreadyPaid && (receiptCount >= SILVER_DAILY_MIN_RECEIPTS || totalSpending >= SILVER_DAILY_MIN_SPEND)) {
      cashback = Math.round(totalSpending * SILVER_CASHBACK_RATE * 100) / 100;
      if (!Number.isFinite(cashback) || cashback < 0) cashback = 0;

      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            rewardsSilverDailyProgress: {
              dayKey,
              receiptCount,
              totalSpending,
              payoutIssued: true,
            },
          },
          ...(cashback > 0 ? { $inc: { "rewardsCashbackByTier.silver": cashback } } : {}),
        }
      );

      notes =
        `Rewards receipt scan (silver). Daily threshold met (${receiptCount} receipt(s), $${totalSpending.toFixed(2)}). ` +
        `Cashback +$${cashback.toFixed(2)} (1% of $${totalSpending.toFixed(2)} for the day).`;
    } else {
      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            rewardsSilverDailyProgress: {
              dayKey,
              receiptCount,
              totalSpending,
              payoutIssued: alreadyPaid,
            },
          },
        }
      );

      if (alreadyPaid) {
        notes =
          `Rewards receipt scan (silver). No cashback for this scan — silver daily reward already credited today. ` +
          `(Day: ${receiptCount} receipt(s), $${totalSpending.toFixed(2)}.)`;
      } else {
        notes =
          `Rewards receipt scan (silver). No cashback yet — need ${SILVER_DAILY_MIN_RECEIPTS} receipts in one day ` +
          `or $${SILVER_DAILY_MIN_SPEND} total spending (today: ${receiptCount} receipt(s), $${totalSpending.toFixed(2)}). ` +
          `When you qualify, 1% of that day’s total applies once.`;
      }
    }
  } else {
    const u = await User.findById(user._id).select("rewardsGoldDailyProgress").lean();
    let prog = (u as any)?.rewardsGoldDailyProgress as
      | { dayKey?: string; receiptCount?: number; totalSpending?: number; payoutIssued?: boolean }
      | undefined;

    if (!prog || prog.dayKey !== dayKey) {
      prog = { dayKey, receiptCount: 0, totalSpending: 0, payoutIssued: false };
    }

    const receiptCount = (Number(prog.receiptCount) || 0) + 1;
    const totalSpending = Math.round(((Number(prog.totalSpending) || 0) + base) * 100) / 100;
    const alreadyPaid = Boolean(prog.payoutIssued);

    if (!alreadyPaid && (receiptCount >= GOLD_DAILY_MIN_RECEIPTS || totalSpending >= GOLD_DAILY_MIN_SPEND)) {
      cashback = Math.round(totalSpending * GOLD_CASHBACK_RATE * 100) / 100;
      if (!Number.isFinite(cashback) || cashback < 0) cashback = 0;

      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            rewardsGoldDailyProgress: {
              dayKey,
              receiptCount,
              totalSpending,
              payoutIssued: true,
            },
          },
          ...(cashback > 0 ? { $inc: { "rewardsCashbackByTier.gold": cashback } } : {}),
        }
      );

      notes =
        `Rewards receipt scan (gold). Daily threshold met (${receiptCount} receipt(s), $${totalSpending.toFixed(2)}). ` +
        `Cashback +$${cashback.toFixed(2)} (1.2% of $${totalSpending.toFixed(2)} for the day).`;
    } else {
      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            rewardsGoldDailyProgress: {
              dayKey,
              receiptCount,
              totalSpending,
              payoutIssued: alreadyPaid,
            },
          },
        }
      );

      if (alreadyPaid) {
        notes =
          `Rewards receipt scan (gold). No cashback for this scan — gold daily reward already credited today. ` +
          `(Day: ${receiptCount} receipt(s), $${totalSpending.toFixed(2)}.)`;
      } else {
        notes =
          `Rewards receipt scan (gold). No cashback yet — need ${GOLD_DAILY_MIN_RECEIPTS} receipts in one day ` +
          `or $${GOLD_DAILY_MIN_SPEND} total spending (today: ${receiptCount} receipt(s), $${totalSpending.toFixed(2)}). ` +
          `When you qualify, 1.2% of that day’s total applies once.`;
      }
    }
  }

  const newPurchase: Partial<IPurchase<Types.ObjectId>> = {
    customerId: new Types.ObjectId(userId),
    receiptFingerprint,
    receiptLooseFingerprint,
    receiptImageHash,
    receiptWarehouseName: ocr.warehouseName?.trim() || undefined,
    createdAt: new Date(),
    items: processedItems,
    totals,
    payment: inferPaymentTypeFromReceiptOcr(ocr),
    status: PurchaseStatus.FULFILLED,
    notes:
      ocr.paymentMethod?.trim()?.length ?
        `${notes} Tender: ${ocr.paymentMethod.trim()}.`
        : notes,
  };

  let promoEarnings: Awaited<
    ReturnType<typeof import("../../services/src/promoMatchService").evaluatePromosForReceipt>
  > | null = null;
  let savedPurchaseId: string | undefined;

  try {
    const purchaseInstance = new Purchase(newPurchase);
    await purchaseInstance.save();
    savedPurchaseId = String(purchaseInstance._id);

    try {
      const { evaluatePromosForReceipt } = await import("../../services/src/promoMatchService");
      promoEarnings = await evaluatePromosForReceipt(req, {
        userId,
        storeId: "",
        purchaseId: String(purchaseInstance._id),
        totalSpend: totals.grandTotal,
        items: processedItems.map((it) => ({
          rawName: it?.snapshot?.name,
          normalizedName: it?.snapshot?.name,
          quantity: it?.qty,
          price: it?.unitPrice,
          totalPrice: it?.totalPrice,
        })),
      });
      logger.info("[fromReceiptRewards] Promo evaluation done", {
        userId,
        purchaseId: String(purchaseInstance._id),
        coinsCredited: promoEarnings?.coinsCredited ?? 0,
        claimsCompleted: promoEarnings?.claimsCompleted ?? 0,
        promosTouched: promoEarnings?.promoProductIds?.length ?? 0,
        perPromo: (promoEarnings?.perPromo ?? []).map((p) => ({
          promoProductId: p.promoProductId,
          productName: p.productName,
          currentSpend: p.currentSpend,
          spendThreshold: p.spendThreshold,
          claimCompleted: p.claimCompleted,
        })),
      });
    } catch (promoErr) {
      logger.warn("[fromReceiptRewards] promo evaluation failed (non-fatal)", {
        userId,
        message: (promoErr as Error)?.message,
      });
    }

    try {
      const { completeReferral } = await import("../../services/src/referralService");
      await completeReferral((req as any).models, String(user._id));
    } catch (referralErr) {
      logger.warn("[fromReceiptRewards] referral completion failed (non-fatal)", {
        userId,
        message: (referralErr as Error)?.message,
      });
    }
  } catch (err: any) {
    if (isMongoDuplicateKeyError(err)) {
      logger.warn("[fromReceiptRewards] Blocked DB duplicate key on save", {
        userId,
        message: err?.message,
      });
      throw new Exception(
        "Duplicate receipt detected. This receipt was already scanned.",
        Exception.Type.AlreadyExists
      );
    }
    logger.error("[fromReceiptRewards] Purchase save failed", {
      userId,
      message: err?.message,
    });
    throw new Exception(`Purchase creation failed: ${err.message}`, Exception.Type.InternalError);
  }

  clearUserPurchaseProfile(String(user._id));

  await evaluateCustomerTasks((req as any).models, String(user._id));
  await applyMonthlyTierBalanceTransfers(req, String(user._id));

  logger.info("[fromReceiptRewards] Receipt saved", {
    userId,
    purchaseId: savedPurchaseId,
    linesParsed: lines.length,
    grandTotal: totals.grandTotal,
    cashbackCredited: cashback,
    monthSpend: projectedMonthSpend,
    tier,
    promoCoins: promoEarnings?.coinsCredited ?? 0,
    warehouseName: ocr.warehouseName ?? undefined,
    receiptFingerprint: receiptFingerprint.slice(0, 12),
    receiptLooseFingerprint: receiptLooseFingerprint.slice(0, 12),
  });

  return {
    summary: {
      linesParsed: lines.length,
      cashbackCredited: cashback,
      tier,
      monthSpend: projectedMonthSpend,
      unlockSilver: projectedMonthSpend >= UNLOCK_SILVER_MONTH_USD,
      unlockGold: projectedMonthSpend >= UNLOCK_GOLD_MONTH_USD,
      promoEarnings: promoEarnings ?? undefined,
    },
  };
};

/** Customer-only: list receipt scans from Rewards / Digital Receipts (snapshot purchases). */
const listMyDigitalReceipts = async (req: Request) => {
  const user = (req as any).user;
  if (!user?._id || user.role !== UserRole.CUSTOMER) {
    throw new Exception("Customers only", Exception.Type.AuthFailed);
  }

  const Purchase = (req as any).models.purchase;
  const list = await Purchase.find({
    customerId: user._id,
    notes: { $regex: /^Rewards receipt scan/ },
  })
    .select("_id createdAt totals items notes")
    .sort({ createdAt: -1 })
    .lean();

  let totalSpending = 0;
  const receipts = list.map((p: any) => {
    const gt = Number(p.totals?.grandTotal) || 0;
    totalSpending += gt;
    return {
      _id: String(p._id),
      createdAt: p.createdAt,
      grandTotal: gt,
      lineCount: Array.isArray(p.items) ? p.items.length : 0,
      notes: typeof p.notes === "string" ? p.notes : undefined,
    };
  });

  return {
    totalSpending: Math.round(totalSpending * 100) / 100,
    receipts,
  };
};

const getCustomerReceiptDetail = async (req: Request) => {
  const user = (req as any).user;
  if (!user?._id || user.role !== UserRole.CUSTOMER) {
    throw new Exception("Customers only", Exception.Type.AuthFailed);
  }
  const { id } = req.params;
  const Purchase = (req as any).models.purchase;
  const p = await Purchase.findOne({
    _id: id,
    customerId: user._id,
    notes: { $regex: /^Rewards receipt scan/ },
  }).lean();

  if (!p) {
    throw new Exception("Receipt not found", Exception.Type.NotFound);
  }

  const items = (p as any).items || [];
  const totals = (p as any).totals || {};
  const purchaseId = String((p as any)._id);

  try {
    const { evaluatePromosForReceipt } = await import("../../services/src/promoMatchService");
    const promoEarnings = await evaluatePromosForReceipt(req, {
      userId: String(user._id),
      storeId: "",
      purchaseId,
      totalSpend: Number(totals.grandTotal) || 0,
      items: items.map((it: any) => ({
        rawName: it.snapshot?.name ?? "",
        normalizedName: it.snapshot?.name ?? "",
        quantity: it.qty ?? 1,
        price: it.unitPrice ?? 0,
        totalPrice: it.totalPrice ?? 0,
      })),
    });
    logger.info("[getCustomerReceiptDetail] Promo re-sync done", {
      userId: String(user._id),
      purchaseId,
      coinsCredited: promoEarnings?.coinsCredited ?? 0,
      claimsCompleted: promoEarnings?.claimsCompleted ?? 0,
    });
  } catch (promoErr) {
    logger.warn("[getCustomerReceiptDetail] promo evaluation failed (non-fatal)", {
      userId: String(user._id),
      purchaseId,
      message: (promoErr as Error)?.message,
    });
  }

  return {
    _id: purchaseId,
    createdAt: (p as any).createdAt,
    notes: (p as any).notes,
    merchantName: typeof (p as any).receiptWarehouseName === "string" ? (p as any).receiptWarehouseName : undefined,
    totals: {
      subTotal: Number(totals.subTotal) || 0,
      tax: Number(totals.tax) || 0,
      grandTotal: Number(totals.grandTotal) || 0,
    },
    items: items.map((it: any) => ({
      name: it.snapshot?.name ?? "",
      qty: it.qty ?? 0,
      unitPrice: it.unitPrice ?? 0,
      totalPrice: it.totalPrice ?? 0,
    })),
  };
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
    .populate("warehouseId", "name location contact")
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
    .populate("warehouseId", "name location contact")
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

/** Find app rewards receipt scans only (same filter as listMyDigitalReceipts). */
const REWARDS_RECEIPT_NOTES = /^Rewards receipt scan/;

const MS_WEEK = 7 * 24 * 60 * 60 * 1000;

/**
 * Admin: aggregate spending from Find customers’ rewards / digital receipt scans.
 * Weekly buckets are contiguous 7-day windows ending at request time.
 */
const adminFindCustomerSpendingInsights = async (req: Request) => {
  const user = (req as any).user;
  if (!user?._id || user.role !== UserRole.ADMIN) {
    throw new Exception("Admin only", Exception.Type.AuthFailed);
  }

  const weeksRaw = Number((req.query as { weeks?: string }).weeks);
  const weeks = Number.isFinite(weeksRaw) ? Math.min(52, Math.max(1, Math.floor(weeksRaw))) : 8;

  const Purchase = (req as any).models.purchase;
  const end = new Date();
  const start = new Date(end.getTime() - weeks * MS_WEEK);

  const baseMatch: Record<string, unknown> = {
    customerId: { $exists: true, $ne: null },
    notes: { $regex: REWARDS_RECEIPT_NOTES },
    createdAt: { $gte: start },
  };

  const [weeklyAgg, topLines, summaryAgg] = await Promise.all([
    Purchase.aggregate([
      { $match: baseMatch },
      {
        $addFields: {
          bucket: {
            $floor: {
              $divide: [{ $subtract: ["$createdAt", start] }, MS_WEEK],
            },
          },
        },
      },
      { $match: { bucket: { $gte: 0, $lt: weeks } } },
      {
        $group: {
          _id: "$bucket",
          totalSpend: { $sum: { $ifNull: ["$totals.grandTotal", 0] } },
          receiptCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Purchase.aggregate([
      { $match: baseMatch },
      { $unwind: { path: "$items", preserveNullAndEmptyArrays: false } },
      {
        $project: {
          key: {
            $toLower: { $trim: { input: { $ifNull: ["$items.snapshot.name", ""] } } },
          },
          displayName: { $ifNull: ["$items.snapshot.name", ""] },
          lineSpend: { $ifNull: ["$items.totalPrice", 0] },
        },
      },
      { $match: { key: { $ne: "" } } },
      {
        $group: {
          _id: "$key",
          spend: { $sum: "$lineSpend" },
          lines: { $sum: 1 },
          displayName: { $first: "$displayName" },
        },
      },
      { $sort: { spend: -1 } },
      { $limit: 12 },
    ]),
    Purchase.aggregate([
      { $match: baseMatch },
      {
        $group: {
          _id: "summary",
          totalSpend: { $sum: { $ifNull: ["$totals.grandTotal", 0] } },
          receiptCount: { $sum: 1 },
          customers: { $addToSet: "$customerId" },
        },
      },
    ]),
  ]);

  const byBucket = new Map<number, { totalSpend: number; receiptCount: number }>();
  for (const row of weeklyAgg as any[]) {
    byBucket.set(Number(row._id), {
      totalSpend: Number(row.totalSpend) || 0,
      receiptCount: Number(row.receiptCount) || 0,
    });
  }

  const weekly = [];
  for (let b = 0; b < weeks; b++) {
    const wkStart = new Date(start.getTime() + b * MS_WEEK);
    const row = byBucket.get(b);
    const totalSpend = Math.round(((row?.totalSpend ?? 0) as number) * 100) / 100;
    const receiptCount = row?.receiptCount ?? 0;
    weekly.push({
      index: b,
      weekStart: wkStart.toISOString().slice(0, 10),
      weekLabel: wkStart.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
      totalSpend,
      receiptCount,
    });
  }

  const topLineItems = (topLines as any[]).map((r) => ({
    name: String(r.displayName || r._id || "Unknown").trim() || "Unknown",
    spend: Math.round((Number(r.spend) || 0) * 100) / 100,
    lines: Number(r.lines) || 0,
  }));

  const s = (summaryAgg[0] as any) || {};
  const uniqueCustomers = Array.isArray(s.customers) ? s.customers.length : 0;
  const totalSpend = Math.round((Number(s.totalSpend) || 0) * 100) / 100;
  const receiptCount = Number(s.receiptCount) || 0;
  const avgReceipt = receiptCount > 0 ? Math.round((totalSpend / receiptCount) * 100) / 100 : 0;
  const avgSpendPerActiveCustomer =
    uniqueCustomers > 0 ? Math.round((totalSpend / uniqueCustomers) * 100) / 100 : 0;

  return {
    period: {
      weeks,
      rangeStart: start.toISOString().slice(0, 10),
      rangeEnd: end.toISOString().slice(0, 10),
    },
    summary: {
      totalSpend,
      receiptCount,
      uniqueCustomers,
      avgReceipt,
      avgSpendPerActiveCustomer,
    },
    weekly,
    topLineItems,
  };
};

router.post("/from-receipt", json(fromReceipt));
router.post("/from-receipt-rewards", json(fromReceiptRewards));
router.post("/", json(add));
router.get("/my-digital-receipts", json(listMyDigitalReceipts));
router.get("/customer-receipt/:id", json(getCustomerReceiptDetail));
router.get("/admin/find-customer-spending-insights", json(adminFindCustomerSpendingInsights));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/items", json(updateItems));
router.delete("/:id", json(remove));

export { router, add, fromReceipt, fromReceiptRewards, listMyDigitalReceipts };
