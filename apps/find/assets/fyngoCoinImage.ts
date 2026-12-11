/** Full-res Rewards & Offers gold coin — tier journey, modals, large displays. */
export const FYNGO_GOLD_COIN_IMAGE = require('./images/reword_and_offeres_image/gole_coins.png');

/** Pre-downscaled @1x/@2x/@3x badge raster (same artwork, smooth at ~24px). */
export const FYNGO_COIN_BADGE_IMAGE = require('./images/gold_coin_badge.png');

/** Badge / inline coin icon — alias for call sites that predate the split. */
export const FYNGO_COIN_IMAGE = FYNGO_COIN_BADGE_IMAGE;

/** Same display size as header coin badge (Figma 428 frame). */
export const FYNGO_COIN_DISPLAY = {
  width: 23.542,
  height: 24.659,
} as const;
