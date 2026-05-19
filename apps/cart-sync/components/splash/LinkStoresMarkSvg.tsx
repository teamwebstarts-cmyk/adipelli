import React from 'react';

import CartSyncLogoSvg from '../../assets/images/app logo icon/app favi or main icon cartsync.svg';

const FIGMA_MARK_W = 1024;
const FIGMA_MARK_H = 1024;

export function CartSyncMarkSvg({ width }: { width: number }) {
  const height = (width * FIGMA_MARK_H) / FIGMA_MARK_W;

  return (
    <CartSyncLogoSvg
      accessibilityLabel="CartSync"
      width={width}
      height={height}
    />
  );
}

/** @deprecated Use CartSyncMarkSvg */
export const LinkStoresMarkSvg = CartSyncMarkSvg;

export { FIGMA_MARK_H, FIGMA_MARK_W };
