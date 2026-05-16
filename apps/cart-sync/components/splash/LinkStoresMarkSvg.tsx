import React from 'react';

import LinkStoresLogoSvg from '../../assets/images/onboarding/link stoe logo icons.svg';

const FIGMA_MARK_W = 242;
const FIGMA_MARK_H = 157;

export function LinkStoresMarkSvg({ width }: { width: number }) {
  const height = (width * FIGMA_MARK_H) / FIGMA_MARK_W;

  return (
    <LinkStoresLogoSvg
      accessibilityLabel="Link Stores"
      width={width}
      height={height}
    />
  );
}

export { FIGMA_MARK_H, FIGMA_MARK_W };
