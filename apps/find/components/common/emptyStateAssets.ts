export const EMPTY_STATE_ASSETS = {
  mascot: require('../../assets/images/empty-state/mascot-fox-empty.png'),
  sparkle: require('../../assets/images/empty-state/mascot-sparkle.png'),
} as const;

/** Figma 507:2567 — shared empty state layout (428×926). */
export const SEARCH_EMPTY_LAYOUT = {
  frameWidth: 428,
  contentPadX: 21.5,
  contentWidth: 385,
  headerGradientHeight: 470,
  mascotWidth: 178.909,
  mascotHeight: 198.286,
  bottomLineWidth: 264.961,
  bottomLineHeight: 2,
  sparkleWidth: 28,
  sparkleHeight: 28,
  sparkleOffsetTop: 52,
  sparkleOffsetRight: 38,
  emptyTitleSize: 24,
  emptyTitleLineHeight: 30,
  emptyDescSize: 16,
  emptyDescLineHeight: 24,
  emptyDescMaxWidth: 267,
} as const;

export const SEARCH_EMPTY_COPY = {
  defaultTitle: 'No Results Found',
  descriptionPrefix: "We couldn't find anything matching ",
  descriptionSuffix: '. Try different keywords or check your spelling.',
} as const;

/** Search screen — idle state when no popular stores/products nearby. */
export const SEARCH_IDLE_EMPTY_COPY = {
  title: 'Nothing nearby yet',
  description:
    'We could not find popular stores or products near your location. Try updating your location or search for something specific.',
} as const;

/** Select Location — empty recent locations. */
export const SELECT_LOCATION_EMPTY_COPY = {
  title: 'No recent locations',
  description:
    'Your saved locations will appear here. Search for an area or choose a spot on the map!',
  searchEmptyTitle: 'No Locations Found',
} as const;

/** Figma 517:3482 — Top Deals empty state. */
export const TOP_DEALS_EMPTY_COPY = {
  title: 'Oops! No Deals Found',
  description: 'Looks like there are no active deals at the moment.',
  searchPlaceholder: 'search deals...',
} as const;

/** Home — no stores nearby. */
export const HOME_STORES_EMPTY_COPY = {
  title: 'No Stores Nearby',
  description: 'Try changing your location or check back later for stores in your area.',
} as const;

/** Store Deals tab — no products in range. */
export const STORE_DEALS_EMPTY_COPY = {
  title: 'No deals yet',
  description: 'Nothing in range right now. Try again later or widen your search area.',
} as const;

/** CoffeeStreak — store is not a streak partner. */
export const COFFEE_STREAK_NON_PARTNER_COPY = {
  title: 'Streaks Not Available',
  description:
    'This store is not a streak partner yet. Try a different store or check back soon.',
} as const;

/** Wallet — no transactions yet. */
export const WALLET_EMPTY_COPY = {
  title: 'No Transactions Yet',
  description: 'Invite friends to start earning rewards and your activity will show up here.',
} as const;

/** Digital Receipts — saved receipts empty. */
export const DIGITAL_RECEIPTS_EMPTY_COPY = {
  title: 'No Receipts Yet',
  description:
    'Tap scan receipt above. Scans save here and count towards rewards.',
} as const;

/** Smart Basket — no products searched. */
export const SMART_BASKET_EMPTY_COPY = {
  title: 'Search a product',
  description:
    'Type a product name above and tap to compare prices across nearby stores.',
} as const;

/** Smart Basket — no stores in range. */
export const SMART_BASKET_NO_STORES_COPY = {
  title: 'No Stores Nearby',
  description:
    'We could not find stores near your location. Try updating your location or search for a product.',
} as const;
