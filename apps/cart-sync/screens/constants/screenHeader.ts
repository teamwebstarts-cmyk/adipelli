/**
 * Green header band height for screens that use the 428×193-style raster.
 */
export const HEADER_BAND_PT = 152;

/** Original Figma band height — used only to scale dependent layouts (e.g. Inventory). */
export const HEADER_BAND_BASE_PT = 193;

export const HEADER_BAND_SCALE = HEADER_BAND_PT / HEADER_BAND_BASE_PT;

export const FIGMA_SEARCH_FIELD_H_PT = 55;

export const FIGMA_INV_HEADER_SEARCH_BOTTOM_GAP_PT =
  (262 - 181.93 - FIGMA_SEARCH_FIELD_H_PT) * HEADER_BAND_SCALE;

/** Small inset from `headerInner` left padding so the chevron doesn’t hug the edge. */
export const HEADER_BACK_MARGIN_LEFT_PT = 4;
