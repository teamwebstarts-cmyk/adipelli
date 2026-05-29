import type { ComponentType } from 'react';

/**
 * SVG icon registry — import SVGs downloaded from Figma MCP.
 * Never substitute Lucide/other icons unless you ask the user first.
 */

// import SignInEmailIcon from '../assets/icons/auth/email.svg';

export const FIGMA_ICONS = {
  // auth: {
  //   email: SignInEmailIcon,
  // },
} as const;

export type FigmaIconComponent = ComponentType<{
  width?: number | string;
  height?: number | string;
  fill?: string;
  color?: string;
}>;
