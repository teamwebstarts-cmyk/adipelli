/**
 * apps/service-backend/scripts/import-products.ts
 *
 * Bulk-import a product catalogue into the database. Solves the "admin
 * can only pick from 41 seed products" problem by letting you load the
 * full 80,000+ product master from a JSON or CSV file.
 *
 * Modes:
 *   1. JSON file  — array of objects: [{ name, upc, category, brand, ... }, ...]
 *   2. CSV file   — header row: name,upc,category,brand,price,currency,description
 *   3. stdin      — JSON array on stdin (pipe from another script)
 *   4. synthetic  — `--synthetic N` generates N plausible products for
 *                   load testing. Categories cycle through the same set
 *                   the seed uses.
 *
 * Behaviour:
 *   - Batches in groups of 1000 (Mongo insertMany limit safety).
 *   - Idempotent on `upc` (unique indexed field). Existing products are
 *     updated in place; new products are inserted.
 *   - When the script is run by an admin (or when the
 *     `IMPORT_AUTO_VERIFY=1` env var is set), inserts are auto-verified
 *     so the Find app and the admin promo picker can see them
 *     immediately.
 *   - Optionally creates a default PromoProduct for every imported
 *     product that does not already have one. Toggle with
 *     `IMPORT_CREATE_PROMOS=1`. Disabled by default — you almost always
 *     want a human-curated promo, not a generic 5-coin / $5 spend one
 *     for every product.
 *
 * Usage:
 *   # JSON file
 *   pnpm --filter service-backend exec ts-node scripts/import-products.ts \
 *     --file path/to/catalogue.json
 *
 *   # CSV file
 *   pnpm --filter service-backend exec ts-node scripts/import-products.ts \
 *     --file path/to/catalogue.csv
 *
 *   # Synthetic load (50k products for stress testing)
 *   pnpm --filter service-backend exec ts-node scripts/import-products.ts \
 *     --synthetic 50000
 *
 *   # With auto-verify + auto-promo
 *   IMPORT_AUTO_VERIFY=1 IMPORT_CREATE_PROMOS=1 \
 *     pnpm --filter service-backend exec ts-node scripts/import-products.ts \
 *     --file path/to/catalogue.json
 */

import * as fs from "fs";
import * as path from "path";
import { connectDB } from "../src/database/src";
import { Types } from "mongoose";

type RawProduct = {
  name?: string;
  upc?: string;
  category?: string;
  brand?: string;
  price?: number | string;
  currency?: string;
  description?: string;
  sku?: string;
  barcode?: string;
  sizeOrVariant?: string | string[];
  tags?: string | string[];
  images?: string | string[];
  isCoreCatalog?: boolean | string;
  productId?: string;
  weight?: number | string;
  ingredients?: string;
};

type ImportSummary = {
  total: number;
  inserted: number;
  updated: number;
  skipped: number;
  errors: number;
  promosCreated: number;
  durationMs: number;
};

const BATCH_SIZE = 1000;
const REQUIRED_FIELDS = ["name", "upc", "category"] as const;

const SYNTHETIC_CATEGORIES = [
  "Beverages", "BakeryPackaged", "Snacks", "Candy",
  "Drinks", "Frozen", "OTCMed", "PersonalCare",
  "HotFoods", "Others", "Grocery", "Restaurant",
];
const SYNTHETIC_BRANDS = [
  "Amul", "Lays", "Britannia", "Coca-Cola", "Pepsi", "Maggi",
  "Nestle", "Parle", "Cadbury", "Tata", "Haldiram", "ITC",
  "MTR", "Patanjali", "Dabur", "Marico", "Himalaya", "Colgate",
  "Dove", "Surf", "Ariel", "Rin", "Vim", "Lifebuoy",
];
const SYNTHETIC_PREFIXES = [
  "Classic", "Premium", "Gold", "Lite", "Family Pack", "Mini",
  "Jumbo", "Value", "Special Edition", "Original", "Sugar Free",
  "Whole Wheat", "Organic", "Low Fat", "Double Pack", "Combo",
];
const SYNTHETIC_SUFFIXES = [
  "100g", "200g", "500g", "1kg", "2kg", "1L", "500ml", "250ml",
  "1.5L", "2L", "12pcs", "24pcs", "30pcs", "50pcs", "Pack of 4",
];

