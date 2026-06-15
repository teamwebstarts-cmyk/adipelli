# Promotional Products (Top Deals v2) — Implementation Plan

> **Status:** Draft, ready for engineering review.
> **Scope:** Finder (mobile), service-backend, web-admin, shared-types.
> **Out of scope (do not touch):** Deals tab Store Deals / For You, generic `Product` CRUD endpoints (`/products/*` non-promo paths), `AdCampaign`, `Wallet` / `Withdrawal` (PayPal), `Auth`, `StoreDetail` rendering, `Search` filters, `Favorite` toggles.

---

## 0. Status & goal

We are introducing a new first-class entity, **Promotional Product** (a.k.a. *promo product* or simply *promo*), that augments the existing `Product` catalog with reward mechanics: each promo is linked to one product, pays out coins per "claim", caps the number of times a user can claim it, requires a per-claim spend threshold (e.g. spend $5 → earn N coins; spend $5 again → earn N coins), and tracks progress per receipt scan. The Finder Home "Top Deals" carousel, the dedicated TopDealsList page, the product detail screen, and the coin badge on every `ProductCard` (Search, Store Detail, Favorites, etc.) will be driven by this new entity. Coins accumulate in a new `User.promoCoins` balance and are surfaced on the home coin badge additively with `rewardsCashbackByTier`. Auto-earning happens silently when a user scans a receipt that contains the linked product (matched by UPC or fuzzy name), producing a non-blocking toast and an in-app notification.

> **What does NOT change:** the Deals tab (`/deals-hub` Store Deals & For You), generic `/products` CRUD, `AdCampaign`, `Wallet` (PayPal / withdrawals), `Auth`, `StoreDetail`, `Search` filter logic, and `Favorite` semantics. The old `IDealCard.rewardPoints` is no longer the source of truth for the Top Deals carousel; everything else remains intact.

---

## 1. Data model (backend)

### 1.1 `Product` extension

Add a single boolean field. Do **not** rename or remove anything.

```ts
// apps/service-backend/src/models/src/product.ts  (add field)
isPromotional: { type: Boolean, default: false, index: true },
```

Rationale: cheap list-level filter, avoids a join in some hot paths (e.g. `getHomeFeed` top-deals list and `getByProductId` lookup). Maintenance of the flag is centralized in a `PromoProduct` Mongoose `pre/post` hook (see §4.4) and a service helper called by admin write paths.

### 1.2 New `PromoProduct` collection

**File:** `apps/service-backend/src/models/src/promoProduct.ts`

```ts
import { Connection, Model, Schema, Types } from "mongoose";
import { IPromoProduct, IPromoCondition, PROMO_STATUSES, PROMO_COOLDOWNS } from "@adipeli/shared-types/src/promoProduct";

type _PromoProduct = IPromoProduct<Types.ObjectId>;

const PromoConditionSchema = new Schema<IPromoCondition>(
  {
    kind: { type: String, required: true },
    target: { type: Number, required: true, min: 0 },
    window: { type: String, enum: [...PROMO_COOLDOWNS.filter(c => c !== "none")], required: true },
    storeId: { type: Schema.Types.ObjectId, ref: "Store" },
    categoryName: { type: String },
    productId: { type: Schema.Types.ObjectId, ref: "Product" },
    description: { type: String, required: true },
  },
  { _id: true }
);

const PromoProductSchema = new Schema<_PromoProduct>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true, unique: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    heroImage: { type: String },
    images: { type: [String], default: [] },
    coinReward: { type: Number, required: true, min: 1 },
    maxClaims: { type: Number, required: true, min: 1, default: 5 },
    spendThreshold: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "USD" },
    cooldownWindow: {
      type: String,
      enum: [...PROMO_COOLDOWNS],
      default: "lifetime",
    },
    conditions: { type: [PromoConditionSchema], required: true, validate: (v: any[]) => v.length >= 1 },
    includes: { type: [String], default: [] },
    excludes: { type: [String], default: [] },
    aliasMap: { type: [String], default: [] }, // admin-curated name synonyms for fuzzy match
    status: { type: String, enum: [...PROMO_STATUSES], default: "active", index: true },
    startsAt: { type: Date, index: true },
    endsAt: { type: Date, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

PromoProductSchema.index({ status: 1, startsAt: -1, endsAt: -1 });
// productId unique index already added via `unique: true` on the field path.

export const promoProduct = (connection: Connection): Model<_PromoProduct> =>
  connection.model<_PromoProduct>("PromoProduct", PromoProductSchema);
```

