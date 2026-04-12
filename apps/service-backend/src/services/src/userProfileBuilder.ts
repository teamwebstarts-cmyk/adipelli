import { Types } from "mongoose";

const PROFILE_TTL_MS = 10 * 60 * 1000;
const PROFILE_LOOKBACK_MS = 90 * 24 * 60 * 60 * 1000;

type CountMap = Map<string, number>;

export type UserPurchaseProfile = {
  topProductNames: string[];
  topKeywords: string[];
  topCategories: string[];
  topBrands: string[];
  frequentStoreIds: string[];
  avgSpend: number;
  historyCount: number;
};

const profileCache = new Map<string, { expiresAt: number; value: UserPurchaseProfile }>();

function normalizeText(value: unknown): string {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function pushCount(map: CountMap, rawValue: unknown, amount = 1) {
  const value = normalizeText(rawValue);
  if (!value) return;
  map.set(value, (map.get(value) ?? 0) + amount);
}

function topKeys(map: CountMap, limit = 5): string[] {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key]) => key);
}

const STOPWORDS = new Set([
  "the",
  "and",
  "with",
  "for",
  "from",
  "your",
  "size",
  "pack",
  "item",
  "items",
  "each",
  "large",
  "small",
  "medium",
  "extra",
  "oz",
  "ml",
  "ltr",
  "ct",
]);

function pushKeywordCounts(map: CountMap, rawValue: unknown, amount = 1) {
  const normalized = normalizeText(rawValue);
  if (!normalized) return;

  for (const token of normalized.split(" ")) {
    if (token.length < 3 || STOPWORDS.has(token)) continue;
    map.set(token, (map.get(token) ?? 0) + amount);
  }
}

export async function buildUserPurchaseProfile(
  models: any,
  userId: string
): Promise<UserPurchaseProfile> {
  const cached = profileCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const ReceiptScan = models.receiptScan;
  const Purchase = models.purchase;
  const Product = models.product;

  if (!ReceiptScan || !Purchase || !Product || !Types.ObjectId.isValid(userId)) {
    return {
      topProductNames: [],
      topKeywords: [],
      topCategories: [],
      topBrands: [],
      frequentStoreIds: [],
      avgSpend: 0,
      historyCount: 0,
    };
  }

  const userObjectId = new Types.ObjectId(userId);
  const since = new Date(Date.now() - PROFILE_LOOKBACK_MS);

  const [receiptScans, purchases] = await Promise.all([
    ReceiptScan.find({
      userId: userObjectId,
      createdAt: { $gte: since },
      validationStatus: "valid",
    })
      .select("items merchantName totalAmount storeId")
      .lean(),
    Purchase.find({
      customerId: userObjectId,
      createdAt: { $gte: since },
    })
      .select("items storeId totals")
      .lean(),
  ]);

  const productIds = new Set<string>();
  for (const purchase of purchases) {
    for (const item of purchase.items || []) {
      const pid = item?.productId?.toString?.();
      if (pid && Types.ObjectId.isValid(pid)) {
        productIds.add(pid);
      }
    }
  }

  const productDocs = productIds.size
    ? await Product.find({ _id: { $in: [...productIds].map((id) => new Types.ObjectId(id)) } })
        .select("name category brand")
        .lean()
    : [];

  const productById = new Map<string, any>(
    productDocs.map((product: any) => [String(product._id), product])
  );

  const nameCounts: CountMap = new Map();
  const keywordCounts: CountMap = new Map();
  const categoryCounts: CountMap = new Map();
  const brandCounts: CountMap = new Map();
  const storeCounts: CountMap = new Map();
  const spendValues: number[] = [];

  for (const scan of receiptScans) {
    const storeId = scan?.storeId?.toString?.();
    if (storeId) {
      storeCounts.set(storeId, (storeCounts.get(storeId) ?? 0) + 1);
    }
    const totalAmount = Number(scan?.totalAmount);
    if (Number.isFinite(totalAmount) && totalAmount > 0) {
      spendValues.push(totalAmount);
    }
    for (const item of scan.items || []) {
      pushCount(nameCounts, item?.name);
      pushKeywordCounts(keywordCounts, item?.name);
    }
  }

  for (const purchase of purchases) {
    const storeId = purchase?.storeId?.toString?.();
    if (storeId) {
      storeCounts.set(storeId, (storeCounts.get(storeId) ?? 0) + 1);
    }
    const grandTotal = Number(purchase?.totals?.grandTotal);
    if (Number.isFinite(grandTotal) && grandTotal > 0) {
      spendValues.push(grandTotal);
    }
    for (const item of purchase.items || []) {
      const productId = item?.productId?.toString?.();
      const product = productId ? productById.get(productId) : null;
      const productName = product?.name || item?.snapshot?.name;
      pushCount(nameCounts, productName);
      pushKeywordCounts(keywordCounts, productName);
      pushCount(categoryCounts, product?.category);
      pushCount(brandCounts, product?.brand);
    }
  }

  const avgSpend =
    spendValues.length > 0
      ? Math.round(
          (spendValues.reduce((sum, value) => sum + value, 0) / spendValues.length) * 100
        ) / 100
      : 0;

  const profile: UserPurchaseProfile = {
    topProductNames: topKeys(nameCounts, 8),
    topKeywords: topKeys(keywordCounts, 12),
    topCategories: topKeys(categoryCounts, 5),
    topBrands: topKeys(brandCounts, 5),
    frequentStoreIds: topKeys(storeCounts, 5),
    avgSpend,
    historyCount: receiptScans.length + purchases.length,
  };

  profileCache.set(userId, { expiresAt: Date.now() + PROFILE_TTL_MS, value: profile });

  return profile;
}

export function clearUserPurchaseProfile(userId?: string) {
  if (userId) {
    profileCache.delete(userId);
    return;
  }
  profileCache.clear();
}
