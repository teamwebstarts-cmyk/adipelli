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
