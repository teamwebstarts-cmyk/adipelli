/**
 * Green header band height for screens that use the 428×193-style raster.
 * `StoreDashboardScreen` uses its own tall hero — do not import this there.
 */
export const HEADER_BAND_PT = 152;

/** Original Figma band height — used only to scale dependent layouts (e.g. Inventory). */
export const HEADER_BAND_BASE_PT = 193;

export const HEADER_BAND_SCALE = HEADER_BAND_PT / HEADER_BAND_BASE_PT;

/**
 * Search field height in Figma (Inventory 101:2484, Self Cart 101:11066) at 428pt frame width.
 * Scales with `screenWidth / 428` only — not multiplied by `HEADER_BAND_SCALE` (that squash is for the raster band).
 */
export const FIGMA_SEARCH_FIELD_H_PT = 55;

/**
 * Padding from bottom of search to bottom of green header, in pre-`u()` pt.
 * Figma: 262 − 181.93 − 55 ≈ 25.07 below search in the 262pt-tall band; scale with
 * `HEADER_BAND_SCALE` like 262 / 181.93 so the gap matches the squashed raster.
 */
export const FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT =
  (262 - 181.93 - FIGMA_SEARCH_FIELD_H_PT) * HEADER_BAND_SCALE;

/**
 * Shopping Cart (101:6127): green band 285pt; stat cards end at 179.23+85 — gap to band bottom.
 */
export const FIGMA_SHOP_CART_HEADER_BAND_PT = 285;
const FIGMA_SHOP_CART_STATS_TOP_PT = 179.23;
const FIGMA_SHOP_CART_STAT_CARD_H_PT = 85;
export const FIGMA_SHOP_CART_HEADER_BOTTOM_GAP_PT =
  (FIGMA_SHOP_CART_HEADER_BAND_PT - FIGMA_SHOP_CART_STATS_TOP_PT - FIGMA_SHOP_CART_STAT_CARD_H_PT) *
  HEADER_BAND_SCALE;

/**
 * Checkout Summary (101:6850): taller band (green block h 310) and three mini stat cards h 113.164.
 * Keeps the same bottom-gap convention as shopping cart (scaled with HEADER_BAND_SCALE).
 */
export const FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT = 310;
const FIGMA_CHECKOUT_SUMMARY_STATS_TOP_PT = 178.42;
export const FIGMA_CHECKOUT_SUMMARY_STAT_CARD_H_PT = 113.164;
export const FIGMA_CHECKOUT_SUMMARY_HEADER_BOTTOM_GAP_PT =
  (FIGMA_CHECKOUT_SUMMARY_HEADER_BAND_PT -
    FIGMA_CHECKOUT_SUMMARY_STATS_TOP_PT -
    FIGMA_CHECKOUT_SUMMARY_STAT_CARD_H_PT) *
  HEADER_BAND_SCALE;

/**
 * Receipt Scan (101:12668): shorter green band 192pt; title + subtitle only.
 */
export const FIGMA_RECEIPT_SCAN_HEADER_BAND_PT = 192;
/** Space from subtitle to accent strip — scaled like other headers. */
export const FIGMA_RECEIPT_SCAN_HEADER_BOTTOM_GAP_PT = 24 * HEADER_BAND_SCALE;

/**
 * Small inset from `headerInner` left padding so the chevron doesn’t hug the edge.
 */
export const HEADER_BACK_MARGIN_LEFT_PT = 4;

/**
 * Legacy body offsets were `u(figmaY - (193 + 4), sx)` — always use **193** here, not the
 * current shorter band, so first body section keeps the same gap under the progress bar.
 */
export const HEADER_PROGRESS_ANCHOR_PT = HEADER_BAND_BASE_PT + 4;
