/**
 * Hot-linkable image URLs for the mock data layer. Everything here
 * comes from public image CDNs (Unsplash, Picsum, randomuser.me) that
 * do not require an API key and serve CORS-friendly images. URLs are
 * hard-coded so the mocks work offline-of-backend with no extra setup.
 */

const UNSPLASH = (id: string, w = 800) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;

const PICSUM = (seed: string, w = 800) =>
  `https://picsum.photos/seed/${encodeURIComponent(seed)}/${w}/${Math.round((w * 9) / 16)}`;

// -------- Cafe / coffee storefronts --------
export const CAFE_IMAGES: string[] = [
  UNSPLASH("1554118811-1e0d58224f24", 800),
  UNSPLASH("1521017432531-fbd92d768814", 800),
  UNSPLASH("1509042239860-f550ce710b93", 800),
  UNSPLASH("1559925393-8be0ec4767c8", 800),
  UNSPLASH("1453614512568-c4024d13c247", 800),
  UNSPLASH("1511920170033-f8396924c348", 800),
  UNSPLASH("1559496417-e7f25cb247f3", 800),
  UNSPLASH("1442512595331-e89e73853f31", 800),
  UNSPLASH("1495474472287-4d71bcdd2085", 800),
  UNSPLASH("1494318579505-39ee6e5d7a8d", 800),
];

// -------- Restaurant / food storefronts --------
export const RESTAURANT_IMAGES: string[] = [
  UNSPLASH("1517248135467-4c7edcad34c4", 800),
  UNSPLASH("1555396273-367ea4eb4db5", 800),
  UNSPLASH("1414235077428-338989a2e8c0", 800),
  UNSPLASH("1559339352-11d035aa65de", 800),
  UNSPLASH("1466978913421-dad2ebd01d17", 800),
  UNSPLASH("1533777857889-4be7c70b33f7", 800),
  UNSPLASH("1552566626-52f8b828add9", 800),
  UNSPLASH("1551218808-94e220e084d2", 800),
];

// -------- Grocery / supermarket --------
export const GROCERY_IMAGES: string[] = [
  UNSPLASH("1542838132-92c53300491e", 800),
  UNSPLASH("1488459716781-31db52582fe9", 800),
  UNSPLASH("1578916171728-46686e9438ca", 800),
  UNSPLASH("1604719312566-8912e9227c6a", 800),
  UNSPLASH("1542838132-92c53300491e", 800),
];

// -------- Pharmacy --------
export const PHARMACY_IMAGES: string[] = [
  UNSPLASH("1576601612047-c20b75dc06c4", 800),
  UNSPLASH("1587854692152-cbe660dbde88", 800),
  UNSPLASH("1583912267550-d6c2ac3196c0", 800),
];

// -------- Gas station --------
export const GAS_STATION_IMAGES: string[] = [
  UNSPLASH("1545179605-1296651e9d43", 800),
  UNSPLASH("1597007030739-6d2e7172ee6e", 800),
  UNSPLASH("1597009514919-39b6e0e1e1d2", 800),
  UNSPLASH("1486006920555-c77dcf18193c", 800),
];

// -------- Convenience --------
export const CONVENIENCE_IMAGES: string[] = [
  UNSPLASH("1601599561213-832276fd78e8", 800),
  UNSPLASH("1567401893414-76b7b1e5a7a5", 800),
  UNSPLASH("1521305916504-4a1121188589", 800),
];

// -------- Product images (food, drinks, snacks) --------
export const FOOD_IMAGES: string[] = [
  UNSPLASH("1565299624946-b28f40a0ae38", 600),
  UNSPLASH("1565958011703-44f9829ba187", 600),
  UNSPLASH("1551782450-a2132b4ba21d", 600),
  UNSPLASH("1546069901-ba9599a7e63c", 600),
  UNSPLASH("1571091655789-405eb7a3a3a8", 600),
  UNSPLASH("1606787366850-de6330128bfc", 600),
  UNSPLASH("1599490659213-e2b95227bd9f", 600),
  UNSPLASH("1567620905732-2d1ec7ab7445", 600),
  UNSPLASH("1546069901-ba9599a7e63c", 600),
  UNSPLASH("1565299507177-b0ac66763828", 600),
  UNSPLASH("1565299580-cbee5f24a0e3", 600),
  UNSPLASH("1565958011703-44f9829ba187", 600),
  UNSPLASH("1572441710534-65b6faba7e2a", 600),
  UNSPLASH("1565299507177-b0ac66763828", 600),
  UNSPLASH("1606756792749-bb6b8c1f3a8a", 600),
  UNSPLASH("1518911710364-17ec553bde5d", 600),
  UNSPLASH("1607013251379-e6eecfffe234", 600),
  UNSPLASH("1525351484163-7529414344d8", 600),
  UNSPLASH("1490645935967-10de6ba17061", 600),
  UNSPLASH("1502741338009-cac2772e18bc", 600),
  UNSPLASH("1473093226795-af9932fe5856", 600),
  UNSPLASH("1481070414801-51fd732d7184", 600),
  UNSPLASH("1518779578993-ec3579fee39f", 600),
  UNSPLASH("1543339308-43e59d6b73a6", 600),
  UNSPLASH("1551024506-0bccd828d307", 600),
  UNSPLASH("1559054663-e8d23213f55c", 600),
  UNSPLASH("1486297678162-eb2a19b0a32d", 600),
  UNSPLASH("1604908554049-29db8c98d4f3", 600),
  UNSPLASH("1551782450-17144efb9c50", 600),
  UNSPLASH("1543353071-873f17a7a088", 600),
];

