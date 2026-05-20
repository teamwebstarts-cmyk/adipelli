/** Figma Webstart inventory horizontal list card (101:2578 / 101:2530). */

export const INV_LIST_CARD = {
  borderColor: '#f3f3f3',
  borderWidth: 1,
  /** Figma frame corner radius */
  radiusPt: 10,
  marginBottomPt: 10.7,
  thumbBorder: '#f8f8f8',
  actionBorder: '#e6e6e6',
} as const;

export function invListU(n: number, sx: number) {
  return (n * sx * 1000) / 1000;
}

/** Figma 101:2530 — single soft drop shadow (do not stack on swipe wrapper). */
export function invListCardShadow() {
  return {
    shadowColor: '#e9e9e9',
    shadowOffset: { width: 15, height: 20 },
    shadowOpacity: 0.62,
    shadowRadius: 45,
    elevation: 4,
  };
}

export function invListCardSurfaceStyle(sx: number) {
  const radius = invListU(INV_LIST_CARD.radiusPt, sx);
  return {
    backgroundColor: '#ffffff' as const,
    borderColor: INV_LIST_CARD.borderColor,
    borderWidth: INV_LIST_CARD.borderWidth,
    borderRadius: radius,
    marginBottom: invListU(INV_LIST_CARD.marginBottomPt, sx),
    overflow: 'hidden' as const,
    ...invListCardShadow(),
  };
}