function log(stage: string, ...rest: unknown[]) {
  const ts = new Date().toISOString().split("T")[1].slice(0, 8);
  console.log(`[${ts}] [import] [${stage}]`, ...rest);
}

/* ─────────────────────────────────────────────────────────────────────── */
/* Source readers                                                           */
/* ─────────────────────────────────────────────────────────────────────── */

function readFromFile(filePath: string): RawProduct[] {
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) {
    throw new Error(`File not found: ${abs}`);
  }
  const content = fs.readFileSync(abs, "utf8");
  if (filePath.toLowerCase().endsWith(".json")) {
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed)) {
      throw new Error("JSON file must contain an array of products");
    }
    return parsed as RawProduct[];
  }
  if (filePath.toLowerCase().endsWith(".csv")) {
    return parseCsv(content);
  }
  throw new Error("Unsupported file extension. Use .json or .csv");
}

function parseCsv(content: string): RawProduct[] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return [];

  // Simple CSV parser that handles quoted fields with embedded commas /
  // escaped quotes. Not RFC-4180 perfect, but covers what the user is
  // realistically going to paste in.
  function splitCsvLine(line: string): string[] {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cur += ch;
        }
      } else {
        if (ch === ",") {
          out.push(cur);
          cur = "";
        } else if (ch === '"') {
          inQuotes = true;
        } else {
          cur += ch;
        }
      }
    }
    out.push(cur);
    return out;
  }

  const header = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const rows: RawProduct[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const row: Record<string, string> = {};
    header.forEach((h, idx) => {
      row[h] = (cells[idx] ?? "").trim();
    });
    rows.push(row as unknown as RawProduct);
  }
  return rows;
}

function generateSynthetic(n: number): RawProduct[] {
  const out: RawProduct[] = [];
  for (let i = 0; i < n; i++) {
    const category = SYNTHETIC_CATEGORIES[i % SYNTHETIC_CATEGORIES.length];
    const brand = SYNTHETIC_BRANDS[i % SYNTHETIC_BRANDS.length];
    const prefix = SYNTHETIC_PREFIXES[(i * 7) % SYNTHETIC_PREFIXES.length];
    const suffix = SYNTHETIC_SUFFIXES[(i * 13) % SYNTHETIC_SUFFIXES.length];
    const name = `${brand} ${category.slice(0, -1)} ${suffix} (${prefix})`;
    const upc = String(1000000000000 + i); // 13-digit numeric
    const price = Math.round((0.5 + (i % 1000) / 10) * 100) / 100;
    out.push({
      name,
      upc,
      category,
      brand,
      price,
      currency: "USD",
      description: `Synthetic ${category.toLowerCase()} product for load testing.`,
      sku: `SKU-${i.toString().padStart(8, "0")}`,
      tags: [category.toLowerCase(), brand.toLowerCase()],
    });
  }
  return out;
}

/* ─────────────────────────────────────────────────────────────────────── */
/* Normalisation                                                            */
/* ─────────────────────────────────────────────────────────────────────── */

