import React from 'react';

import FlashScreenLogoSvg from '../../assets/images/flash screeen/flash screee n logo.svg';

const FIGMA_MARK_W = 242;
const FIGMA_MARK_H = 157;

export function CartSyncMarkSvg({ width }: { width: number }) {
  const height = (width * FIGMA_MARK_H) / FIGMA_MARK_W;

  return (
    <FlashScreenLogoSvg
      accessibilityLabel="CartSync"
      width={width}
      height={height}
    />
  );
}

/** @deprecated Use CartSyncMarkSvg */
export const LinkStoresMarkSvg = CartSyncMarkSvg;

export { FIGMA_MARK_H, FIGMA_MARK_W };
