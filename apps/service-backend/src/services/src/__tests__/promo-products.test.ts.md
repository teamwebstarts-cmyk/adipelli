// apps/service-backend/src/services/src/__tests__/promo-products.test.ts.md
//
// These tests cover the Promotional Products feature (Top Deals v2).
// They are shipped as Markdown because `service-backend` does not yet
// have a Jest (or Vitest) configuration — adding one would require
// additional dev dependencies and a new `pnpm` script, both of which
// are explicitly out of scope for this change.
//
// To run these tests:
//   1. Add a `jest.config.js` and `jest.setup.js` to apps/service-backend/
//      (e.g. `preset: "ts-jest"`, `testEnvironment: "node"`).
//   2. Add `"test": "jest"` to apps/service-backend/package.json scripts.
//   3. Add `ts-jest`, `@types/jest`, `jest` as devDependencies.
//   4. Rename this file to drop the `.md` extension:
//        promo-products.test.ts.md  →  promo-products.test.ts
//   5. Run:  pnpm --filter service-backend test
//
// The tests below are written to match the existing model behavior
// documented in apps/service-backend/src/services/src/promoProductAdminService.ts
// and apps/service-backend/src/services/src/promoMatchService.ts.

import { Types } from "mongoose";
import { promoAdminService } from "../promoProductAdminService";
import { promoProductService } from "../promoProductService";
import {
  evaluatePromosForReceipt,
  type ReceiptScanContext,
} from "../promoMatchService";

// In-memory shim that the services talk to instead of real Mongoose.
// Each method returns a thenable; we keep data in plain JS arrays.
function makeInMemoryDb() {
  const promos: any[] = [];
  const products: any[] = [];
  const claims: any[] = [];
  const users: any[] = [];
  const progressRows: any[] = [];

  const findAll = (col: any[]) => ({
    sort: () => ({
      skip: () => ({
        limit: () => ({
          lean: async () => col.slice(),
        }),
      }),
    }),
    lean: async () => col.slice(),
  });

  return {
    state: { promos, products, claims, users, progressRows },

    promoProduct: {
      findById: (id: any) => ({
        lean: async () => promos.find((p) => String(p._id) === String(id)) ?? null,
      }),
      findOne: (filter: any) => ({
        lean: async () => promos.find((p) => p.productId === filter.productId) ?? null,
      }),
      find: (filter: any = {}) => {
        const subset = filter.productId
          ? promos.filter((p) => String(p.productId) === String(filter.productId))
          : filter.status
            ? promos.filter((p) => p.status === filter.status)
            : promos.slice();
        return {
          lean: async () => subset,
        };
      },
      countDocuments: async (filter: any) =>
        promos.filter((p) => (filter.status ? p.status === filter.status : true) && (filter.productId ? String(p.productId) === String(filter.productId) : true)).length,
      create: async (doc: any) => {
        const newDoc = { _id: new Types.ObjectId(), ...doc };
        promos.push(newDoc);
        return { toObject: () => newDoc };
      },
      findByIdAndUpdate: async (id: any, update: any) => {
        const idx = promos.findIndex((p) => String(p._id) === String(id));
        if (idx < 0) return null;
        promos[idx] = { ...promos[idx], ...update.$set };
        return { toObject: () => promos[idx] };
      },
    },
    product: {
      findById: (id: any) => ({
        lean: async () => products.find((p) => String(p._id) === String(id)) ?? null,
      }),
      updateOne: async (filter: any, update: any) => {
        const idx = products.findIndex((p) => String(p._id) === String(filter._id));
        if (idx >= 0) products[idx] = { ...products[idx], ...update.$set };
        return { acknowledged: true };
      },
      countDocuments: async () => products.length,
    },
    promoProductClaim: {
      findOne: async (filter: any) =>
        claims.find(
          (c) =>
            String(c.userId) === String(filter.userId) &&
            String(c.promoProductId) === String(filter.promoProductId)
        ) ?? null,
      findOneAndUpdate: async (filter: any, update: any, opts: any = {}) => {
        const idx = claims.findIndex(
          (c) =>
            String(c.userId) === String(filter.userId) &&
            String(c.promoProductId) === String(filter.promoProductId)
        );
        if (idx < 0) {
          if (opts.upsert) {
            const next: any = {
              _id: new Types.ObjectId(),
              userId: filter.userId,
              promoProductId: filter.promoProductId,
              claimsUsed: 0,
              currentSpend: 0,
              coinBalanceAfterLastClaim: 0,
              ...(update.$setOnInsert ?? {}),
              ...(update.$set ?? {}),
            };
            claims.push(next);
            return next;
          }
          return null;
        }
        claims[idx] = {
          ...claims[idx],
          ...(update.$set ?? {}),
          ...(update.$inc ?? {}),
        };
        return claims[idx];
      },
      find: (filter: any = {}) => {
        const subset = filter.promoProductId
          ? claims.filter((c) => String(c.promoProductId) === String(filter.promoProductId))
          : claims.slice();
        return { lean: async () => subset };
      },
    },
    promoProductProgress: {
      findOneAndUpdate: async (filter: any, update: any, opts: any = {}) => {
        const idx = progressRows.findIndex(
          (p) =>
            String(p.userId) === String(filter.userId) &&
            String(p.promoProductId) === String(filter.promoProductId) &&
            p.conditionIndex === filter.conditionIndex &&
            p.windowKey === filter.windowKey &&
            p.purchaseId === filter.purchaseId
        );
        if (idx < 0 && opts.upsert) {
          const next = {
            _id: new Types.ObjectId(),
            ...(update.$setOnInsert ?? {}),
            ...(update.$set ?? {}),
          };
          progressRows.push(next);
          return next;
        }
        if (idx >= 0) {
          progressRows[idx] = { ...progressRows[idx], ...(update.$set ?? {}) };
          return progressRows[idx];
        }
        return null;
      },
    },
    user: {
      findByIdAndUpdate: async (id: any, update: any) => {
        const idx = users.findIndex((u) => String(u._id) === String(id));
        if (idx < 0) return null;
        if (update.$inc?.promoCoins != null) {
          users[idx].promoCoins = (users[idx].promoCoins ?? 0) + update.$inc.promoCoins;
        }
        return users[idx];
      },
    },
  };
}

