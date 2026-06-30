import type { ImageSourcePropType } from 'react-native';

import type { ShopProductCardData } from '@/components/product/shopProductCardAssets';
import { resolveProductImageUri } from '@/screens/Dashboard/homeDataMappers';
import { resolveImageUrl } from '../../services/utils';
import { getStorePlaceholder, getProductPlaceholder } from '../../utils/fallbackImages';
import { formatDuration } from '../../utils/formatters';

import {
  computeIsOpenNow,
  getTodayEntry,
  mapOpeningHoursToModalSchedule,
  type OpeningHoursDay,
  type OpeningHoursEntry,
} from './storeDetailHours';

export type { OpeningHoursDay, OpeningHoursEntry };
export { mapOpeningHoursToModalSchedule };

/** Matches FYNGO `shopDetailScreenAssets` ShopDetailStore. */
export type ShopDetailStore = {
  id: string;
  category: string;
  name: string;
  address: string;
  status: 'Open' | 'Closed';
  distance: string;
  driveTime: string;
  rating: string;
  ratingLabel: string;
  heroImage: ImageSourcePropType;
  heroImages: ImageSourcePropType[];
};

export type StoreDetailReview = {
  id: string;
  userId: string;
  name: string;
  initials: string;
  rating: number;
  comment: string;
  date?: string;
};

export type StoreDetailReviewsSummary = {
  rating: number;
  count: number;
  reviews: StoreDetailReview[];
};

export type FlashSaleBanner = {
  id: string;
  imageUrl: string;
  link?: string;
  /** When the campaign is tied to a specific store, this is set so the home banner can navigate to the store detail. */
  storeId?: string;
  /** Optional title for accessibility / debugging. */
  title?: string;
  /** Optional caption shown on the banner (e.g. "Special deal from 7-Eleven"). */
  subtitle?: string;
  /** Optional store coordinates for distance filtering. */
  storeCoords?: { latitude: number; longitude: number };
};

export type StoreInventoryItem = {
  id: string;
  /** Product slug when available — preferred key for favorites. */
  productId?: string;
  name: string;
  category: string;
  imageUrl?: string;
  price: number | null;
  dealPrice: number | null;
  dealDescription?: string;
  productDescription?: string;
  quantity?: number;
  favorited?: boolean;
};

