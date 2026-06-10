export type CategoryType = "store" | "products";

/** Bundled FYNGO illustration key when heroImageUrl is not set (client maps to local assets). */
export type CategoryIllustrationKey =
  | "grocery"
  | "snacks"
  | "bakery"
  | "dairy"
  | "drinks"
  | "coffee"
  | "sweets"
  | "frozen"
  | "other";

export interface ICategory<_Id = string> {
  _id?: _Id;
  name: string;
  type: CategoryType;
  icon: string;
  bgGradient: string;
  /** Full-bleed category illustration URL (GCS signed when served). */
  heroImageUrl?: string;
  /** Fallback illustration key for FYNGO home chips when heroImageUrl is absent. */
  illustrationKey?: CategoryIllustrationKey;
  /** Filter key used by home store chips (matches store categories / storeType). */
  filterKey?: string;
  /** Display order on home screen (lower = first). */
  sortOrder?: number;
}