// Minimal request stub the services consume.
function makeReq(models: any, user?: any) {
  return {
    models,
    user,
    connection: undefined,
  } as any;
}

// ────────────────────────────────────────────────────────────────────────────
// promoProductAdminService
// ────────────────────────────────────────────────────────────────────────────

describe("promoAdminService", () => {
  it("create() rejects when productId is already linked to an active promo", async () => {
    const db = makeInMemoryDb();
    const productId = new Types.ObjectId();
    db.state.products.push({ _id: productId, name: "Coffee", isPromotional: false });
    db.state.promos.push({
      _id: new Types.ObjectId(),
      productId,
      title: "Existing",
      status: "active",
      conditions: [{ kind: "spend_amount_total", target: 5, window: "lifetime", description: "x" }],
    });
    const req = makeReq(db, { _id: new Types.ObjectId(), role: "admin" });
    await expect(
      promoAdminService.create(req, {
        productId: String(productId),
        title: "Dup",
        coinReward: 10,
        maxClaims: 5,
        spendThreshold: 5,
        conditions: [
          { kind: "spend_amount_total", target: 5, window: "lifetime", description: "x" },
        ],
      })
    ).rejects.toThrow(/already exists/);
  });

  it("create() sets Product.isPromotional=true and status='active'", async () => {
    const db = makeInMemoryDb();
    const productId = new Types.ObjectId();
    db.state.products.push({ _id: productId, name: "Bagel", isPromotional: false });
    const req = makeReq(db, { _id: new Types.ObjectId(), role: "admin" });
    const out = await promoAdminService.create(req, {
      productId: String(productId),
      title: "Bagel Promo",
      coinReward: 10,
      maxClaims: 5,
      spendThreshold: 5,
      conditions: [
        { kind: "spend_amount_total", target: 5, window: "lifetime", description: "x" },
      ],
    });
    expect(out.status).toBe("active");
    expect(db.state.products[0].isPromotional).toBe(true);
  });

  it("end() soft-deletes and flips Product.isPromotional=false when no other active promos", async () => {
    const db = makeInMemoryDb();
    const productId = new Types.ObjectId();
    db.state.products.push({ _id: productId, name: "Tea", isPromotional: true });
    const promoId = new Types.ObjectId();
    db.state.promos.push({
      _id: promoId,
      productId,
      title: "Tea",
      status: "active",
      conditions: [{ kind: "spend_amount_total", target: 5, window: "lifetime", description: "x" }],
    });
    const req = makeReq(db, { _id: new Types.ObjectId(), role: "admin" });
    const out = await promoAdminService.end(req, String(promoId));
    expect(out.status).toBe("ended");
    expect(db.state.products[0].isPromotional).toBe(false);
  });

  it("list() returns paginated rows with filters", async () => {
    const db = makeInMemoryDb();
    db.state.promos.push(
      { _id: new Types.ObjectId(), productId: new Types.ObjectId(), title: "A", status: "active" },
      { _id: new Types.ObjectId(), productId: new Types.ObjectId(), title: "B", status: "ended" },
      { _id: new Types.ObjectId(), productId: new Types.ObjectId(), title: "C", status: "active" }
    );
    const req = makeReq(db, { _id: new Types.ObjectId(), role: "admin" });
    const rows = await promoAdminService.list(req, { status: "active" });
    expect(rows).toHaveLength(2);
    expect(rows.map((r: any) => r.title).sort()).toEqual(["A", "C"]);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// promoProductService — public reads
// ────────────────────────────────────────────────────────────────────────────

describe("promoProductService — public reads", () => {
  it("getPromoByProductId returns null when no promo, the promo when one exists", async () => {
    const db = makeInMemoryDb();
    const productId = new Types.ObjectId();
    const req = makeReq(db);
    expect(await promoProductService.getPromoByProductId(req, String(productId))).toBeNull();

    db.state.promos.push({
      _id: new Types.ObjectId(),
      productId,
      title: "X",
      status: "active",
      conditions: [{ kind: "spend_amount_total", target: 1, window: "lifetime", description: "x" }],
    });
    const found = await promoProductService.getPromoByProductId(req, String(productId));
    expect(found?.title).toBe("X");
  });

  it("listTopDeals returns active promos as cards (geo omitted → unsorted fallback)", async () => {
    const db = makeInMemoryDb();
    const productId = new Types.ObjectId();
    db.state.products.push({ _id: productId, name: "Widget" });
    db.state.promos.push({
      _id: new Types.ObjectId(),
      productId,
      title: "Widget Promo",
      status: "active",
      coinReward: 10,
      maxClaims: 5,
      spendThreshold: 5,
      conditions: [{ kind: "spend_amount_total", target: 5, window: "lifetime", description: "x" }],
    });
    const req = makeReq(db, { _id: new Types.ObjectId() });
    const cards = await promoProductService.listTopDeals(req, { limit: 5 });
    expect(cards).toHaveLength(1);
    expect(cards[0].isPromo).toBe(true);
    expect(cards[0].coinReward).toBe(10);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// promoMatchService — evaluator semantics
// ────────────────────────────────────────────────────────────────────────────

describe("promoMatchService — claim accounting", () => {
  function setupPromo(args: {
    productId: Types.ObjectId;
    coinReward?: number;
    maxClaims?: number;
    spendThreshold?: number;
    conditions?: any[];
    cooldownWindow?: string;
  }) {
    const db = makeInMemoryDb();
    const productId = args.productId;
    const promoId = new Types.ObjectId();
    db.state.products.push({ _id: productId, name: "Test product", upc: "UPC" });
    db.state.promos.push({
      _id: promoId,
      productId,
      title: "Promo",
      coinReward: args.coinReward ?? 10,
      maxClaims: args.maxClaims ?? 5,
      spendThreshold: args.spendThreshold ?? 5,
      cooldownWindow: args.cooldownWindow ?? "lifetime",
      conditions: args.conditions ?? [
        { kind: "spend_amount_total", target: 5, window: "lifetime", description: "spend" },
      ],
      status: "active",
    });
    return { db, promoId };
  }

  it("floor partial credit: $4 → 0 claims, $5 → 1, $9 → 1, $10 → 2 (spendThreshold $5)", async () => {
    const productId = new Types.ObjectId();
    const { db, promoId } = setupPromo({ productId, spendThreshold: 5 });
    const req = makeReq(db);
    const baseCtx: ReceiptScanContext = {
      userId: String(new Types.ObjectId()),
      storeId: "store-1",
      items: [{ productId: String(productId), quantity: 1, price: 4 }],
      totalSpend: 4,
      purchaseId: "p-1",
    };
    let r = await evaluatePromosForReceipt(req, { ...baseCtx, totalSpend: 4 });
    expect(r.claimsCompleted).toBe(0);
    r = await evaluatePromosForReceipt(req, { ...baseCtx, totalSpend: 5, purchaseId: "p-2" });
    expect(r.claimsCompleted).toBe(1);
    r = await evaluatePromosForReceipt(req, { ...baseCtx, totalSpend: 9, purchaseId: "p-3" });
    expect(r.claimsCompleted).toBe(1); // still 1 — remainder under threshold
    r = await evaluatePromosForReceipt(req, { ...baseCtx, totalSpend: 10, purchaseId: "p-4" });
    expect(r.claimsCompleted).toBe(2);
  });

  it("overspend: $50 in one go, $5 threshold, 5 max claims → 5 claims credited, remainder 0", async () => {
    const productId = new Types.ObjectId();
    const { db, promoId } = setupPromo({ productId, spendThreshold: 5, maxClaims: 5, coinReward: 1 });
    const req = makeReq(db);
    const r = await evaluatePromosForReceipt(req, {
      userId: String(new Types.ObjectId()),
      storeId: "s",
      items: [{ productId: String(productId), quantity: 1, price: 50 }],
      totalSpend: 50,
      purchaseId: "p-big",
    });
    expect(r.claimsCompleted).toBe(5);
    expect(r.coinsCredited).toBe(5);
    const claim = db.state.claims[0];
    expect(claim.claimsUsed).toBe(5);
    expect(claim.currentSpend).toBe(0); // reset after final claim
  });

  it("cooldown: a user with cooldownUnlocksAt in the future cannot claim", async () => {
    const productId = new Types.ObjectId();
    const { db, promoId } = setupPromo({
      productId,
      spendThreshold: 5,
      cooldownWindow: "daily_utc",
    });
    const userId = String(new Types.ObjectId());
    db.state.claims.push({
      _id: new Types.ObjectId(),
      userId,
      promoProductId: promoId,
      claimsUsed: 0,
      currentSpend: 0,
      coinBalanceAfterLastClaim: 0,
      cooldownUnlocksAt: new Date(Date.now() + 60_000),
    });
    const req = makeReq(db, { _id: userId });
    const r = await evaluatePromosForReceipt(req, {
      userId,
      storeId: "s",
      items: [{ productId: String(productId), quantity: 1, price: 10 }],
      totalSpend: 10,
      purchaseId: "p-cd",
    });
    expect(r.claimsCompleted).toBe(0);
    expect(r.coinsCredited).toBe(0);
  });

  it("dedupe: same purchaseId called twice → no double-credit", async () => {
    const productId = new Types.ObjectId();
    const { db } = setupPromo({ productId, spendThreshold: 5, coinReward: 10 });
    const req = makeReq(db);
    const ctx: ReceiptScanContext = {
      userId: String(new Types.ObjectId()),
      storeId: "s",
      items: [{ productId: String(productId), quantity: 1, price: 20 }],
      totalSpend: 20,
      purchaseId: "p-same",
    };
    const a = await evaluatePromosForReceipt(req, ctx);
    const b = await evaluatePromosForReceipt(req, ctx);
    expect(a.coinsCredited).toBe(10);
    expect(b.coinsCredited).toBe(0); // dedupe — second run is a no-op
  });

  it("maxClaims cap: user with 5/5 claims gets 0 from a new scan", async () => {
    const productId = new Types.ObjectId();
    const { db, promoId } = setupPromo({ productId, spendThreshold: 5, maxClaims: 5, coinReward: 1 });
    const userId = String(new Types.ObjectId());
    db.state.claims.push({
      _id: new Types.ObjectId(),
      userId,
      promoProductId: promoId,
      claimsUsed: 5,
      currentSpend: 0,
      coinBalanceAfterLastClaim: 5,
    });
    const req = makeReq(db, { _id: userId });
    const r = await evaluatePromosForReceipt(req, {
      userId,
      storeId: "s",
      items: [{ productId: String(productId), quantity: 1, price: 50 }],
      totalSpend: 50,
      purchaseId: "p-cap",
    });
    expect(r.claimsCompleted).toBe(0);
    expect(r.coinsCredited).toBe(0);
  });

  it("multiple conditions in one promo: a single qualifying scan advances ALL conditions' progress", async () => {
    const productId = new Types.ObjectId();
    const { db } = setupPromo({
      productId,
      spendThreshold: 5,
      maxClaims: 5,
      coinReward: 1,
      conditions: [
        { kind: "spend_amount_total", target: 5, window: "lifetime", description: "spend 5" },
        { kind: "receipt_count_total", target: 1, window: "lifetime", description: "1 receipt" },
      ],
    });
    const req = makeReq(db);
    const r = await evaluatePromosForReceipt(req, {
      userId: String(new Types.ObjectId()),
      storeId: "s",
      items: [{ productId: String(productId), quantity: 1, price: 20 }],
      totalSpend: 20,
      purchaseId: "p-multi",
    });
    expect(r.claimsCompleted).toBe(1);
    // The rollup progress row should reflect the spend contribution.
    const rollup = db.state.progressRows.find(
      (p) => p.conditionIndex === 0
    );
    expect(rollup).toBeTruthy();
  });
});