// -------- Drink / beverage images --------
export const DRINK_IMAGES: string[] = [
  UNSPLASH("1544145945-f90425340c7e", 600),
  UNSPLASH("1556679343-8181914a3b3a", 600),
  UNSPLASH("1572490122747-3968b75cc699", 600),
  UNSPLASH("1513558161293-0f6e8e5f3a1e", 600),
  UNSPLASH("1602166242292-93a7a3b8e6d5", 600),
  UNSPLASH("1437418747212-8d9709afab22", 600),
  UNSPLASH("1571950006663-2c80b03e0bb1", 600),
  UNSPLASH("1527281400683-1aae777175f8", 600),
  UNSPLASH("1556679343-c7e95f8e8b3a", 600),
  UNSPLASH("1546171753-97d7676e4602", 600),
];

// -------- Coffee images --------
export const COFFEE_IMAGES: string[] = [
  UNSPLASH("1495474472287-4d71bcdd2085", 600),
  UNSPLASH("1509042239860-f550ce710b93", 600),
  UNSPLASH("1511920170033-f8396924c348", 600),
  UNSPLASH("1494318579505-39ee6e5d7a8d", 600),
  UNSPLASH("1559496417-e7f25cb247f3", 600),
  UNSPLASH("1442512595331-e89e73853f31", 600),
];

// -------- Snack / packaged food --------
export const SNACK_IMAGES: string[] = [
  UNSPLASH("1571091718767-18b5b1457add", 600),
  UNSPLASH("1606787366850-de6330128bfc", 600),
  UNSPLASH("1599490659213-e2b95227bd9f", 600),
  UNSPLASH("1626078299034-94d0c7e3d2b7", 600),
  UNSPLASH("1599490659213-e2b95227bd9f", 600),
  UNSPLASH("1599490659213-e2b95227bd9f", 600),
];

// -------- Wide banner images for ads / promos --------
export const BANNER_IMAGES: string[] = [
  UNSPLASH("1504674900247-0877df9cc836", 1200),
  UNSPLASH("1505740420928-5e560c06d30e", 1200),
  UNSPLASH("1556909114-f6e7ad7d3136", 1200),
  UNSPLASH("1481833761820-0509d3217039", 1200),
  UNSPLASH("1530541930197-ff16ac917b0e", 1200),
  UNSPLASH("1542838132-92c53300491e", 1200),
  UNSPLASH("1556909114-f6e7ad7d3136", 1200),
  UNSPLASH("1505740420928-5e560c06d30e", 1200),
];

// -------- Coffee streak themed --------
export const STREAK_IMAGES: string[] = [
  UNSPLASH("1495474472287-4d71bcdd2085", 800),
  UNSPLASH("1509042239860-f550ce710b93", 800),
  UNSPLASH("1511920170033-f8396924c348", 800),
  UNSPLASH("1494318579505-39ee6e5d7a8d", 800),
  UNSPLASH("1442512595331-e89e73853f31", 800),
];

// -------- Randomuser.me portrait URLs (men 1..30, women 1..30) --------
export function userAvatar(seed: number, gender: "men" | "women" = "men"): string {
  const idx = ((seed % 30) + 30) % 30;
  return `https://randomuser.me/api/portraits/${gender}/${idx}.jpg`;
}

// -------- Pickers used by mock data builders --------
export function pickCafeImage(index: number): string {
  return CAFE_IMAGES[index % CAFE_IMAGES.length];
}

export function pickRestaurantImage(index: number): string {
  return RESTAURANT_IMAGES[index % RESTAURANT_IMAGES.length];
}

export function pickGroceryImage(index: number): string {
  return GROCERY_IMAGES[index % GROCERY_IMAGES.length];
}

export function pickPharmacyImage(index: number): string {
  return PHARMACY_IMAGES[index % PHARMACY_IMAGES.length];
}

export function pickGasImage(index: number): string {
  return GAS_STATION_IMAGES[index % GAS_STATION_IMAGES.length];
}

export function pickConvenienceImage(index: number): string {
  return CONVENIENCE_IMAGES[index % CONVENIENCE_IMAGES.length];
}

export function pickFoodImage(seed: number): string {
  return FOOD_IMAGES[seed % FOOD_IMAGES.length];
}

export function pickDrinkImage(seed: number): string {
  return DRINK_IMAGES[seed % DRINK_IMAGES.length];
}

export function pickCoffeeImage(seed: number): string {
  return COFFEE_IMAGES[seed % COFFEE_IMAGES.length];
}

export function pickSnackImage(seed: number): string {
  return SNACK_IMAGES[seed % SNACK_IMAGES.length];
}

export function pickBannerImage(index: number): string {
  return BANNER_IMAGES[index % BANNER_IMAGES.length];
}

export function pickStreakImage(index: number): string {
  return STREAK_IMAGES[index % STREAK_IMAGES.length];
}

export function picsum(seed: string, w = 800, h?: number): string {
  return PICSUM(seed, w).replace(/\/\d+\//, h ? `/${h}/` : `/${Math.round((w * 9) / 16)}/`);
}

// -------- Category emoji fallbacks (no network) --------
export const CATEGORY_EMOJI: Record<string, string> = {
  coffee: "☕",
  gas: "⛽",
  groceries: "🥖",
  pharmacy: "💊",
  restaurants: "🍽️",
  snacks: "🍪",
  drinks: "🥤",
  bakery: "🥐",
  pizza: "🍕",
  burgers: "🍔",
  salads: "🥗",
  desserts: "🍰",
  alcohol: "🍷",
  electronics: "📱",
  clothing: "👕",
  candy: "🍬",
  frozen: "🧊",
  automotive: "🚗",
  personal_care: "🧴",
  household: "🧽",
  cigarettes: "🚬",
  other: "🛒",
};
