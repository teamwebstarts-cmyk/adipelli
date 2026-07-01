/** Canonical id for favorites/toggle — backend keys on `productId` slug, not Mongo `_id`. */
export function normalizeFavoriteProductId(raw: string): string {
  const s = String(raw).trim();
  const carouselKey = /^([0-9a-fA-F]{24})-\d+$/.exec(s);
  if (carouselKey) return carouselKey[1];
  if (s.includes(':')) {
    const tail = s.split(':').pop()?.trim() ?? '';
    if (tail) return tail;
  }
  return s;
}

export function resolveFavoriteProductId(
  record?: { productId?: string | null; _id?: string | null; id?: string | null } | null,
): string {
  const slug = record?.productId != null ? String(record.productId).trim() : '';
  if (slug) return normalizeFavoriteProductId(slug);
  const mongo = record?._id != null ? String(record._id).trim() : '';
  if (mongo) return normalizeFavoriteProductId(mongo);
  const cardId = record?.id != null ? String(record.id).trim() : '';
  return cardId ? normalizeFavoriteProductId(cardId) : '';
}

/** True when a carousel/grid card row matches the id passed to toggle. */
export function productCardFavoriteKeyMatches(
  productKey: string,
  item: { productId?: string | null; id?: string | null; _id?: string | null },
): boolean {
  const key = String(productKey).trim();
  if (!key) return false;
  if (resolveFavoriteProductId(item) === key) return true;
  const cardId = item.id != null ? String(item.id).trim() : '';
  return cardId === key;
}

export function isProductFavorited(
  favoriteIds: Set<string>,
  item: { productId?: string | null; id?: string | null; _id?: string | null },
  serverFavorited = false,
): boolean {
  if (serverFavorited) return true;
  const key = resolveFavoriteProductId(item);
  if (key && favoriteIds.has(key)) return true;
  const cardId = item.id != null ? String(item.id).trim() : '';
  return cardId ? favoriteIds.has(cardId) : false;
}

/** Reject smart-basket fingerprints and non-product pseudo-ids. */
export function isFavoriteToggleProductId(id: string): boolean {
  const s = normalizeFavoriteProductId(String(id).trim());
  if (!s) return false;
  if (s.includes('|')) return false;
  if (/^(coupon|streak|campaign):/i.test(s)) return false;
  return true;
}

export function collectFavoriteProductIds(list: unknown): Set<string> {
  const set = new Set<string>();
  if (!Array.isArray(list)) return set;
  for (const row of list) {
    if (!row || typeof row !== 'object') continue;
    const r = row as { productId?: string; _id?: string; id?: string };
    for (const key of [r.productId, r._id, r.id]) {
      const s = key != null ? String(key).trim() : '';
      if (s) set.add(s);
    }
  }
  return set;
}

if (__DEV__) {
  console.assert(
    resolveFavoriteProductId({ productId: 'winter-wear-hats', _id: '69ccb7dd66282bed02380376' }) ===
    'winter-wear-hats',
  );
  console.assert(collectFavoriteProductIds([{ productId: 'a', _id: 'b' }]).has('a'));
  console.assert(collectFavoriteProductIds([{ productId: 'a', _id: 'b' }]).has('b'));
  console.assert(productCardFavoriteKeyMatches('winter-wear-hats', { productId: 'winter-wear-hats', id: 'x-0' }));
  console.assert(isProductFavorited(new Set(['slug']), { productId: 'slug', id: 'other' }));
  console.assert(isFavoriteToggleProductId('winter-wear-hats'));
  console.assert(isFavoriteToggleProductId('6a3158bc7ccd47b4a3dea3ff-0'));
  console.assert(!isFavoriteToggleProductId('coke|brand|500ml|drinks'));
  console.assert(!isFavoriteToggleProductId('coupon:abc'));
}
