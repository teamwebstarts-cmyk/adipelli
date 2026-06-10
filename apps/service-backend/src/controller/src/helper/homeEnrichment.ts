import type { CategoryIllustrationKey, ICategory } from "@adipeli/shared-types/src/category";
import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";
import type { IHomeStoreFilter } from "@adipeli/shared-types/src/home";
import type { StoreType } from "@adipeli/shared-types/src/store";
import type { TaskLevel } from "@adipeli/shared-types/src/task";

const ILLUSTRATION_BY_NAME: ReadonlyArray<{ match: RegExp; key: CategoryIllustrationKey }> = [
  { match: /convenience/i, key: "grocery" },
  { match: /dispenser/i, key: "drinks" },
  { match: /gas station|gas_station|fuel|petrol/i, key: "other" },
  { match: /liquor|wine|beer/i, key: "drinks" },
  { match: /smoke|tobacco|vape|cigar/i, key: "other" },
  { match: /grocery|supermarket/i, key: "grocery" },
  { match: /snack|chips|candy/i, key: "snacks" },
  { match: /baker|bread|pastry/i, key: "bakery" },
  { match: /dairy|milk|cheese|yogurt/i, key: "dairy" },
  { match: /drink|beverage|soda|juice/i, key: "drinks" },
  { match: /coffee|tea|cafe/i, key: "coffee" },
  { match: /sweet|dessert|chocolate/i, key: "sweets" },
  { match: /frozen|ice cream/i, key: "frozen" },
  { match: /apparel|automotive|pharmacy|household|school|restaurant/i, key: "other" },
];

const STORE_TYPE_BY_CATEGORY: ReadonlyArray<{ match: RegExp; type: StoreType; label: string }> = [
  { match: /convenience/i, type: "convenience_store", label: "Convenience Store" },
  { match: /dispenser/i, type: "dispenser", label: "Dispenser" },
  { match: /gas station|gas_station|fuel|petrol/i, type: "gas_station", label: "Gas Station" },
  { match: /liquor|wine|beer/i, type: "liquor_store", label: "Liquor Store" },
  { match: /smoke|tobacco|vape|cigar/i, type: "smoke_store", label: "Smoke Store" },
  { match: /grocery|supermarket/i, type: "grocery", label: "Grocery" },
  { match: /pharmacy|drug/i, type: "pharmacy", label: "Pharmacy" },
  { match: /restaurant|food service/i, type: "restaurant", label: "Restaurant" },
];

const DEFAULT_STORE_FILTERS: IHomeStoreFilter[] = [
  { key: "all", label: "All" },
  { key: "convenience_store", label: "Convenience Store" },
  { key: "dispenser", label: "Dispenser" },
  { key: "gas_station", label: "Gas Station" },
  { key: "liquor_store", label: "Liquor Store" },
  { key: "smoke_store", label: "Smoke Store" },
];

function normalizeCategoryText(value?: string | null): string {
  return String(value || "")
    .toLowerCase()
    .replace(/_/g, " ")
    .trim();
}

export function resolveIllustrationKey(name?: string, existing?: CategoryIllustrationKey): CategoryIllustrationKey {
  if (existing) return existing;
  const n = normalizeCategoryText(name);
  for (const row of ILLUSTRATION_BY_NAME) {
    if (row.match.test(n)) return row.key;
  }
  return "other";
}

export function enrichCategoryForHome<T extends ICategory>(category: T): T {
  return {
    ...category,
    illustrationKey: resolveIllustrationKey(category.name, category.illustrationKey as CategoryIllustrationKey | undefined),
    filterKey: category.filterKey || normalizeCategoryText(category.name).replace(/\s+/g, "_"),
  };
}

export function resolveStoreType(store: { category?: string; categories?: string[]; storeType?: StoreType }): StoreType {
  if (store.storeType) return store.storeType;
  const cats = store.categories?.length ? store.categories : store.category ? [store.category] : [];
  for (const cat of cats) {
    const n = normalizeCategoryText(cat);
    for (const row of STORE_TYPE_BY_CATEGORY) {
      if (row.match.test(n)) return row.type;
    }
  }
  return "retail";
}

export function resolvePromoLabel(store: {
  promoLabel?: string;
  isStreakPartner?: boolean;
  metadata?: Map<string, string> | Record<string, string>;
}): string | undefined {
  if (store.isStreakPartner) return "Free Coffee";
  const explicit = store.promoLabel && String(store.promoLabel).trim();
  if (explicit && /free\s*coffee/i.test(explicit)) return "Free Coffee";
  const meta = store.metadata;
  const fromMeta =
    meta instanceof Map ? meta.get("promoLabel") : (meta as Record<string, string> | undefined)?.promoLabel;
  if (fromMeta && /free\s*coffee/i.test(String(fromMeta))) return "Free Coffee";
  return undefined;
}

export function enrichStoreForHome<T extends Record<string, unknown>>(store: T): T & { storeType: StoreType; promoLabel?: string } {
  const storeType = resolveStoreType(store as { category?: string; categories?: string[]; storeType?: StoreType });
  return {
    ...store,
    storeType,
    promoLabel: resolvePromoLabel(store as { promoLabel?: string; isStreakPartner?: boolean; metadata?: Map<string, string> }),
  };
}

