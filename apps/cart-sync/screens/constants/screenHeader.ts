/**
 * Green header band height for screens that use the 428×193-style raster.
 */
export const HEADER_BAND_PT = 152;

/** Original Figma band height — used only to scale dependent layouts (e.g. Inventory). */
export const HEADER_BAND_BASE_PT = 193;

export const HEADER_BAND_SCALE = HEADER_BAND_PT / HEADER_BAND_BASE_PT;

/** Progress bar / body anchor under scaled header (Figma store setup). */
export const HEADER_PROGRESS_ANCHOR_PT = HEADER_BAND_BASE_PT + 4;

export const FIGMA_SEARCH_FIELD_H_PT = 55;

export const FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT =
  (262 - 181.93 - FIGMA_SEARCH_FIELD_H_PT) * HEADER_BAND_SCALE;

/**
 * Shopping Cart (101:6127): green band 285pt; stat cards end at 179.23+85 — gap to band bottom.
 */
export const FIGMA_SHOP_CART_HEADER_BAND_PT = 285;
const FIGMA_SHOP_CART_STATS_TOP_PT = 179.23;
/** Shared stat tile height — Shopping Cart, Shopping Mode, Checkout Summary header. */
export const FIGMA_SHOP_CART_STAT_CARD_H_PT = 85;
export const FIGMA_SHOP_CART_HEADER_BOTTOM_GAP_PT =
  (FIGMA_SHOP_CART_HEADER_BAND_PT - FIGMA_SHOP_CART_STATS_TOP_PT - FIGMA_SHOP_CART_STAT_CARD_H_PT) *
  HEADER_BAND_SCALE;

/**
 * Checkout Summary / Purchase History (101:6850, 101:11464): band 310pt; three mini stat cards.
 */
export const FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT = 310;
const FIGMA_CHECKOUT_SUMMARY_STATS_TOP_PT = 178.42;
/** Align with shopping cart stat tiles so header chrome (back/title) stays fixed. */
export const FIGMA_CHECKOUT_SUMMARY_STAT_CARD_H_PT = FIGMA_SHOP_CART_STAT_CARD_H_PT;
export const FIGMA_CHECKOUT_SUMMARY_HEADER_BOTTOM_GAP_PT =
  (FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT -
    FIGMA_CHECKOUT_SUMMARY_STATS_TOP_PT -
    FIGMA_CHECKOUT_SUMMARY_STAT_CARD_H_PT) *
  HEADER_BAND_SCALE;

/** Gap above checkout header stat row — matches shopping cart stats row. */
export const FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT = 18;

/**
 * Receipt Scan (101:12668): shorter green band 192pt; title + subtitle only.
 */
export const FIGMA_RECEIPT_SCAN_HEADER_BAND_PT = 192;
export const FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT = 24 * HEADER_BAND_SCALE;

/**
 * Coffee Streak Program (101:13435): tall band with Active / Rewards / Scans Today tiles under subtitle.
 */
export const FIGMA_COFFEE_STREAK_HEADER_BAND_PT =
  FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT + (113.164 - 90);
const FIGMA_COFFEE_STREAK_STATS_TOP_PT = FIGMA_CHECKOUT_SUMMARY_STATS_TOP_PT;
export const FIGMA_COFFEE_STREAK_STAT_CARD_H_PT = 113.164;
export const FIGMA_COFFEE_STREAK_HEADER_BOTTOM_GAP_PT =
  (FIGMA_COFFEE_STREAK_HEADER_BAND_PT -
    FIGMA_COFFEE_STREAK_STATS_TOP_PT -
    FIGMA_COFFEE_STREAK_STAT_CARD_H_PT) *
  HEADER_BAND_SCALE;

/** Small inset from `headerInner` left padding so the chevron doesn’t hug the edge. */
export const HEADER_BACK_MARGIN_LEFT_PT = 4;

/** Shopping Cart / Shopping Mode / Checkout — back row below safe area, then title. */
export const FIGMA_CART_HEADER_BACK_TOP_GAP_PT = 12;
export const FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT = 10;
