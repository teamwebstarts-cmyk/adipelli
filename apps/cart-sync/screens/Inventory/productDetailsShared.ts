/** Figma Webstart product detail nodes */
export const PRODUCT_DETAIL_FIGMA_NODES = {
  screen: '335:1120',
  priceProfitCard: '335:1391',
  storeReadCard: '336:1416',
  specialOfferCard: '336:1421',
  stockHistory: '338:1463',
} as const;

export const PRODUCT_DETAIL_CONFIG_CARD_BORDER = 'rgba(8,59,48,0.16)';

export const PRODUCT_DETAIL_BLOCK_SHADOW_COLOR = '#083B30';
export const PRODUCT_DETAIL_BLOCK_SHADOW_H_PT = 5;
/** Horizontal inset on each side so the 3D lip is narrower than the card (Figma). */
export const PRODUCT_DETAIL_BLOCK_SHADOW_INSET_PT = 10;

export function productDetailU(n: number, scale: number) {
  return (n * scale * 1000) / 1000;
}

/** Soft card shadow — Price & Profit, Store Read, Special Offer, stock tiles (Figma drop shadow). */
export function productDetailCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.43,
    shadowRadius: 45,
    elevation: 6,
  };
}

/** Input / textarea inset shadow (Figma field cards). */
export function productDetailFieldShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 45,
    elevation: 2,
  };
}