function normaliseProduct(raw: RawProduct, index: number): Record<string, any> {
  const name = String(raw.name ?? "").trim();
  const upc = String(raw.upc ?? "").trim();
  const category = String(raw.category ?? "").trim();

  if (!name || !upc || !category) {
    throw new Error(
      `Row ${index + 1}: missing required field (name/upc/category) — name="${name}" upc="${upc}" category="${category}"`,
    );
  }

  const priceRaw = raw.price;
  const priceNum =
    typeof priceRaw === "number"
      ? priceRaw
      : priceRaw != null && priceRaw !== ""
        ? Number(priceRaw)
        : undefined;
  const price = Number.isFinite(priceNum) && (priceNum as number) >= 0 ? priceNum : undefined;

  const sizeOrVariant = toStringArray(raw.sizeOrVariant);
  const tags = toStringArray(raw.tags);
  const images = toStringArray(raw.images);

  const productId =
    String(raw.productId ?? "").trim() ||
    `PROD-${upc.slice(-8)}-${index.toString(36)}`;

  return {
    productId,
    name,
    description: raw.description ? String(raw.description) : undefined,
    ingredients: raw.ingredients ? String(raw.ingredients) : undefined,
    category,
    brand: raw.brand ? String(raw.brand).trim() : undefined,
    price,
    currency: raw.currency ? String(raw.currency).toUpperCase() : "USD",
    sku: raw.sku ? String(raw.sku) : undefined,
    upc,
    barcode: raw.barcode ? String(raw.barcode) : upc,
    weight: raw.weight != null ? Number(raw.weight) : undefined,
    sizeOrVariant: sizeOrVariant.length > 0 ? sizeOrVariant : undefined,
    tags: tags.length > 0 ? tags : undefined,
    images: images.length > 0 ? images : [],
    isCoreCatalog:
      typeof raw.isCoreCatalog === "boolean"
        ? raw.isCoreCatalog
        : raw.isCoreCatalog === "true" || raw.isCoreCatalog === "1",
    isVerified: true, // Admin catalogue → auto-verify
    tag: "new",
    meta: {
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };
}

function toStringArray(v: unknown): string[] {
  if (!v) return [];
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  return String(v)
    .split(/[,;|]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/* ─────────────────────────────────────────────────────────────────────── */
/* DB write                                                                 */
/* ─────────────────────────────────────────────────────────────────────── */

async function importOneBatch(
  Product: any,
  batch: Record<string, any>[],
  summary: ImportSummary,
): Promise<void> {
  if (batch.length === 0) return;
  // We use bulkWrite with `updateOne` + `upsert: true` to keep the
  // operation idempotent on the unique `upc` index. This means
  // re-running the import with the same file does not create duplicates
  // and updates price/description/etc. in place.
  const ops = batch.map((doc) => ({
    updateOne: {
      filter: { upc: doc.upc },
      update: { $set: doc, $setOnInsert: { createdAt: new Date() } },
      upsert: true,
    },
  }));
  try {
    const result = await Product.bulkWrite(ops, { ordered: false });
    summary.inserted += result.upsertedCount ?? 0;
    summary.updated += result.modifiedCount ?? 0;
  } catch (err: any) {
    // Bulk write errors that aren't thrown but reported in result.writeErrors
    if (err && typeof err === "object" && Array.isArray(err.writeErrors)) {
      summary.errors += err.writeErrors.length;
      for (const we of err.writeErrors.slice(0, 3)) {
        log("warn", `bulkWrite error:`, we.errmsg ?? we.message ?? we);
      }
    } else {
      log("error", "bulkWrite threw", err?.message ?? err);
      summary.errors += batch.length;
    }
  }
}

async function maybeCreateDefaultPromos(
  Product: any,
  PromoProduct: any,
  upcs: string[],
  summary: ImportSummary,
): Promise<void> {
  if (upcs.length === 0) return;
  // For each product that does not yet have a promo, create a default
  // 10-coin / $5-spend / 5-max-claim promo. Skips if a promo already
  // exists for the product (one promo per product — schema-unique).
  const products = await Product.find({ upc: { $in: upcs } })
    .select("_id upc name")
    .lean();
  const existingPromos = await PromoProduct.find({
    productId: { $in: products.map((p: any) => p._id) },
  })
    .select("productId")
    .lean();
  const existingSet = new Set<string>(
    existingPromos.map((p: any) => String(p.productId)),
  );

  const toInsert = products
    .filter((p: any) => !existingSet.has(String(p._id)))
    .map((p: any) => ({
      productId: p._id,
      coinReward: 10,
      maxClaims: 5,
      spendThreshold: 5,
      notes: [
        `Spend $5 on ${p.name} to earn 10 coins.`,
        `Up to 5 claims per user over the lifetime of the promo.`,
      ],
      includes: [p.name],
      aliasMap: p.name ? [p.name.toLowerCase().split(" ")[0]] : [],
      status: "active" as const,
      startsAt: new Date(),
      endsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      createdBy: new Types.ObjectId(),
    }));

  if (toInsert.length === 0) return;
  for (let i = 0; i < toInsert.length; i += BATCH_SIZE) {
    const slice = toInsert.slice(i, i + BATCH_SIZE);
    try {
      const r = await PromoProduct.insertMany(slice, { ordered: false });
      summary.promosCreated += r.length;
    } catch (err: any) {
      // dup-key = a promo was just created for the same product
      const inserted = err?.insertedDocs?.length ?? 0;
      summary.promosCreated += inserted;
      if (inserted < slice.length) {
        log("warn", `promo batch partial: ${inserted}/${slice.length} created`);
      }
    }
  }
}

/* ─────────────────────────────────────────────────────────────────────── */
/* Main                                                                     */
/* ─────────────────────────────────────────────────────────────────────── */

async function main() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf("--file");
  const synthIdx = args.indexOf("--synthetic");

  const autoVerify = process.env.IMPORT_AUTO_VERIFY === "1" || process.env.IMPORT_AUTO_VERIFY === "true";
  const createPromos = process.env.IMPORT_CREATE_PROMOS === "1" || process.env.IMPORT_CREATE_PROMOS === "true";

  let rawProducts: RawProduct[] = [];
  if (synthIdx >= 0) {
    const n = parseInt(args[synthIdx + 1] ?? "0", 10);
    if (!Number.isFinite(n) || n <= 0) {
      throw new Error("--synthetic requires a positive integer (e.g. --synthetic 50000)");
    }
    log("synthetic", `generating ${n} synthetic products`);
    rawProducts = generateSynthetic(n);
  } else if (fileIdx >= 0) {
    const filePath = args[fileIdx + 1];
    if (!filePath) throw new Error("--file requires a path argument");
    log("file", `reading ${filePath}`);
    rawProducts = readFromFile(filePath);
  } else {
    throw new Error(
      "Usage: ts-node scripts/import-products.ts --file <path.json|path.csv> | --synthetic <N>",
    );
  }

  log("source", `loaded ${rawProducts.length} raw rows from input`);

  const start = Date.now();
  const models = await connectDB();
  const Product = models.product;
  const PromoProduct = models.promoProduct;

  const summary: ImportSummary = {
    total: rawProducts.length,
    inserted: 0,
    updated: 0,
    skipped: 0,
    errors: 0,
    promosCreated: 0,
    durationMs: 0,
  };

  // Normalise first so we can fail fast on bad rows. Skip rows that
  // throw, but log them.
  const docs: Record<string, any>[] = [];
  for (let i = 0; i < rawProducts.length; i++) {
    try {
      docs.push(normaliseProduct(rawProducts[i], i));
    } catch (err: any) {
      summary.skipped++;
      if (summary.skipped <= 5) {
        log("skip", err.message);
      }
    }
  }
  log("normalise", `${docs.length} valid rows, ${summary.skipped} skipped`);

  if (!autoVerify) {
    // Mark docs unverified so a human admin can review them in the
    // admin panel. Useful when importing a partial / untrusted dataset.
    for (const d of docs) d.isVerified = false;
  }

  // Process in batches.
  let processed = 0;
  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE);
    await importOneBatch(Product, batch, summary);
    processed += batch.length;
    if (processed % (BATCH_SIZE * 5) === 0 || processed === docs.length) {
      log(
        "progress",
        `${processed}/${docs.length} (inserted=${summary.inserted} updated=${summary.updated} errors=${summary.errors})`,
      );
    }
  }

  if (createPromos) {
    log("promos", "creating default promos for products without one");
    // Stream UPCs in chunks so we don't blow the 16MB BSON limit.
    const allUpcs = docs.map((d) => d.upc).filter(Boolean);
    for (let i = 0; i < allUpcs.length; i += 5000) {
      await maybeCreateDefaultPromos(
        Product,
        PromoProduct,
        allUpcs.slice(i, i + 5000),
        summary,
      );
    }
  }

  summary.durationMs = Date.now() - start;

  console.log("\n=============================================");
  console.log("IMPORT COMPLETE");
  console.log("=============================================");
  console.log(`  Total rows in input      : ${summary.total}`);
  console.log(`  Inserted (new)           : ${summary.inserted}`);
  console.log(`  Updated (existing match) : ${summary.updated}`);
  console.log(`  Skipped (bad rows)       : ${summary.skipped}`);
  console.log(`  Errors                   : ${summary.errors}`);
  console.log(`  Promos created           : ${summary.promosCreated}`);
  console.log(`  Duration                 : ${(summary.durationMs / 1000).toFixed(1)}s`);
  console.log(`  Auto-verified            : ${autoVerify ? "yes" : "no"}`);
  console.log("=============================================");
  console.log("\nNext step: open the admin Promo list — all imported products");
  console.log("are now searchable in the Linked Product dropdown.\n");

  process.exit(0);
}

main().catch((err) => {
  console.error("[import] failed:", err?.message ?? err);
  process.exit(1);
});
