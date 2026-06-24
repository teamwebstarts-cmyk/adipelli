import type { IDealCard } from '@adipeli/shared-types/src/dealsHub';
import { hasDisplayableProductName } from '../../utils/dealSanity';

export const TOP_DEALS_INITIAL = 9;
export const TOP_DEALS_PAGE = 4;
export const CATEGORY_SECTION_INITIAL = 10;
export const CATEGORY_SECTION_PAGE = 4;
export const LAZY_SECTIONS_INITIAL = 2;
export const GRID_INITIAL = 16;
export const GRID_PAGE = 10;

export function formatCategoryLabel(cat: string): string {
  return String(cat)
    .trim()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function categorySectionTitle(category: string): string {
  const label = formatCategoryLabel(category);
  if (/deal/i.test(label)) return label;
  return `${label} Deals`;
}

/** Inventory limited-deal row tied to a real store + catalog product. */
export function isStoreInventoryDealRow(item: IDealCard): boolean {
  const storeId = String(item.storeId ?? '').trim();
  const productId = String(item.productId ?? '').trim();
  if (!storeId || !productId) return false;
  if (productId.startsWith('campaign:')) return false;
  if (!hasDisplayableProductName(item.productName)) return false;
  if (item.source != null && item.source !== 'deal') return false;
  const deal = Number(item.dealPrice);
  return Number.isFinite(deal) && deal > 0;
}

/** Product rows that have a store / limited deal price. */
export function isStoreDealProduct(item: IDealCard): boolean {
  if (isStoreInventoryDealRow(item)) return true;
  const deal = Number(item.dealPrice);
  const original = Number(item.originalPrice);
  if (!Number.isFinite(deal) || deal <= 0) return false;
  if (!hasDisplayableProductName(item.productName)) return false;
  if (Number.isFinite(original) && original > deal) return true;
  const pct = Number(item.savingsPercent);
  if (Number.isFinite(pct) && pct > 0) return true;
  if (item.badgeLabel?.trim()) return true;
  if (item.source === 'promo' || item.kind === 'promo' || item.isPromo) {
    return true;
  }
  return false;
}

export function isPromoDeal(item: IDealCard): boolean {
  return item.isPromo === true || item.kind === 'promo' || item.source === 'promo';
}

/** Higher = better offer. Promo + high savings rank first. */
export function getOfferScore(item: IDealCard): number {
  let score = 0;
  const pct = Number(item.savingsPercent);
  if (Number.isFinite(pct) && pct > 0) score += pct * 10;
  const amt = Number(item.savingsAmount);
  if (Number.isFinite(amt) && amt > 0) score += amt * 5;
  const original = Number(item.originalPrice);
  const deal = Number(item.dealPrice);
  if (Number.isFinite(original) && Number.isFinite(deal) && original > deal) {
    score += (original - deal) * 2;
  }
  if (isPromoDeal(item)) score += 500;
  if (item.source === 'deal') score += 50;
  return score;
}

export function dedupeDealRows(items: IDealCard[]): IDealCard[] {
  const byKey = new Map<string, IDealCard>();
  for (const row of items) {
    const key = `${String(row.storeId)}:${String(row.productId)}`;
    const existing = byKey.get(key);
    if (!existing || getOfferScore(row) > getOfferScore(existing)) {
      byKey.set(key, row);
    }
  }
  return [...byKey.values()];
}

export function sortDealsByOfferDesc(items: IDealCard[]): IDealCard[] {
  return [...items].sort((a, b) => getOfferScore(b) - getOfferScore(a));
}

export function filterStoreDealProducts(items: IDealCard[]): IDealCard[] {
  // Prefer real store inventory deals; dedupe keeps the best offer per store+product.
  return dedupeDealRows(items.filter(isStoreInventoryDealRow));
}

export type CategoryDealSection = {
  category: string;
  title: string;
  items: IDealCard[];
};

export function buildCategoryDealSections(items: IDealCard[]): CategoryDealSection[] {
  const sorted = sortDealsByOfferDesc(filterStoreDealProducts(items));
  const map = new Map<string, IDealCard[]>();
  for (const row of sorted) {
    const cat = formatCategoryLabel(row.category || 'General');
    const bucket = map.get(cat) ?? [];
    bucket.push(row);
    map.set(cat, bucket);
  }
  return [...map.entries()].map(([category, sectionItems]) => ({
    category,
    title: categorySectionTitle(category),
    items: sectionItems,
  }));
}

// ponytail: fails if promo+deal rows stop outranking plain low-% deals
if (__DEV__) {
  const promo: IDealCard = {
    productId: 'p1',
    productName: 'Promo',
    storeId: 's1',
    storeName: 'A',
    dealPrice: 5,
    originalPrice: 10,
    savingsPercent: 50,
    isPromo: true,
    source: 'promo',
  };
  const plain: IDealCard = {
    productId: 'p2',
    productName: 'Plain',
    storeId: 's2',
    storeName: 'B',
    dealPrice: 8,
    originalPrice: 9,
    savingsPercent: 11,
    source: 'deal',
  };
  console.assert(
    getOfferScore(promo) > getOfferScore(plain),
    '[storeDealsLogic] promo should rank above plain deal',
  );
  console.assert(
    isStoreInventoryDealRow({
      productId: 'p1',
      productName: 'Promo Cola',
      storeId: 's1',
      storeName: 'A',
      dealPrice: 5,
      source: 'deal',
    }),
    '[storeDealsLogic] inventory deal row should pass',
  );
  console.assert(
    !isStoreInventoryDealRow({
      productId: 'p2',
      productName: 'Deal',
      storeId: 's2',
      storeName: 'B',
      dealPrice: 5,
      source: 'deal',
    }),
    '[storeDealsLogic] placeholder name should be rejected',
  );
}
