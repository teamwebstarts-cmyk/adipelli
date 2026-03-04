import type { IUser } from "@adipeli/shared-types/src/user";
import type { ICategory } from "@adipeli/shared-types/src/category";

/** Category name keywords that indicate age-restricted content (18+). */
const AGE_RESTRICTED_KEYWORDS = [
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
  "ecig",
  "smoke",
  "smoke shop",
  "smokeshop",
  "hookah",
];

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
 * Returns true if a category name matches age-restricted content (alcohol, cigarettes, vape, smoke shop, etc.).
 */
export function isCategoryAgeRestricted(categoryName: string | null | undefined): boolean {
  if (!categoryName || typeof categoryName !== "string") return false;
  const lower = categoryName.toLowerCase().trim();
  return AGE_RESTRICTED_KEYWORDS.some((kw) => lower.includes(kw) || lower === kw);
}

/**
 * Filter categories for display: when user is a minor, exclude age-restricted categories.
 */
export function filterCategoriesForUser<T extends { name?: string }>(
  categories: T[],
  user: IUser | null | undefined
): T[] {
  if (!categories?.length) return categories;
  if (!isMinor(user)) return categories;
  return categories.filter((c) => !isCategoryAgeRestricted(c.name));
}

/**
 * Filter stations for display: when user is a minor, exclude stations whose category/categories
 * include any age-restricted category.
 */
export function filterStationsForUser(
  stations: Array<{ category?: string; categories?: string[] }>,
  user: IUser | null | undefined
): typeof stations {
  if (!stations?.length) return stations;
  if (!isMinor(user)) return stations;
  return stations.filter((station) => {
    const cats = station.categories && station.categories.length > 0
      ? station.categories
      : station.category
        ? [station.category]
        : [];
    const hasRestricted = cats.some((c) => isCategoryAgeRestricted(c));
    return !hasRestricted;
  });
}

/**
 * Filter products for display: when user is a minor, exclude products whose category
 * is age-restricted.
 */
export function filterProductsForUser<T extends { category?: string }>(
  products: T[],
  user: IUser | null | undefined
): T[] {
  if (!products?.length) return products;
  if (!isMinor(user)) return products;
  return products.filter((p) => !isCategoryAgeRestricted(p.category));
}
