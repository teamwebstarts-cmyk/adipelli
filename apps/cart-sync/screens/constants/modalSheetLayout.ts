import { useRef } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * Shared bottom-sheet layout with subtle edge breathing room on phone.
 * Small edge inset keeps a slim white gutter at left/right.
 */
export const MODAL_SHEET_EDGE_INSET_PT = 10;
export const MODAL_SHEET_MAX_WIDTH_PT = 428;
/** Horizontal padding inside the rounded sheet. */
export const MODAL_SHEET_INNER_PAD_PT = 12;

type LayoutSize = { width: number; height: number };

/**
 * While a modal is open, Android/iOS often shrink `useWindowDimensions().height`
 * when the keyboard appears. Feeding that into sheet maxHeight causes a layout
 * loop that dismisses the keyboard and makes typing stop. Snapshot size on open.
 */
export function useStableModalLayout(visible: boolean): LayoutSize {
  const live = useWindowDimensions();
  const snapshotRef = useRef<LayoutSize>(live);
  const wasVisibleRef = useRef(false);

  if (visible && !wasVisibleRef.current) {
    snapshotRef.current = { width: live.width, height: live.height };
  }
  wasVisibleRef.current = visible;

  return visible ? snapshotRef.current : live;
}