function toNumber(v: unknown): number {
  if (v == null) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toRemoteImage(uri?: string | null): ImageSourcePropType | undefined {
  const resolved = uri ? resolveImageUrl(uri) : null;
  if (resolved && (resolved.startsWith('http') || resolved.startsWith('file'))) {
    return { uri: resolved };
  }
  return undefined;
}

function formatCategoryLabel(cat: string): string {
  return String(cat)
    .trim()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatMoney(value?: number | null): string {
  if (value == null || !Number.isFinite(Number(value)) || Number(value) <= 0) return '';
  return `$${Number(value).toFixed(2)}`;
}

function computeSavingsPercent(original?: number | null, deal?: number | null): number | null {
  if (original == null || deal == null) return null;
  if (!Number.isFinite(original) || !Number.isFinite(deal)) return null;
  if (original <= 0 || deal >= original) return null;
  return ((original - deal) / original) * 100;
}

function resolveDiscountLabel(
  price: number | null,
  dealPrice: number | null,
  dealDescription?: string,
): string {
  const savings = computeSavingsPercent(price, dealPrice);
  if (savings != null && savings >= 1) return `${Math.round(savings)}% OFF`;
  const desc = dealDescription?.trim();
  if (desc && /%\s*off/i.test(desc)) return desc;
  if (dealPrice != null && dealPrice > 0 && price != null && dealPrice < price) {
    return 'Deal';
  }
  return '';
}

function resolveStoreCategory(resp: Record<string, unknown>): string {
  const cats = resp.categories;
  if (Array.isArray(cats) && cats.length > 0) {
    return formatCategoryLabel(String(cats[0]));
  }
  if (resp.category) return formatCategoryLabel(String(resp.category));
  return 'Store';
}

function resolveStoreCoordinates(resp: Record<string, unknown>): { lat: number; lng: number } | null {
  const location = resp.location as
    | { geo?: { coordinates?: number[] }; lat?: number; lng?: number }
    | undefined;
  const coords = location?.geo?.coordinates;
  if (Array.isArray(coords) && coords.length === 2) {
    return { lat: Number(coords[1]), lng: Number(coords[0]) };
  }
  if (location?.lat != null && location?.lng != null) {
    return { lat: Number(location.lat), lng: Number(location.lng) };
  }
  return null;
}

function resolveHeroImages(resp: Record<string, unknown>): ImageSourcePropType[] {
  const photos = resp.photos;
  if (Array.isArray(photos) && photos.length > 0) {
    return photos
      .map((p) =>
        toRemoteImage(
          resolveImageUrl(
            typeof p === 'string' ? p : (p as { url?: string } | null | undefined),
          ),
        ),
      )
      .filter(Boolean) as ImageSourcePropType[];
  }
  const fallback = toRemoteImage(
    resolveImageUrl(String(resp.imageUrl ?? resp.image ?? '')),
  );
  return fallback ? [fallback] : [];
}

function formatRatingValue(rating: unknown, reviewsCount: number): { rating: string; ratingLabel: string } {
  const value = typeof rating === 'object' && rating != null && 'avg' in rating
    ? toNumber((rating as { avg?: number }).avg)
    : toNumber(rating);
  const count =
    typeof rating === 'object' && rating != null && 'count' in rating
      ? toNumber((rating as { count?: number }).count)
      : reviewsCount;
  const ratingStr = value > 0 ? value.toFixed(1) : '0.0';
  const ratingLabel = count > 0 ? `${count} Review${count === 1 ? '' : 's'}:` : '0 Reviews:';
  return { rating: ratingStr, ratingLabel };
}

/** Cheap category chip right after All + Limited Deal row (case / underscore insensitive). */
function orderStoreProductCategoriesAfterDeals(categories: string[]): string[] {
  const list = [...categories];
  const norm = (c: string) => String(c).trim().toLowerCase().replace(/_/g, ' ');
  const i = list.findIndex((c) => norm(c) === 'cheap');
  if (i <= 0) return list;
  const [cheap] = list.splice(i, 1);
  return [cheap, ...list];
}

export function mapStoreResponseToShopDetailStore(
  resp: Record<string, unknown>,
  lat?: number,
  lng?: number,
): { store: ShopDetailStore; coordinates: { lat: number; lng: number } | null; isOpen: boolean } {
  const openingHoursRaw = resp.openingHours as OpeningHoursEntry[] | undefined;
  const todayEntry = getTodayEntry(openingHoursRaw);
  const isOpen = computeIsOpenNow(todayEntry) ?? resp.isOpen !== false;

  const reviewsCount =
    typeof resp.rating === 'object' && resp.rating != null && 'count' in resp.rating
      ? toNumber((resp.rating as { count?: number }).count)
      : Array.isArray(resp.reviews)
        ? resp.reviews.length
        : 0;

  const { rating, ratingLabel } = formatRatingValue(resp.rating, reviewsCount);
  const heroImages = resolveHeroImages(resp);
  const distance =
    String(resp.distanceText ?? resp._distanceText ?? '').trim() || 'N/A';
  const driveTime = formatDuration(
    String(resp.durationText ?? resp._durationText ?? 'N/A'),
  );

  void lat;
  void lng;

  const fallbackId = String(resp._id ?? resp.id ?? resp.name ?? '');
  const resolvedHeroes =
    heroImages.length > 0 ? heroImages : [getStorePlaceholder(fallbackId)];

  return {
    store: {
      id: String(resp._id ?? resp.id ?? ''),
      category: resolveStoreCategory(resp),
      name: String(resp.name ?? ''),
      address: String((resp.location as { address?: string } | undefined)?.address ?? ''),
      status: isOpen ? 'Open' : 'Closed',
      distance,
      driveTime,
      rating,
      ratingLabel,
      heroImages: resolvedHeroes,
      heroImage: resolvedHeroes[0],
    },
    coordinates: resolveStoreCoordinates(resp),
    isOpen,
  };
}

export function mapInventoryResponseToItems(inv: unknown): StoreInventoryItem[] {
  const invRecord = inv as { products?: unknown[] } | unknown[] | null | undefined;
  const invProducts = (invRecord && !Array.isArray(invRecord) && invRecord.products) || invRecord || [];
  const list = Array.isArray(invProducts) ? invProducts : [];

  const seenIds = new Set<string>();
  const items: StoreInventoryItem[] = [];

  list.forEach((p, idx) => {
    const row = p as Record<string, unknown>;
    const productObj =
      row.productId && typeof row.productId === 'object'
        ? (row.productId as Record<string, unknown>)
        : null;
    // Skip inventory lines whose product was hard-deleted. The backend's
    // `.populate('products.productId', ...)` returns `null` for a missing
    // reference (see apps/service-backend/src/controller/src/inventory.ts
    // getByStore). Carrying those rows through would render an "Unnamed
    // Product" card with no image on the Store Detail screen, which the
    // user has no way to remove. Drop them at the read boundary.
    if (!productObj) return;
    const pName = String(productObj?.name ?? row.name ?? 'Unnamed Product');
    const category = String(productObj?.category ?? row.category ?? 'other');
    const quantity = toNumber(row.quantity ?? row.qty ?? row.stock ?? 0);

    const pImages = Array.isArray(productObj?.images)
      ? (productObj.images as string[])
      : productObj?.images
        ? [String(productObj.images)]
        : [];
    let imageUrl = String(pImages[0] ?? productObj?.image ?? row.image ?? '');
    if (imageUrl && typeof row.image === 'object' && row.image != null && 'url' in (row.image as object)) {
      imageUrl = String((row.image as { url?: string }).url ?? imageUrl);
    }

    const id = String(productObj?._id ?? row.productId ?? `${Date.now()}-${idx}`);
    const productSlug =
      productObj?.productId != null ? String(productObj.productId).trim() : '';
    if (seenIds.has(id)) return;
    seenIds.add(id);

    items.push({
      id,
      productId: productSlug || undefined,
      name: pName,
      category,
      imageUrl: imageUrl || undefined,
      price: null,
      dealPrice: null,
      dealDescription: '',
      productDescription: '',
      quantity,
    });
  });

  return items;
}

export function mergeStoreProductConfig(
  items: StoreInventoryItem[],
  byCfg: Record<string, Record<string, unknown>>,
): StoreInventoryItem[] {
  return items.map((item) => {
    const cfg = byCfg[String(item.id)];
    if (!cfg) return item;
    return {
      ...item,
      price: cfg.productPrice != null ? toNumber(cfg.productPrice) : item.price,
      dealPrice: cfg.dealPrice != null ? toNumber(cfg.dealPrice) : item.dealPrice,
      dealDescription: String(cfg.dealDescription ?? item.dealDescription ?? ''),
      productDescription: String(cfg.productDescription ?? item.productDescription ?? ''),
    };
  });
}

export function mapInventoryItemToShopProduct(
  item: StoreInventoryItem,
  storeName: string,
): ShopProductCardData {
  void storeName;

  const price = item.price;
  const dealPrice =
    item.dealPrice != null && item.dealPrice > 0 ? item.dealPrice : null;
  const displayPrice = dealPrice ?? price;
  const originalPrice =
    dealPrice != null && price != null && dealPrice < price ? price : null;

  const imageUri = resolveProductImageUri({ image: item.imageUrl });
  const discountLabel = resolveDiscountLabel(price, dealPrice, item.dealDescription);

  return {
    id: item.id,
    productId: item.productId,
    title: item.name,
    category: formatCategoryLabel(item.category),
    price: formatMoney(displayPrice),
    originalPrice: originalPrice != null ? formatMoney(originalPrice) : '',
    discountLabel,
    image: toRemoteImage(imageUri) || getProductPlaceholder(item.id),
    description: item.productDescription || item.dealDescription || item.category,
    favorited: item.favorited ?? false,
  };
}

export function buildProductFilters(categories: string[]): string[] {
  const unique = Array.from(
    new Set(
      categories
        .map((c) => formatCategoryLabel(c))
        .filter(Boolean),
    ),
  );
  const ordered = orderStoreProductCategoriesAfterDeals(unique);
  return ['All', 'Limited Deal', ...ordered];
}

export function filterShopProducts(
  products: ShopProductCardData[],
  query: string,
  filter: string,
): ShopProductCardData[] {
  const q = query.trim().toLowerCase();
  const normFilter = filter.trim();

  return products.filter((item) => {
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);

    let matchesFilter = true;
    if (normFilter === 'All') {
      matchesFilter = true;
    } else if (normFilter === 'Limited Deal') {
      matchesFilter = Boolean(item.discountLabel);
    } else {
      matchesFilter = item.category.toLowerCase() === normFilter.toLowerCase();
    }

    return matchesQuery && matchesFilter;
  });
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function mapReviewResponse(reviews: unknown[]): StoreDetailReview[] {
  return (Array.isArray(reviews) ? reviews : []).map((r) => {
    const row = r as Record<string, unknown>;
    const user = row.user as { _id?: string; name?: string; email?: string } | undefined;
    const name = user?.name || user?.email?.split('@')[0] || 'Anonymous';
    return {
      id: String(row._id ?? row.id ?? ''),
      userId: String(user?._id ?? row.userId ?? ''),
      name,
      initials: initialsFromName(name),
      rating: toNumber(row.rating),
      comment: String(row.comment ?? ''),
      date: row.createdAt ? String(row.createdAt) : undefined,
    };
  });
}

export function mapAdCampaignsToFlashSaleBanners(campaigns: unknown): FlashSaleBanner[] {
  const mapped: FlashSaleBanner[] = [];
  const list = Array.isArray(campaigns) ? campaigns : [];

  for (const c of list) {
    const row = c as Record<string, unknown>;
    const cfg = row.bannerConfig as
      | { backgroundImage?: string; bannerLink?: string; buttonLink?: string; title?: string; description?: string }
      | undefined;
    const link = cfg?.bannerLink || cfg?.buttonLink;
    const creatives = Array.isArray(row.creatives)
      ? (row.creatives as string[]).filter(Boolean)
      : [];
    const fallbackImage = cfg?.backgroundImage;
    const images = creatives.length > 0 ? creatives : fallbackImage ? [fallbackImage] : [];

    let storeId: string | undefined;
    let storeCoords: { latitude: number; longitude: number } | undefined;

    if (row.storeId != null) {
      if (typeof row.storeId === 'object') {
        const storeObj = row.storeId as Record<string, unknown>;
        storeId = storeObj._id != null ? String(storeObj._id) : undefined;

        const location = storeObj.location as { geo?: { coordinates?: number[] } } | undefined;
        const coords = location?.geo?.coordinates;
        if (Array.isArray(coords) && coords.length === 2) {
          storeCoords = {
            longitude: Number(coords[0]),
            latitude: Number(coords[1]),
          };
        }
      } else {
        storeId = String(row.storeId);
      }
    }

    const title = cfg?.title || (typeof row.name === 'string' ? row.name : undefined);
    const subtitle = cfg?.description;

    images.forEach((imageUrl, idx) => {
      const resolved = resolveImageUrl(imageUrl) ?? '';
      if (!resolved) return;
      mapped.push({
        id: `${String(row._id ?? row.id ?? 'ad')}:${idx}`,
        imageUrl: resolved,
        link:
          typeof link === 'string' && (link.startsWith('http://') || link.startsWith('https://'))
            ? link
            : undefined,
        storeId,
        title,
        subtitle,
        storeCoords,
      });
    });
  }

  return mapped;
}