export function buildStoreFilters(stores: Array<{ storeType?: StoreType }>): IHomeStoreFilter[] {
  const present = new Set<StoreType>();
  for (const store of stores) {
    present.add(resolveStoreType(store));
  }
  const filters: IHomeStoreFilter[] = [{ key: "all", label: "All" }];
  for (const def of DEFAULT_STORE_FILTERS) {
    if (def.key === "all") continue;
    if (present.has(def.key as StoreType)) filters.push(def);
  }
  return filters.length > 1 ? filters : DEFAULT_STORE_FILTERS;
}

export function filterStoresByHomeFilter<T extends { storeType?: StoreType; categories?: string[]; category?: string }>(
  stores: T[],
  filterKey?: string
): T[] {
  if (!filterKey || filterKey === "all" || filterKey === "All") return stores;
  const needle = normalizeCategoryText(filterKey.replace(/_/g, " "));
  return stores.filter((store) => {
    const type = resolveStoreType(store);
    if (normalizeCategoryText(type) === needle || type === filterKey) return true;
    const cats = store.categories?.length ? store.categories : store.category ? [store.category] : [];
    return cats.some((cat) => {
      const n = normalizeCategoryText(cat);
      return n === needle || n.includes(needle) || needle.includes(n);
    });
  });
}

export function filterStoresByCategoryId<T extends { categories?: string[]; category?: string }>(
  stores: T[],
  category?: ICategory | null
): T[] {
  if (!category) return stores;
  const name = normalizeCategoryText(category.name);
  const filterKey = normalizeCategoryText(category.filterKey || category.name);
  return stores.filter((store) => {
    const cats = store.categories?.length ? store.categories : store.category ? [store.category] : [];
    return cats.some((cat) => {
      const n = normalizeCategoryText(cat);
      return n === name || n === filterKey || n.includes(name) || name.includes(n);
    });
  });
}

function computeMinSpend(deal: IDealCard): number | null {
  if (deal.minSpend != null && Number.isFinite(Number(deal.minSpend))) return Number(deal.minSpend);
  if (deal.couponValue != null && deal.couponType === "fixed" && deal.dealDescription?.toLowerCase().includes("spend")) {
    return Number(deal.couponValue);
  }
  const desc = String(deal.dealDescription || "");
  const match = desc.match(/spend\s*\$?\s*(\d+(?:\.\d+)?)/i);
  if (match) return Number(match[1]);
  return null;
}

export function computeBadgeLabel(deal: IDealCard): string | undefined {
  if (deal.savingsPercent != null && deal.savingsPercent >= 1) {
    return `${Math.round(deal.savingsPercent)}% OFF`;
  }
  if (deal.couponType === "percentage" && deal.couponValue != null && deal.couponValue > 0) {
    return `${Math.round(deal.couponValue)}% OFF`;
  }
  const minSpend = computeMinSpend(deal);
  if (minSpend != null && minSpend > 0) return `Spend $${Math.round(minSpend)}`;
  return undefined;
}

export function dealHasOfferBadge(deal: IDealCard): boolean {
  return computeBadgeLabel(deal) != null;
}

const MAX_HOME_REWARD_POINTS = 50_000;

function clampRewardPoints(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(Math.round(value), MAX_HOME_REWARD_POINTS);
}

export function computeRewardPoints(deal: IDealCard): number {
  if (deal.rewardPoints != null && Number.isFinite(Number(deal.rewardPoints))) {
    return clampRewardPoints(Number(deal.rewardPoints));
  }
  if (deal.savingsAmount != null && deal.savingsAmount > 0) {
    return clampRewardPoints(deal.savingsAmount * 100);
  }
  if (deal.savingsPercent != null && deal.savingsPercent > 0) {
    return clampRewardPoints(deal.savingsPercent * 50);
  }
  if (deal.couponValue != null && deal.couponValue > 0) {
    return clampRewardPoints(deal.couponValue * 10);
  }
  if (deal.dealPrice != null && deal.dealPrice > 0) {
    return clampRewardPoints(deal.dealPrice * 10);
  }
  return 0;
}

export function enrichDealCardForHome(deal: IDealCard, favoriteProductIds?: Set<string>): IDealCard {
  const productKey = String(deal.productId ?? "");
  return {
    ...deal,
    badgeLabel: computeBadgeLabel(deal),
    rewardPoints: computeRewardPoints(deal),
    minSpend: computeMinSpend(deal),
    isFavorited: favoriteProductIds ? favoriteProductIds.has(productKey) : false,
  };
}

export function resolveRewardsTier(bronze: number, silver: number, gold: number): TaskLevel {
  if (gold > 0) return "gold";
  if (silver > 0) return "silver";
  return "bronze";
}

export function computeDisplayPoints(bronze: number, silver: number, gold: number, totalCashback: number): number {
  const tierPoints = Math.round(bronze * 10 + silver * 25 + gold * 50);
  if (tierPoints > 0) return tierPoints;
  return Math.round(totalCashback * 100);
}
