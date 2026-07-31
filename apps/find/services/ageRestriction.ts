import type { IUser } from "@adipeli/shared-types/src/user";

/**
 * Category keywords that must never appear as direct labels in the App Store binary
 * (Guideline 1.4 / alcohol & tobacco marketing). Always filtered from UI.
 */
const APP_STORE_RESTRICTED_KEYWORDS = [
  "alcohol",
  "beer",
  "wine",
  "liquor",
  "spirits",
  "cigarette",
  "cigarettes",
  "cigar",
  "cigars",
  "tobacco",
  "vape",
  "vaping",
  "e-cigarette",
  "e-cig",
  "ecig",
  "smoke",
  "smoke shop",
  "smokeshop",
  "hookah",
  "blunt",
];

function normalizeCategoryLabel(value: string): string {
  return value.toLowerCase().trim().replace(/[-_]/g, " ").replace(/\s+/g, " ");
}

/**
 * Returns true if the user is under 18 (minor). If age is missing, treat as adult (no restriction).
 */
export function isMinor(user: IUser | null | undefined): boolean {
  if (!user) return false;
  const age = user.age;
  if (age == null || typeof age !== "number") return false;
  return age < 18;
}

/**
 * Returns true if a category name matches App Store–restricted content
 * (alcohol, cigarettes, vape, smoke shop, etc.).
 */
export function isCategoryAgeRestricted(categoryName: string | null | undefined): boolean {
  if (!categoryName || typeof categoryName !== "string") return false;
  const lower = normalizeCategoryLabel(categoryName);
  if (!lower || lower === "all") return false;
  return APP_STORE_RESTRICTED_KEYWORDS.some(
    (kw) => lower.includes(normalizeCategoryLabel(kw)) || lower === normalizeCategoryLabel(kw),
  );
}

/**
 * Filter categories for display — always exclude alcohol/tobacco labels (App Store).
 */
export function filterCategoriesForUser<T extends { name?: string }>(
  categories: T[],
  _user?: IUser | null | undefined,
): T[] {
  if (!categories?.length) return categories;
  return categories.filter((c) => !isCategoryAgeRestricted(c.name));
}

/**
 * Filter store-type chips / home filters — always exclude alcohol/tobacco labels.
 */
export function filterStoreFiltersForDisplay<T extends { label?: string; key?: string; name?: string }>(
  filters: T[],
): T[] {
  if (!filters?.length) return filters;
  return filters.filter((f) => {
    const label = f.label ?? f.name ?? f.key ?? "";
    return !isCategoryAgeRestricted(label);
  });
}

/**
 * Filter interest name strings (e.g. previously saved user.interests).
 */
export function filterInterestNames(names: string[]): string[] {
  if (!names?.length) return names;
  return names.filter((n) => !isCategoryAgeRestricted(n));
}

/**
 * Filter stations for display — always exclude stations tagged with restricted categories.
 */
export function filterStationsForUser(
  stations: Array<{ category?: string; categories?: string[] }>,
  _user?: IUser | null | undefined,
): typeof stations {
  if (!stations?.length) return stations;
  return stations.filter((station) => {
    const cats =
      station.categories && station.categories.length > 0
        ? station.categories
        : station.category
          ? [station.category]
          : [];
    return !cats.some((c) => isCategoryAgeRestricted(c));
  });
}

/**
 * Filter products for display — always exclude products in restricted categories
 * or with restricted labels in title/name.
 */
export function filterProductsForUser<T extends { category?: string; title?: string; name?: string }>(
  products: T[],
  _user?: IUser | null | undefined,
): T[] {
  if (!products?.length) return products;
  return products.filter(
    (p) =>
      !isCategoryAgeRestricted(p.category) &&
      !isCategoryAgeRestricted(p.title) &&
      !isCategoryAgeRestricted(p.name),
  );
}
