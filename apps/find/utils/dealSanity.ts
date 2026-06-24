import type { IDealCard } from "@adipeli/shared-types/src/dealsHub";

/**
 * Email-shaped junk store names. We never want to surface
 * `pepos11159@dyleris.com` or similar in the deal cards.
 */
const EMAIL_LIKE = /@.+\..+/;

/**
 * Pure-string sanity check for the storefront name on a deal card.
 * Returns `true` when the name is empty, looks like an email, or has
 * fewer than 2 alphabetical characters (e.g. "Nh", "Nhh", "Nhhhhh",
 * "First ", ""). Used by `filterOrphanDeals` below.
 */
export function looksLikeJunkStoreName(raw: string | null | undefined): boolean {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return true;
  if (EMAIL_LIKE.test(trimmed)) return true;
  const alpha = trimmed.replace(/[^A-Za-z]/g, "");
  return alpha.length < 2;
}

/** Backend placeholder when catalog name is missing — not a real product title. */
const PLACEHOLDER_PRODUCT_NAMES = /^(deal|product|item|unknown|untitled|n\/a)$/i;

/**
 * True when the row has a real product title worth showing on a card.
 * Rejects empty strings and generic backend fallbacks like "Deal".
 */
export function hasDisplayableProductName(raw: string | null | undefined): boolean {
  const name = String(raw ?? "").trim();
  if (name.length < 2) return false;
  if (PLACEHOLDER_PRODUCT_NAMES.test(name)) return false;
  const alpha = name.replace(/[^A-Za-z]/g, "");
  return alpha.length >= 2;
}

/**
 * Defense-in-depth filter that drops deal cards whose product or store
 * is clearly orphan / junk. The backend already enforces most of these
 * invariants in `resolveNearbyDeals` and `promoProductService.listTopDeals`,
 * but until the catalog is fully cleaned up we still want a thin client
 * filter so users never see a card with a missing name, an email-shaped
 * store, or a one-letter store.
 *
 * The filter is intentionally pure (no I/O) and cheap so it can run on
 * every list of deals before they hit React state.
 */
export function filterOrphanDeals<T extends Partial<IDealCard>>(deals: T[] | null | undefined): T[] {
  if (!Array.isArray(deals)) return [];
  return deals.filter((deal) => {
    if (!deal) return false;

    // Drop fully empty rows.
    if (!deal.productId && !deal.storeId) return false;

    if (!hasDisplayableProductName(deal.productName)) return false;

    if (looksLikeJunkStoreName(deal.storeName)) return false;

    return true;
  });
}
