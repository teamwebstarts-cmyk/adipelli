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

/** Extra space below checkout mini stat cards before the accent strip. */
export const FIGMA_CHECKOUT_SUMMARY_HEADER_EXTRA_BOTTOM_PAD_PT = 14;

/** Small inset from `headerInner` left padding so the chevron doesn’t hug the edge. */
export const HEADER_BACK_MARGIN_LEFT_PT = 4;

/**
 * Locked green-header chrome — every screen with a hero header must use these values
 * so back / title / subtitle stay pixel-aligned when switching tabs or navigating.
 * Top-anchored layout: `marginTop: FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT` on the back row.
 */

/** Shopping Cart / Shopping Mode / Checkout — back row below safe area, then title. */
export const FIGMA_CART_HEADER_BACK_TOP_GAP_PT = 12;
/** Gap between the back-arrow row and the title row. */
export const FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT = 8;
/** Gap between the title row and the subtitle row. */
export const FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT = 2;
/** Gap above search / header stat row below subtitle. */
export const FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT = 18;

/** Locked typography — identical on every green header screen. */
export const FIGMA_CART_HEADER_BACK_ICON_H_PT = 15;
export const FIGMA_CART_HEADER_TITLE_SIZE_PT = 24;
export const FIGMA_CART_HEADER_TITLE_LINE_PT = 33;
export const FIGMA_CART_HEADER_SUBTITLE_SIZE_PT = 14;
export const FIGMA_CART_HEADER_SUBTITLE_LINE_PT = 25;
export const FIGMA_CART_HEADER_BOTTOM_PAD_PT = 18;

/** Purchase History (101:11464) — 120×90 mini stat cards (taller than checkout 85pt tiles). */
export const FIGMA_PH_STAT_CARD_H_PT = 90;

/**
 * Self Cart (101:11050) — locked header chrome anchor.
 * Back / title / subtitle sit at the same Y on Self Cart and Purchase History;
 * only the row below the subtitle (search vs stat cards) changes.
 */
export const FIGMA_SELF_CART_EXTRAS_TOP_PT = 121.93;
/** Back chevron row: 15pt icon + 4pt vertical padding × 2. */
export const FIGMA_CART_HEADER_BACK_ROW_H_PT = 23;
/** Title + subtitle stack below back row (8 + 33 + 2 + 25). */
export const FIGMA_CART_HEADER_CHROME_STACK_PT =
  FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT +
  33 +
  FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT +
  25;

/** Back row top offset from green band top (below status bar). */
export const FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT =
  FIGMA_SELF_CART_EXTRAS_TOP_PT -
  FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT -
  FIGMA_CART_HEADER_CHROME_STACK_PT -
  FIGMA_CART_HEADER_BACK_ROW_H_PT;

export const FIGMA_PH_HEADER_BOTTOM_GAP_PT =
  (FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT -
    FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT -
    FIGMA_CART_HEADER_BACK_ROW_H_PT -
    FIGMA_CART_HEADER_CHROME_STACK_PT -
    FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT -
    FIGMA_PH_STAT_CARD_H_PT) *
  HEADER_BAND_SCALE;

/**
 * Receipt Scan (101:12668): shorter green band 192pt; title + subtitle only.
 */
export const FIGMA_RECEIPT_SCAN_HEADER_BAND_PT = 192;
export const FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT = 24 * HEADER_BAND_SCALE;

/**
 * Support Chat (338:2289): same 152pt band as Product Details — back + avatar row + accent strip.
 */
export const FIGMA_SUPPORT_CHAT_HEADER_BAND_PT = HEADER_BAND_PT;
export const FIGMA_SUPPORT_CHAT_HEADER_EXTRA_BAND_PT = 0;
export const FIGMA_SUPPORT_CHAT_HEADER_ICON_PT = 50;
export const FIGMA_SUPPORT_CHAT_HEADER_BOTTOM_PAD_PT = FIGMA_CART_HEADER_BOTTOM_PAD_PT;
export const FIGMA_SUPPORT_CHAT_HEADER_ICON_GAP_PT = 10;
export const FIGMA_SUPPORT_CHAT_HEADER_BACK_TO_ROW_GAP_PT = FIGMA_CART_HEADER_TITLE_AFTER_BACK_GAP_PT;
export const FIGMA_SUPPORT_CHAT_HEADER_TITLE_SIZE_PT = FIGMA_CART_HEADER_TITLE_SIZE_PT;
export const FIGMA_SUPPORT_CHAT_HEADER_TITLE_LINE_PT = FIGMA_CART_HEADER_TITLE_LINE_PT;
export const FIGMA_SUPPORT_CHAT_HEADER_TITLE_TO_NAME_GAP_PT = FIGMA_CART_HEADER_SUBTITLE_AFTER_TITLE_GAP_PT;
export const FIGMA_SUPPORT_CHAT_HEADER_NAME_SIZE_PT = FIGMA_CART_HEADER_SUBTITLE_SIZE_PT;
export const FIGMA_SUPPORT_CHAT_HEADER_NAME_LINE_PT = FIGMA_CART_HEADER_SUBTITLE_LINE_PT;

/**
 * Coffee Streak Program (101:13435): locked chrome + 120×113.164 stat tiles under subtitle.
 * Band height is bottom-anchored like Purchase History — extra grows downward so back/title
 * stay at FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT (~12.93pt from band top).
 */
export const FIGMA_COFFEE_STREAK_STATS_TOP_PT =
  FIGMA_CART_HEADER_BACK_TOP_FROM_BAND_PT +
  FIGMA_CART_HEADER_BACK_ROW_H_PT +
  FIGMA_CART_HEADER_CHROME_STACK_PT +
  FIGMA_CART_HEADER_STATS_AFTER_TITLE_GAP_PT;
export const FIGMA_COFFEE_STREAK_STAT_CARD_H_PT = 113.164;
/** Full green band height in the same pt space as HEADER_BAND_PT (152). */
export const FIGMA_COFFEE_STREAK_HEADER_BAND_PT =
  FIGMA_COFFEE_STREAK_STATS_TOP_PT +
  FIGMA_COFFEE_STREAK_STAT_CARD_H_PT +
  FIGMA_CART_HEADER_BOTTOM_PAD_PT;
/** Extra band height passed to AppScreenHeader — do not multiply by HEADER_BAND_SCALE again. */
export const FIGMA_COFFEE_STREAK_HEADER_EXTRA_BAND_PT =
  FIGMA_COFFEE_STREAK_HEADER_BAND_PT - HEADER_BAND_PT;

/**
 * Margin & Profit modal — title + subtitle only (no search).
 * Chrome is bottom-anchored via AppScreenHeader `justifyContent: flex-end`.
 */
export const FIGMA_MARGIN_HEADER_BAND_PT = 160;
export const FIGMA_MARGIN_HEADER_EXTRA_BAND_PT = FIGMA_MARGIN_HEADER_BAND_PT - HEADER_BAND_PT;
export const FIGMA_MARGIN_HEADER_BOTTOM_GAP_PT = FIGMA_CART_HEADER_BOTTOM_PAD_PT;
