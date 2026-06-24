/** Collapse whitespace and strip zero-width chars from catalog titles. */
export function normalizeProductName(raw: string | null | undefined): string {
  return String(raw ?? "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const PLACEHOLDER_PRODUCT_NAMES =
  /^(deal|deals|product|products|item|items|unknown|untitled|n\/a|null|undefined|none|test)$/i;

/**
 * True when a product row has a real human-readable title for UI cards.
 * Rejects empty values, backend placeholders, numeric-only strings, and
 * junk like "null".
 */
export function hasDisplayableProductName(raw: string | null | undefined): boolean {
  const name = normalizeProductName(raw);
  if (name.length < 2) return false;
  if (PLACEHOLDER_PRODUCT_NAMES.test(name)) return false;
  const alpha = name.replace(/[^A-Za-z]/g, "");
  return alpha.length >= 2;
}

// ponytail: dev-only asserts; works in RN (__DEV__) and Node (NODE_ENV)
const g = globalThis as {
  __DEV__?: boolean;
  process?: { env?: { NODE_ENV?: string } };
};
const isDev =
  g.__DEV__ === true ||
  (typeof g.process?.env?.NODE_ENV === "string" &&
    g.process.env.NODE_ENV !== "production");

if (isDev) {
  console.assert(hasDisplayableProductName("Organic Milk"), "[productNameSanity] valid name");
  console.assert(!hasDisplayableProductName("Deal"), "[productNameSanity] placeholder rejected");
  console.assert(!hasDisplayableProductName("999999"), "[productNameSanity] numeric-only rejected");
}