Notes:
- `productId` is `unique: true` at the schema level. The admin create endpoint will check for an existing `active` promo on the same product and reject; multiple `paused`/`ended` historical rows are **not** permitted by the unique index, so the service layer will reuse the existing row when "creating" a previously-ended promo. (Documented in §4.1.)
- `conditions` is a sub-schema with `_id: true` so each condition has a stable ObjectId for `PromoProductProgress` references.
- `aliasMap` is an extra field beyond §1.3 to support admin overrides for fuzzy matching (risk §10 item #1).

### 1.3 `IPromoCondition` sub-schema

Discriminator-style. The `kind` enum drives UI affordances and the evaluator's branch logic. Optional scope fields are validated by `kind` (admin UI in §7.5 enforces this).

```ts
export const PROMO_CONDITION_KINDS = [
  "spend_amount_total",
  "spend_amount_at_store",
  "receipt_count_total",
  "receipt_count_at_store",
  "buy_specific_product",
  "buy_from_category",
  "make_visits",
  "streak_days",
] as const;
export type PromoConditionKind = typeof PROMO_CONDITION_KINDS[number];
```

The `description` string is mandatory; the admin UI's `ConditionsBuilder` (§7.5) auto-fills it from a template but admins can override.

### 1.4 New `PromoProductProgress` collection (per-user, per-condition)

**File:** `apps/service-backend/src/models/src/promoProductProgress.ts`

Mirrors the pattern in `apps/service-backend/src/models/src/taskProgress.ts` (which is a flat doc keyed by `userId + taskId + windowKey`). One document per (user, promo, conditionIndex, windowKey).

```ts
import { Connection, Model, Schema, Types } from "mongoose";
import { IPromoProductProgress } from "@adipeli/shared-types/src/promoProduct";

type _Doc = IPromoProductProgress<Types.ObjectId>;

const PromoProductProgressSchema = new Schema<_Doc>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    promoProductId: { type: Schema.Types.ObjectId, ref: "PromoProduct", required: true, index: true },
    conditionIndex: { type: Number, required: true },
    window: { type: String, required: true },
    windowKey: { type: String, required: true }, // e.g. "2026-06-15" or "lifetime"
    progressValue: { type: Number, default: 0 },
    progressTarget: { type: Number, default: 0 },
    progressPercent: { type: Number, default: 0 },
    status: { type: String, enum: ["not_started", "in_progress", "completed"], default: "not_started" },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

PromoProductProgressSchema.index(
  { userId: 1, promoProductId: 1, conditionIndex: 1, windowKey: 1 },
  { unique: true }
);

export const promoProductProgress = (connection: Connection): Model<_Doc> =>
  connection.model<_Doc>("PromoProductProgress", PromoProductProgressSchema);
```

### 1.5 New `PromoProductClaim` collection (per-user ledger for current claim)

**File:** `apps/service-backend/src/models/src/promoProductClaim.ts`

One document per (user, promo). Holds the running tally toward the **next** claim.

```ts
import { Connection, Model, Schema, Types } from "mongoose";
import { IPromoProductClaim } from "@adipeli/shared-types/src/promoProduct";

type _Doc = IPromoProductClaim<Types.ObjectId>;

const PromoProductClaimSchema = new Schema<_Doc>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    promoProductId: { type: Schema.Types.ObjectId, ref: "PromoProduct", required: true, index: true },
    claimsUsed: { type: Number, default: 0 },
    currentSpend: { type: Number, default: 0 },
    lastEarnedAt: { type: Date },
    lastClaimedAt: { type: Date },
    cooldownUnlocksAt: { type: Date },
    coinBalanceAfterLastClaim: { type: Number, default: 0 },
  },
  { timestamps: true }
);

PromoProductClaimSchema.index({ userId: 1, promoProductId: 1 }, { unique: true });

export const promoProductClaim = (connection: Connection): Model<_Doc> =>
  connection.model<_Doc>("PromoProductClaim", PromoProductClaimSchema);
```

### 1.6 `User` extension

Add `promoCoins` to `apps/service-backend/src/models/src/user.ts`:

```ts
promoCoins: { type: Number, default: 0, index: true },
```

This is the cumulative coin balance the user has earned from promo claims only. The existing `rewardsCashbackByTier` continues to be the source of truth for cashback earned via the rewards program — the Home coin badge adds `promoCoins` to that total (§6.3).

### 1.7 `Purchase` / `ReceiptScan` integration

We do **not** modify the persisted `Purchase` shape. The receipt-scan hook point is the controller function `fromReceiptRewards` in `apps/service-backend/src/controller/src/purchase.ts` (line 746). This is the customer-only path that creates `Purchase` rows with `notes: /^Rewards receipt scan/`. We will invoke the new `evaluateReceiptForPromos` service **after** the `Purchase` save succeeds (around line 1085) and wrap it in `try/catch` so a promo-engine failure never blocks the cashback flow.

A second hook, optional and idempotent, will be added on the `fromReceipt` (store-manager) path inside `apps/service-backend/src/controller/src/purchase.ts` (line 422) — store-side purchases are eligible for promo evaluation too, but only when the scanned receipt is also tied to a customer (`customerId` is set on the resulting `Purchase`). The hook is fire-and-forget; see §4.3.

---

## 2. Shared types (`packages/shared-types`)

### 2.1 New file `src/promoProduct.ts`

Top-level exports:

```ts
// packages/shared-types/src/promoProduct.ts
import type { ObjectId } from "mongoose";

export const PROMO_STATUSES = ["draft", "active", "paused", "ended"] as const;
export type PromoStatus = typeof PROMO_STATUSES[number];

export const PROMO_COOLDOWNS = [
  "none",
  "daily_utc",
  "weekly_utc",
  "monthly_utc",
  "lifetime",
] as const;
export type PromoCooldown = typeof PROMO_COOLDOWNS[number];

export const PROMO_CONDITION_KINDS = [
  "spend_amount_total",
  "spend_amount_at_store",
  "receipt_count_total",
  "receipt_count_at_store",
  "buy_specific_product",
  "buy_from_category",
  "make_visits",
  "streak_days",
] as const;
export type PromoConditionKind = typeof PROMO_CONDITION_KINDS[number];

export const PROMO_PROGRESS_STATUSES = ["not_started", "in_progress", "completed"] as const;
export type PromoProgressStatus = typeof PROMO_PROGRESS_STATUSES[number];

export type IPromoCondition = {
  _id?: string;
  kind: PromoConditionKind;
  target: number;
  window: Exclude<PromoCooldown, "none">;
  storeId?: string;
  categoryName?: string;
  productId?: string;
  description: string;
};

export type IPromoProduct<TId = string> = {
  _id: TId;
  productId: TId;
  title: string;
  description?: string;
  heroImage?: string;
  images: string[];
  coinReward: number;
  maxClaims: number;
  spendThreshold: number;
  currency: string;
  cooldownWindow: PromoCooldown;
  conditions: IPromoCondition[];
  includes: string[];
  excludes: string[];
  aliasMap: string[];
  status: PromoStatus;
  startsAt?: Date | string;
  endsAt?: Date | string;
  createdBy: TId;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export type IPromoProductProgress<TId = string> = {
  _id: TId;
  userId: TId;
  promoProductId: TId;
  conditionIndex: number;
  window: Exclude<PromoCooldown, "none">;
  windowKey: string;
  progressValue: number;
  progressTarget: number;
  progressPercent: number;
  status: PromoProgressStatus;
  completedAt?: Date | string;
};

export type IPromoProductClaim<TId = string> = {
  _id: TId;
  userId: TId;
  promoProductId: TId;
  claimsUsed: number;
  currentSpend: number;
  lastEarnedAt?: Date | string;
  lastClaimedAt?: Date | string;
  cooldownUnlocksAt?: Date | string;
  coinBalanceAfterLastClaim: number;
};

// Used by Finder and admin progress views.
export type IPromoDealCard = IDealCard & {
  kind: "promo";
  isPromo: true;
  promoProductId: string;
  coinReward: number;
  maxClaims: number;
  spendThreshold: number;
  remainingClaims: number;
  userClaimsUsed: number;
  userSpendCurrentClaim: number;
  totalProgressPercent: number; // 0..100 toward the next claim
  conditions: IPromoCondition[];
  endsAt?: string;
  aliasMap: string[];
};
```

The `IPromoDealCard` extends `IDealCard` (defined in `packages/shared-types/src/dealsHub.ts`) so that the existing `ProductCard` / carousel code can keep consuming a deal-shaped object.

Add to `packages/shared-types/src/index.ts` and the `exports` map in `packages/shared-types/package.json`:

```json
"./src/promoProduct": "./src/promoProduct.ts"
```

### 2.2 Extend `IDealCard`

In `packages/shared-types/src/dealsHub.ts`, add three optional fields to `IDealCard`:

```ts
kind?: "deal" | "coupon" | "streak" | "campaign" | "promo";
isPromo?: boolean;
promoProductId?: string;
```

`resolveNearbyDeals` (and all other callers) defaults `kind: "deal"`. This is backward compatible — the Deals tab will keep emitting `IDealCard` without `kind` and continue to render the same as today.

### 2.3 Extend `IProduct`

In `packages/shared-types/src/product.ts`, add one field:

```ts
isPromotional?: boolean;
```

### 2.4 Extend `IUser`

In `packages/shared-types/src/user.ts`, add one field:

```ts
promoCoins?: number;
```

Also extend the `IRewardsSummary` shape used by `IHomeFeedResponse` (in `packages/shared-types/src/home.ts`):

```ts
export type IRewardsSummary = {
  points: number;
  coins: number;
  tier: TaskLevel;
  totalCashback: number;
  unreadNotifications: number;
  promoCoins?: number; // NEW — added by home.ts
};
```

---

## 3. Backend API (new routes)

All new routes mount at `/api/v1/promo-products` in `apps/service-backend/src/controller/src/index.ts`. Admin-only routes use `RoleBasedAuthorizer(['admin'])` — read `apps/service-backend/src/middleware/src/roleAuthorizer.ts` for the existing pattern.

```ts
// apps/service-backend/src/controller/src/index.ts  (add near line 138, after homeRouter.use)
import { router as promoProductRouter } from "./promoProduct";
router.use("/promo-products", promoProductRouter);
```

### 3.1 Public (auth required, any role)

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/promo-products/top-deals?lat&lng&radius&limit` | Returns `IPromoDealCard[]` ordered by `remainingClaims DESC, totalProgressPercent DESC`. |
| `GET` | `/api/v1/promo-products/:id` | Full promo + linked product + current user's progress. |
| `GET` | `/api/v1/promo-products/by-product/:productId` | Returns the active promo for a product, or 404. Used by the Finder product detail gate. |
| `GET` | `/api/v1/promo-products/:id/progress/me` | Current user's per-condition progress for the promo. |
| `POST` | `/api/v1/promo-products/evaluate-receipt` | **Internal hook only.** Called by the receipt-scan worker with the parsed items. Not exposed in OpenAPI to clients. Idempotent on `purchaseId` (we dedupe on `PromoProductProgress` windowKey). |

The top-deals endpoint joins: `PromoProduct` × nearest `Store × Inventory × StoreProductConfig` (to compute `originalPrice`/`dealPrice` and a `distanceMiles` badge) and aggregates the current user's `PromoProductClaim` (to compute `userClaimsUsed`, `currentSpend`, `remainingClaims`, `totalProgressPercent`).

### 3.2 Admin only

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/promo-products` | Paginated list (active + paused + ended). Filters: `status`, `q`, `productId`, `createdBy`, `startsAt..endsAt`. |
| `POST` | `/api/v1/promo-products` | Create. Validates: `productId` exists, not already linked to an active promo. Defaults `status: "active"`, flips `Product.isPromotional: true`. |
| `PUT` | `/api/v1/promo-products/:id` | Update any field. Bumps `updatedAt`. If `status` flips to `active`, ensure `Product.isPromotional = true`. |
| `DELETE` | `/api/v1/promo-products/:id` | Soft delete (`status: "ended"`). If no other active promo references the product, flips `Product.isPromotional: false`. |
| `GET` | `/api/v1/promo-products/:id/admin-progress` | Aggregated: total users with `claimsUsed > 0`, total coins distributed, avg claims/user, last-30-days line series, top-claimers. |
| `GET` | `/api/v1/promo-products/:id/admin-progress/users` | Paginated per-user drilldown. |

---

## 4. Backend service layer

### 4.1 New file `services/src/promoProductService.ts`

Public exports:

| Function | Description |
| --- | --- |
| `listTopDeals(req, { lat, lng, radius, limit })` | Geofilter active promos by nearest store, sort, enrich with user progress. |
| `getPromoById(req, id)` | Returns promo + product + per-condition progress for `req.user`. Throws 404 if not found. |
| `getPromoByProductId(req, productId)` | Returns the active promo for the product, or 404. |
| `getMyProgress(req, id)` | Returns per-condition progress for the requesting user. |
| `createPromo(req, payload)` | Validates uniqueness on `productId` against any *active* promo; flips `Product.isPromotional`. |
| `updatePromo(req, id, patch)` | Updates the promo and re-applies `Product.isPromotional` if `status` changes. |
| `endPromo(req, id)` | Soft delete + `Product.isPromotional` re-evaluation. |
| `getAdminProgress(req, id)` | Aggregations over `PromoProductClaim` joined with `User`. |
| `getAdminUserProgress(req, id, page)` | Paginated per-user rows. |
| `evaluateUserForPromo(userId, promoProductId)` | Recompute a single user's progress for a single promo. Used by the receipt hook and by the safety-net cron. |
| `evaluateReceiptForPromos(userId, items, ctx)` | Public hook. Iterates active promos, matches items (§4.2), accumulates spend into `PromoProductClaim.currentSpend`, and calls `claimNextCoin` whenever the threshold is crossed. |
| `claimNextCoin(userId, promoProductId)` | Internal: bumps `claimsUsed`, increments `User.promoCoins`, writes a `Notification` row (`channel: "inapp"`, `kind: "promo_earned"`), emits a Socket.IO `promo:earned` event to the user's room, updates `cooldownUnlocksAt` if `cooldownWindow !== "lifetime"`. |

Pseudo-code for `claimNextCoin`:

```ts
async function claimNextCoin(userId, promoProductId) {
  const [promo, claim] = await Promise.all([
    models.promoProduct.findById(promoProductId),
    models.promoProductClaim.findOneAndUpdate(
      { userId, promoProductId },
      { $setOnInsert: { userId, promoProductId, claimsUsed: 0, currentSpend: 0 } },
      { upsert: true, new: true }
    ),
  ]);
  if (!promo) return;

  // Enforce maxClaims
  if (claim.claimsUsed >= promo.maxClaims) {
    claim.claimsUsed = promo.maxClaims; // clamp
    await claim.save();
    return;
  }

  // Cooldown guard
  if (promo.cooldownWindow !== "lifetime" && claim.lastClaimedAt) {
    const now = new Date();
    if (claim.cooldownUnlocksAt && now < claim.cooldownUnlocksAt) return; // still cooling
  }

  // Increment user coins
  const user = await models.user.findByIdAndUpdate(
    userId,
    { $inc: { promoCoins: promo.coinReward } },
    { new: true }
  );

  // Advance ledger
  claim.claimsUsed += 1;
  claim.lastEarnedAt = new Date();
  claim.lastClaimedAt = new Date();
  claim.coinBalanceAfterLastClaim = user.promoCoins;

  // Compute next cooldown unlock if applicable
  if (promo.cooldownWindow !== "lifetime") {
    const now = new Date();
    const next = new Date(now);
    if (promo.cooldownWindow === "daily_utc") next.setUTCDate(next.getUTCDate() + 1);
    if (promo.cooldownWindow === "weekly_utc") next.setUTCDate(next.getUTCDate() + 7);
    if (promo.cooldownWindow === "monthly_utc") next.setUTCMonth(next.getUTCMonth() + 1);
    next.setUTCHours(0, 0, 0, 0);
    claim.cooldownUnlocksAt = next;
  }
  await claim.save();

  // Write in-app notification (mirrors existing notificationService.create)
  await models.notification.create({
    userId,
    channel: "inapp",
    kind: "promo_earned",
    title: `You earned ${promo.coinReward} coins!`,
    body: `For your purchase of ${promo.title}.`,
    payload: { promoProductId: String(promo._id), coinReward: promo.coinReward },
  });

  // Push realtime event (Socket.IO is already set up for the user room)
  emitToUser(String(userId), "promo:earned", {
    promoProductId: String(promo._id),
    coinReward: promo.coinReward,
    claimsUsed: claim.claimsUsed,
    maxClaims: promo.maxClaims,
    productName: promo.title,
  });
}
```

### 4.2 New file `services/src/promoMatchService.ts`

In-memory cache of `Map<upc, PromoProduct[]>` and `Map<normalizedName, PromoProduct[]>`.

```ts
// services/src/promoMatchService.ts (sketch)
const cache = { byUpc: new Map<string, PromoProduct[]>(), byName: new Map<string, PromoProduct[]>() };
let primed = false;

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "").trim();
}

export async function primeCache(models: Models) {
  const promos = await models.promoProduct.find({ status: "active" }).lean();
  cache.byUpc.clear();
  cache.byName.clear();
  for (const p of promos) {
    const product = await models.product.findById(p.productId).select("upc name").lean();
    if (product?.upc) {
      const k = String(product.upc).trim();
      const list = cache.byUpc.get(k) ?? [];
      list.push(p);
      cache.byUpc.set(k, list);
    }
    const nameKey = normalizeName(product?.name ?? p.title);
    if (nameKey) {
      const list = cache.byName.get(nameKey) ?? [];
      list.push(p);
      cache.byName.set(nameKey, list);
    }
    // Synonyms
    for (const alias of p.aliasMap || []) {
      const k = normalizeName(alias);
      if (!k) continue;
      const list = cache.byName.get(k) ?? [];
      list.push(p);
      cache.byName.set(k, list);
    }
  }
  primed = true;
}

export function invalidateCache() { primed = false; }

export function matchItemToPromo(item: { upc?: string; name: string }) {
  if (!primed) return null;
  if (item.upc) {
    const list = cache.byUpc.get(String(item.upc).trim());
    if (list?.length) return list[0];
  }
  const k = normalizeName(item.name);
  if (!k) return null;
  const list = cache.byName.get(k);
  return list?.[0] ?? null;
}
```

Cache invalidation is called from `createPromo` / `updatePromo` / `endPromo` (service-level) and from a startup hook in `scheduler.ts` (`primeCache`).

### 4.3 Hook into the receipt scan flow

**Hook point:** `apps/service-backend/src/controller/src/purchase.ts`, function `fromReceiptRewards`, after the `Purchase.save()` call (currently around line 1084, just before `evaluateCustomerTasks`).

```ts
// Right after the await purchaseInstance.save() inside fromReceiptRewards.
try {
  const items = processedItems.map((it) => ({
    name: it.snapshot?.name ?? "",
    price: Number(it.totalPrice) || 0,
    productId: it.productId ? String(it.productId) : undefined,
    upc: it.snapshot?.upc,
    qty: Number(it.qty) || 1,
    storeId: String(req.body?.storeId ?? ""),
    purchaseId: ... // available as savedPurchase._id
  }));
  await promoProductService.evaluateReceiptForPromos(String(user._id), items, {
    purchaseId,
    purchasedAt: new Date(),
  });
} catch (e) {
  // never break the cashback flow
  console.error("[promo] evaluateReceiptForPromos failed", e);
}
```

The same fire-and-forget call will be added in `fromReceipt` (the store-manager path) **only if** the resulting purchase sets `customerId` (line 487 in the same file). Both hooks are wrapped in `try/catch` so the rest of the controller is unaffected.

**Sequence diagram (receipt scan → claim):**

```mermaid
sequenceDiagram
  autonumber
  participant Client as Finder
  participant RS as receipts /purchase
  participant PSave as Purchase.save()
  participant Eval as evaluateReceiptForPromos
  participant Match as promoMatchService
  participant Claim as PromoProductClaim
  participant User as User
  participant Notif as Notification
  participant Sock as Socket.IO

  Client->>RS: POST /purchases/from-receipt-rewards (imageBase64)
  RS->>RS: OCR + dedupe + persist Purchase
  RS-->>PSave: Purchase saved
  PSave-->>RS: ok
  RS->>Eval: try { evaluateReceiptForPromos(userId, items) } catch {}
  Eval->>Match: matchItemToPromo({upc, name}) per item
  Match-->>Eval: matched promo | null
  Eval->>Claim: $inc currentSpend (per matched item price)
  alt currentSpend >= spendThreshold
    Eval->>Eval: claimNextCoin(userId, promoProductId)
    Eval->>User: $inc promoCoins by coinReward
    Eval->>Claim: $inc claimsUsed, $set cooldownUnlocksAt
    Eval->>Notif: insert inapp notification
    Eval->>Sock: emit "promo:earned" to user room
  end
  RS-->>Client: { summary, cashbackCredited, ... }
  Sock-->>Client: realtime toast (non-blocking)
```

### 4.4 `Product` flag maintenance

In `apps/service-backend/src/models/src/promoProduct.ts` add a `post-save` and `post-delete` hook:

```ts
async function recomputeProductFlag(promo: any) {
  if (!promo?.productId) return;
  const active = await models.promoProduct.countDocuments({
    productId: promo.productId,
    status: "active",
  });
  await models.product.updateOne(
    { _id: promo.productId },
    { $set: { isPromotional: active > 0 } }
  );
}

PromoProductSchema.post("save", function () { recomputeProductFlag(this); });
// post("findOneAndUpdate", ...) covered by pre-existing flow when service layer calls recomputeProductFlag directly.
```

The service layer (`createPromo`, `updatePromo`, `endPromo`) also calls `recomputeProductFlag(productId)` explicitly to avoid race conditions between the hook and the response. The hook is the safety net.

---

## 5. Backend: `home.ts` and `dealsHub.ts` changes

### 5.1 `home.ts`

Two changes:

1. In `getHomeFeed` (line 240), after computing `enrichedDeals` from `resolveNearbyDeals`, fetch the user's promo top-deals and **replace** the array if any promos exist:

   ```ts
   // Compute promos first so we can short-circuit.
   const promoTopDeals = await promoProductService.listTopDeals(req, {
     lat, lng, radius: Number(radius) || 100000, limit: dealCap,
   });
   const finalTopDeals = promoTopDeals.length > 0
     ? promoTopDeals.map((p) => enrichDealCardForHome(p, favoriteProductIds))
     : enrichedDeals.filter(dealHasOfferBadge).slice(0, dealCap);
   topDeals = finalTopDeals;
   ```

2. In `loadRewardsSummary` (line 54), add `promoCoins` to the returned object:

   ```ts
   const u = await User.findById(user._id).select("rewardsCashbackByTier promoCoins").lean();
   const promoCoins = Number((u as any)?.promoCoins) || 0;
   return {
     points: points + promoCoins, // additive on the wire
     coins: points + promoCoins,  // keep both fields consistent
     tier,
     totalCashback,
     unreadNotifications,
     promoCoins,
     monthKey: utcMonthKey(new Date()),
     monthSpend: await sumCustomerRewardsMonthSpend(Purchase, String(user._id), utcMonthKey(new Date())),
   };
   ```

The wire shape stays compatible (existing fields are unchanged; new `promoCoins` is additive). The home coin badge on Finder will see the additive value and display it.

### 5.2 `dealsHub.ts`

**No code changes.** Add a single comment block at the top of `resolveNearbyDeals` (line ~392) noting that this function intentionally does not surface promos:

```ts
// NOTE: Promotional Products (Top Deals v2) intentionally do NOT flow
// through resolveNearbyDeals. The Home feed (controller/src/home.ts) is
// the only consumer of the promo top-deals path. The Deals tab (Store
// Deals / For You) is unaffected by this change.
```

---

## 6. Frontend (Finder app)

### 6.1 New service: `apps/find/services/promoProduct.ts`

Mirrors `apps/find/services/home.ts`. Class `PromoProductService` mounted at `/promo-products`. Methods: `getTopDeals(params)`, `getById(id)`, `getByProductId(productId)`, `getMyProgress(id)`.

### 6.2 Query keys

Add to `apps/find/hooks/query/queryKeys.ts`:

```ts
promoTopDeals: (params: { lat: number; lng: number; radius?: number; limit?: number }) =>
  ["promo-products", "top-deals", params] as const,
promoProduct: (id: string) => ["promo-products", id] as const,
promoProductByProductId: (productId: string) =>
  ["promo-products", "by-product", productId] as const,
promoProgress: (promoId: string) => ["promo-products", promoId, "progress", "me"] as const,
```

### 6.3 Home (`apps/find/screens/Dashboard/`)

`useDashboardData.loadHomeFeed`:
- After fetching the feed, look at `feed.promoTopDeals`. If non-empty, set the local `topDeals` to the promo cards (mapped via `mapPromoDealToProductCard`). Else fall back to the existing `feed.topDeals`.
- Re-export a hook `usePromoTopDeals` that reads via `PromoProductService.getTopDeals` for callers that want direct promo data.

`homeDataMappers.ts`:
- Add `mapPromoDealToProductCard(promo: IPromoDealCard): ProductCardData`:
  - `points: String(promo.coinReward * Math.max(0, promo.maxClaims - (promo.userClaimsUsed ?? 0)))`
  - `isPromo: true`
  - `promoProductId: String(promo.promoProductId)`
  - `image: resolveProductImageUri({ productImage: promo.heroImage ?? promo.productImage, images: promo.images })`
  - `badge: "PROMO"` (small promo pill — only when `isPromo`)
  - Other fields mirror `mapDealToProductCard`.
- Update `mapDealToProductCard` to keep current behavior but set `isPromo: false` on the returned object (type extension in `ProductCardData`).

`ProductCard.tsx` line 173:
- Replace the hard-coded `0` with `{productCardData.points ?? 0}` (or `points` is already the formatted string).
- When `productCardData.isPromo` is true, render a `PROMO` pill next to the discount badge.

`ProductCardData` extension (in `apps/find/components/product/productCardAssets.ts`):

```ts
export type ProductCardData = {
  ...existing...
  isPromo?: boolean;
  promoProductId?: string;
  points: string;
};
```

### 6.4 TopDealsList (`apps/find/screens/TopDealsList/`)

- `useTopDealsListData.loadDeals`: switch primary source to `promoProductService.getTopDeals({ ...coords, limit: 24 })`. Fall back to `homeService.getFeed(...)` (and then map `feed.topDeals` via `mapDealToProductCard`) only if the promo call returns an empty array.
- The 2-col grid renderer is unchanged.

### 6.5 Product Detail (`apps/find/screens/TopDealsDetail/`)

- Gate: on mount, call `PromoProductService.getByProductId(params.productId)`. On 404, render a `FyngoEmptyState` ("This product is not available") with a "Back" CTA. **Do not** render the product detail UI for non-promo products.
- Replace the hard-coded `mapDealRouteToProductDetail` flow with `mapPromoToProductDetail(promo: IPromoDealCard, product: IProduct)`:
  - `points`: `String(promo.coinReward * Math.max(0, promo.maxClaims - promo.userClaimsUsed))`
  - `progressCurrent`: `promo.userSpendCurrentClaim`
  - `progressTarget`: `promo.spendThreshold`
  - `conditions`: `promo.conditions.map(c => c.description)`
  - `includes`: `promo.includes` (fallback to product brand/size/ingredients as today)
  - `excludes`: `promo.excludes`
  - `challengeRedemptions`: `promo.maxClaims`
  - `challengeCompleted`: `promo.userClaimsUsed`
  - `validUntil`: `promo.endsAt ? format(promo.endsAt) : "While supplies last"`
- Add live progress updates by subscribing to Socket.IO `promo:earned` in the screen's effect; on receipt, update local state and trigger a re-render of the progress bar.

### 6.6 Cross-cutting: every place a `ProductCard` is rendered

`ProductCard` consumes `ProductCardData`. The mapper changes in §6.3 mean any screen that previously returned a `ProductCardData` will now set `isPromo: false` and continue to render the same way, so no change is strictly required at the call sites. The places to verify:

| Surface | File | Mapper to verify |
| --- | --- | --- |
| Search results | `apps/find/screens/SearchScreen/*` | `mapSearchResultToProductCard` (or equivalent) — add `isPromo: false` if not already set. |
| Store detail | `apps/find/screens/StoreDetail/*` | same — just propagate `points`. |
| Favorites | `apps/find/screens/Favorites/*` | same. |
| Deals hub | `apps/find/screens/DealsHub/ForYouTab.tsx`, `StoreDealsTab.tsx` | **do not touch** — these flow through `IDealCard` and the existing mapper; `mapDealToProductCard` continues to return `isPromo: false`. No code change required. |

### 6.7 New components

`apps/find/components/promo/PromoCoinToast.tsx`:
- Listens to a `promo:earned` socket event from the global `App.tsx` socket instance (or a `useSocket` hook in the repo, if present — read `App.tsx` to confirm).
- Renders a small banner at the top: "🎉 You earned N coins for {productName}".
- Auto-dismisses after 3.5 seconds. Non-blocking; renders above the bottom tab bar but does not interrupt input or navigation.

Mount the listener at the app root in `apps/find/App.tsx` (single effect, guarded by auth).

---

## 7. Admin web (`apps/web-admin`)

### 7.1 Sidebar

Append to `apps/web-admin/sidebarConfig.ts`:

```ts
{ title: 'PROMOTION MANAGEMENT', isHeader: true },
{ title: 'Promo Products', to: '/promo-product/list', icon: Box },
{ title: 'Create Promo', to: '/promo-product/create', icon: PlusCircle },
```

(Use the same icon component imports already present in the file — `Box`, `PlusCircle` are common in this file; confirm by reading it once before editing.)

### 7.2 Routes

Add to `apps/web-admin/routes/allRoutes.tsx`:

```ts
{ path: 'promo-product/list', element: <PromoProductList /> },
{ path: 'promo-product/create', element: <CreatePromoProduct /> },
{ path: 'promo-product/edit/:id', element: <EditPromoProduct /> },
{ path: 'promo-product/:id/progress', element: <PromoProductProgress /> },
```

### 7.3 New service `services/promoProduct.ts`

Mirrors `services/campaign.ts` (POST/PUT/DELETE/GET against `/promo-products` and `/promo-products/:id/admin-progress`). Wire into `services/index.ts`:

```ts
export { promoProductService } from "./promoProduct";
```

### 7.4 New screens

- `apps/web-admin/screens/promoProduct/PromoProductList.tsx` — table of promos with columns: Title, Product, Status, Coin Reward, Max Claims, Spend Threshold, Active Period, Actions (Edit / End / Progress). Filters: `status`, `q`, `dateRange`. Pagination. Reuse the table styling from `screens/campaign/CampaignList.tsx`.
- `apps/web-admin/screens/promoProduct/CreatePromoProduct.tsx` + `EditPromoProduct.tsx` — single-page form (no multi-step wizard — the data shape is small enough). Sections:
  1. **Product selector** — `SearchableSelect` over `GET /products` filtered by `isPromotional=false` on create, or by `isPromotional=true` plus the current product on edit. On create, sets `isPromotional=true` server-side after creation.
  2. **Promo basics** — title, description, hero image (`ImageUpload`), additional images.
  3. **Rewards** — `coinReward` (number ≥ 1), `maxClaims` (number ≥ 1, default 5), `spendThreshold` (number ≥ 0), `currency` (`SearchableSelect` with USD, INR, EUR for v1).
  4. **Cooldown** — radio: None / Daily / Weekly / Monthly / Lifetime (default Lifetime).
  5. **Conditions** — `ConditionsBuilder` (§7.5).
  6. **Validity** — `startsAt` and `endsAt` (`date` inputs), `status` (Active / Paused).
  7. **Includes / Excludes** — two `tag` inputs (re-use the pattern from `CreateTask.tsx` if present, otherwise a simple `useState<string[]>` + add/remove buttons).
- `apps/web-admin/screens/promoProduct/PromoProductProgress.tsx` — admin analytics tab:
  - KPI cards: Users with at least 1 claim, Total coins distributed, Avg claims/user, Total spend recorded.
  - 30-day line chart (claims per day) — re-use the chart pattern in `screens/dashboard` or add `recharts` if not already present.
  - Paginated per-user table: `userId`, `name`, `claimsUsed`, `totalSpent`, `lastEarnedAt`, `status`.

### 7.5 New component `components/promo/ConditionsBuilder.tsx`

Add-row UI with these column groups:

- Kind (Select: 8 options per §1.3).
- Target (Number input).
- Window (Select: Daily / Weekly / Monthly / Lifetime).
- Scope: Store picker (visible for `spend_amount_at_store`, `receipt_count_at_store`, `make_visits`), Category picker (visible for `buy_from_category`), Product picker (visible for `buy_specific_product`). Conditional render on `kind`.
- Description (Text input — auto-filled from template; admin can override).
- Remove row button.

A "Templates" dropdown at the top offers pre-built rows (examples):

| Name | Kind | Target | Window | Description |
| --- | --- | --- | --- | --- |
| Spend $50 in 30 days | `spend_amount_total` | 50 | `monthly_utc` | "Spend $50 total within 30 days." |
| Buy 3 in 7 days | `receipt_count_total` | 3 | `weekly_utc` | "Buy this product 3 times within 7 days." |
| Visit 5 times | `make_visits` | 5 | `lifetime` | "Make 5 in-store visits." |
| Receipt from store X | `spend_amount_at_store` | 0 | `lifetime` | "Make a purchase at the selected store." |
| Coffee streak 7 days | `streak_days` | 7 | `lifetime` | "Visit 7 days in a row." |
| Buy 2 from category | `buy_from_category` | 2 | `lifetime` | "Buy 2 items from the selected category." |
| Buy product X 3x | `buy_specific_product` | 3 | `lifetime` | "Buy the selected product 3 times." |
| Spend $10 in 7 days | `spend_amount_total` | 10 | `weekly_utc` | "Spend $10 total within 7 days." |

### 7.6 Form pattern

Reuse `Card`, `Input`, `Select`, `SearchableSelect`, `Modal`, `Button`, `Toggle`, `ImageUpload` from `apps/web-admin/components/common/*`. Use plain `useState` + `axios` like `CreateTask.tsx` — no new form library.

---

## 8. Migrations / backfill

- `Product.isPromotional` defaults to `false` — no backfill needed (no existing promos).
- `User.promoCoins` defaults to `0` — no backfill.
- New collections (`promoproducts`, `promoproductprogresses`, `promoproductclaims`) are created on first write. No migration script required.
- Add a Mongoose pre-save hook on `PromoProduct` to recompute `Product.isPromotional` whenever `status` changes (§4.4).
- Optional: a one-time `scripts/seedPromo.ts` (see §10) that creates 5 demo promos against 5 products for QA.

---

## 9. Phased implementation order

Each phase is a self-contained PR with its own tests and a manual QA checklist. Estimates are in person-days.

| Phase | Days | Scope | Tests / QA checklist |
| --- | --- | --- | --- |
| 0 | 0.5 | Type definitions + model skeletons + register in `Models` class. No controllers, no UI. | Models compile, no schema drift in unit tests. |
| 1 | 2 | Backend admin CRUD + admin list/create/edit screens. End-to-end admin can create a promo. | Admin creates a promo → `Product.isPromotional` flips to true → Mongo `promoproducts` row visible. |
| 2 | 2 | Backend public list + by-id endpoints. `home.ts` change (replace with fallback). | `GET /promo-products/top-deals?lat&lng` returns active promos. When zero active promos exist, `home.feed.topDeals` matches the previous behavior. |
| 3 | 1 | Finder Home + TopDealsList use promos. `ProductCard` coin display wired. | Top Deals carousel shows promos. Coin badge shows `coinReward × (maxClaims - claimsUsed)`. |
| 4 | 1.5 | Finder Product Detail uses real promo data + gate non-promo products. | Open a promo product → full detail. Open a non-promo product → empty state. |
| 5 | 2 | Receipt-scan → promo evaluator hook + `PromoMatchService` + per-claim accounting. | Simulate a scan with a UPC match → claim credit. Simulate a name match (UPC missing) → claim credit. Overspend test → multiple claims. |
| 6 | 1 | `User.promoCoins` credit, Socket.IO `promo:earned` event, Finder toast + notification. | Manual scan → toast appears → notification row exists → `User.promoCoins` incremented. |
| 7 | 1 | Admin "Progress" tab + endpoints. | Admin can view KPIs, line chart, per-user table. |
| 8 | 0.5 | `ConditionsBuilder` templates + admin UX polish. | Each template pre-fills a row correctly. |
| 9 | 1 | E2E tests, error states, edge cases. | Cooldown enforced; `maxClaims` enforced; non-promo product 404; receipt hook failure does not break the cashback flow. |
| 10 | 0.5 | Documentation update to `docs/` and a brief `CHANGELOG.md` entry. | n/a |

**Total: ~13 person-days.**

---

## 10. Risks & open issues

- **Matching reliability.** Fuzzy name match from receipt OCR is fragile. Mitigation: prefer UPC; provide an admin `aliasMap` per promo (already added to the schema) and consider a "test match" preview in the admin form.
- **Receipt timing.** The receipt worker is async. If the user opens the product detail before the scan is processed, they see stale progress. Mitigation: Socket.IO `promo:earned` event updates the detail screen in real time; manual "Refresh" button as fallback.
- **Product deletion cascade.** If admin deletes a product that has an active promo, the product detail route would 404 but the promo card would still appear. Mitigation: on `DELETE /products/:id`, end all linked promos (we'll add a small hook in the product delete path; this is the only intentional touch on the product CRUD surface).
- **Currency mismatch.** `Purchase` rows do not currently store a currency — receipts are assumed USD-relative. `PromoProduct.currency` will be set to "USD" for v1, and a `scripts/fxRates.ts` may be added later for FX conversion. Until then, the evaluator converts at parity.
- **Performance.** `promoMatchService` cache must be invalidated on writes. The existing `scheduler.ts` (cron-based) is the right place to wire a startup prime and a 15-minute safety net (see §4.2).
- **Cooldown edge case.** A user who hits `maxClaims` should still see the promo card (for awareness) but with `remainingClaims = 0` and the progress bar greyed out. Document the UX in the Finder component.
- **Test data.** Add a `scripts/seedPromo.ts` to create 5 demo promos against 5 products for QA. Wires up `Product.isPromotional` and a couple of `PromoProductClaim` rows.
- **`Purchase` currency.** Out of scope to add a currency field to `Purchase` for v1. We rely on the `PromoProduct.currency = "USD"` convention and treat all scan totals as USD. Add a `TODO` comment in `promoProductService.evaluateReceiptForPromos` to revisit.
- **Socket.IO room naming.** Confirm the existing room convention by reading the auth/middleware that attaches the user to a socket (likely in `apps/service-backend/src/index.ts` or a `socket` setup file). Use the same `user:<id>` room naming in the emit.
- **Auth role authorizer.** Confirm the signature of `RoleBasedAuthorizer` by reading `apps/service-backend/src/middleware/src/roleAuthorizer.ts` before wiring admin routes.

---

## 11. File index

### 11.1 New files

| Path | Purpose |
| --- | --- |
| `apps/service-backend/src/models/src/promoProduct.ts` | `PromoProduct` Mongoose model. |
| `apps/service-backend/src/models/src/promoProductProgress.ts` | `PromoProductProgress` Mongoose model. |
| `apps/service-backend/src/models/src/promoProductClaim.ts` | `PromoProductClaim` Mongoose model. |
| `apps/service-backend/src/services/src/promoProductService.ts` | Public service: listTopDeals, createPromo, etc. |
| `apps/service-backend/src/services/src/promoMatchService.ts` | In-memory UPC + name match cache. |
| `apps/service-backend/src/controller/src/promoProduct.ts` | Express router for `/promo-products`. |
| `apps/service-backend/scripts/seedPromo.ts` | Optional: seed 5 demo promos for QA. |
| `packages/shared-types/src/promoProduct.ts` | Shared TypeScript types and enums. |
| `apps/find/services/promoProduct.ts` | Finder HTTP client. |
| `apps/find/components/promo/PromoCoinToast.tsx` | Realtime toast component. |
| `apps/web-admin/services/promoProduct.ts` | Admin HTTP client. |
| `apps/web-admin/screens/promoProduct/PromoProductList.tsx` | Admin list screen. |
| `apps/web-admin/screens/promoProduct/CreatePromoProduct.tsx` | Admin create form. |
| `apps/web-admin/screens/promoProduct/EditPromoProduct.tsx` | Admin edit form. |
| `apps/web-admin/screens/promoProduct/PromoProductProgress.tsx` | Admin analytics tab. |
| `apps/web-admin/components/promo/ConditionsBuilder.tsx` | Admin condition-row builder. |
| `docs/PROMO_PRODUCTS_PLAN.md` | This document. |

### 11.2 Existing files to modify

| Path | Change (smallest description) |
| --- | --- |
| `apps/service-backend/src/models/src/index.ts` | Register `promoProduct`, `promoProductProgress`, `promoProductClaim` in the `Models` class. |
| `apps/service-backend/src/models/src/product.ts` | Add `isPromotional` field. |
| `apps/service-backend/src/models/src/user.ts` | Add `promoCoins` field. |
| `apps/service-backend/src/controller/src/index.ts` | Mount `promoProductRouter` at `/promo-products`. |
| `apps/service-backend/src/controller/src/purchase.ts` | Add `evaluateReceiptForPromos` hook in `fromReceiptRewards` and (conditionally) `fromReceipt`. |
| `apps/service-backend/src/controller/src/home.ts` | Replace/merge `topDeals` with `promoProductService.listTopDeals`; add `promoCoins` to `rewardsSummary`. |
| `apps/service-backend/src/controller/src/dealsHub.ts` | Add a one-line comment that this function is not used by the promos flow. **No code change.** |
| `apps/service-backend/src/services/src/scheduler.ts` | Add a startup hook to call `primePromoMatchCache` and a 15-minute safety-net cron. |
| `apps/service-backend/src/services/src/taskProgressService.ts` | Untouched (kept as a pattern reference). |
| `apps/service-backend/src/services/src/walletService.ts` | Untouched (the paypal/rewards wallet is out of scope). |
| `apps/service-backend/src/services/src/receiptAIService.ts` | Untouched (we hook after it, not inside it). |
| `packages/shared-types/src/dealsHub.ts` | Add `kind?`, `isPromo?`, `promoProductId?` to `IDealCard`. |
| `packages/shared-types/src/product.ts` | Add `isPromotional?: boolean` to `IProduct`. |
| `packages/shared-types/src/user.ts` | Add `promoCoins?: number` to `IUser`. |
| `packages/shared-types/src/home.ts` | Add `promoCoins?: number` to `IRewardsSummary`. |
| `packages/shared-types/src/index.ts` | Re-export `promoProduct` types. |
| `packages/shared-types/package.json` | Add `promoProduct` to the `exports` map. |
| `apps/find/components/product/ProductCard.tsx` | Replace hard-coded `0` at line 173 with `productCardData.points`; render `PROMO` pill when `isPromo`. |
| `apps/find/components/product/productCardAssets.ts` | Extend `ProductCardData` with `isPromo?`, `promoProductId?`. |
| `apps/find/screens/Dashboard/useDashboardData.ts` | Use `feed.promoTopDeals` if present, else fall back to `feed.topDeals`. |
| `apps/find/screens/Dashboard/homeDataMappers.ts` | Add `mapPromoDealToProductCard`; tag non-promo mappers with `isPromo: false`. |
| `apps/find/screens/TopDealsList/useTopDealsListData.ts` | Switch primary source to `PromoProductService.getTopDeals`. |
| `apps/find/screens/TopDealsList/index.tsx` | Untouched. |
| `apps/find/screens/TopDealsDetail/index.tsx` | Gate non-promo products; render empty state. |
| `apps/find/components/product-detail/productDetailUi.tsx` | Wire `points`, `progressCurrent`/`progressTarget`, `conditions`, `includes`, `excludes`, `challengeRedemptions`, `challengeCompleted`, `validUntil` from promo data. |
| `apps/find/components/product-detail/productDetailMappers.ts` | Replace `formatPoints` and `resolveRewardPoints` to return real values; `mapDealRouteToProductDetail` reads from promo data. |
| `apps/find/hooks/query/queryKeys.ts` | Add `promoTopDeals`, `promoProduct`, `promoProductByProductId`, `promoProgress`. |
| `apps/find/App.tsx` | Mount `PromoCoinToast` listener at the root. |
| `apps/web-admin/sidebarConfig.ts` | Add `PROMOTION MANAGEMENT` section. |
| `apps/web-admin/routes/allRoutes.tsx` | Add the four promo-product routes. |
| `apps/web-admin/services/index.ts` | Re-export `promoProductService`. |

---

## Appendix A — Quick reference: route map

| Surface | Method | Path | Mount |
| --- | --- | --- | --- |
| Finder Home | Reads | `GET /home/feed` | `apps/service-backend/src/controller/src/home.ts` |
| Finder Top Deals | Reads | `GET /promo-products/top-deals` | NEW |
| Finder Product Detail | Reads | `GET /promo-products/by-product/:productId` | NEW |
| Finder Receipt Scan | Triggers | `POST /purchases/from-receipt-rewards` | EXISTING (now with promo hook) |
| Admin Promo List | CRUD | `GET/POST/PUT/DELETE /promo-products[/:id]` | NEW |
| Admin Progress | Reads | `GET /promo-products/:id/admin-progress[ /users]` | NEW |

## Appendix B — Test seed (illustrative)

```ts
// apps/service-backend/scripts/seedPromo.ts
const products = await Product.find({}).limit(5);
for (const [i, p] of products.entries()) {
  const promo = await PromoProduct.create({
    productId: p._id,
    title: `${p.name} — Promotional`,
    description: `Earn ${10 + i * 5} coins on every $${5 + i} you spend.`,
    heroImage: p.images?.[0],
    images: p.images ?? [],
    coinReward: 10 + i * 5,
    maxClaims: 5,
    spendThreshold: 5 + i,
    currency: "USD",
    cooldownWindow: "lifetime",
    conditions: [
      {
        kind: "spend_amount_total",
        target: 5 + i,
        window: "lifetime",
        description: `Spend $${5 + i} on ${p.name}.`,
      },
    ],
    includes: [`Brand: ${p.brand ?? "n/a"}`],
    excludes: [],
    aliasMap: [],
    status: "active",
    startsAt: new Date(),
    endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60),
    createdBy: adminUserId,
  });
  // isPromotional is recomputed by the post-save hook.
  console.log(`Seeded promo ${promo._id} for product ${p._id}`);
}
```

