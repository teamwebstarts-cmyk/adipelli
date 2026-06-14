/**
 * DelayedSkeleton — render a skeleton only after `delay` ms of loading.
 *
 * The pattern is from renderlog / 72 Technologies / NN/g:
 *  - If data arrives before `delay` ms, never show the skeleton —
 *    that flash of skeleton is more disruptive than a brief spinner.
 *  - If data is still loading after `delay` ms, fade the skeleton in.
 *
 * Behavior:
 *  - When `isLoading` is true, start a `delay` ms timer.
 *  - When the timer fires AND `isLoading` is still true, render children.
 *  - When `isLoading` flips false, hide the skeleton.
 *  - On unmount, clear the timer.
 *
 * Props:
 *  - `isLoading`: when true, the skeleton is a candidate to show.
 *  - `delay`: ms to wait before showing the skeleton (default 300).
 *  - `children`: the actual skeleton UI to render.
 *  - `minDisplayMs`: optional minimum time to keep the skeleton
 *    visible once shown, to avoid a "skeleton flash" on the way out.
 *
 * Usage:
 *   <DelayedSkeleton isLoading={isLoading && !data} delay={300}>
 *     <HomeScreenSkeleton />
 *   </DelayedSkeleton>
 */

import { useEffect, useState, type ReactNode } from "react";

export interface DelayedSkeletonProps {
  isLoading: boolean;
  /** ms to wait before showing skeleton. Default 300. */
  delay?: number;
  /**
   * Once shown, hide only after this many ms have passed, even if
   * isLoading becomes false in the meantime. Prevents flash on
   * the way out. Default 200.
   */
  minDisplayMs?: number;
  children: ReactNode;
}

export function DelayedSkeleton({
  isLoading,
  delay = 300,
  minDisplayMs = 200,
  children,
}: DelayedSkeletonProps) {
  // showSkeleton = "should I render the skeleton right now?"
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [shownAt, setShownAt] = useState<number | null>(null);

  useEffect(() => {
    if (!isLoading) {
      // If we just started showing, wait the minimum display time
      // before hiding to avoid a flash.
      if (showSkeleton && shownAt !== null) {
        const elapsed = Date.now() - shownAt;
        const wait = Math.max(0, minDisplayMs - elapsed);
        const t = setTimeout(() => {
          setShowSkeleton(false);
          setShownAt(null);
        }, wait);
        return () => clearTimeout(t);
      }
      setShowSkeleton(false);
      setShownAt(null);
      return;
    }

    // isLoading === true
    if (showSkeleton) return; // already shown

    const t = setTimeout(() => {
      setShowSkeleton(true);
      setShownAt(Date.now());
    }, delay);
    return () => clearTimeout(t);
  }, [isLoading, delay, minDisplayMs, showSkeleton, shownAt]);

  if (!showSkeleton) return null;
  return <>{children}</>;
}
