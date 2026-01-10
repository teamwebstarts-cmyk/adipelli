import { useState, useEffect, useRef } from 'react';

interface UseSmoothLoaderOptions {
  /**
   * Minimum duration (in ms) the loader should be visible once shown
   * This prevents flickering when loaders appear/disappear quickly
   * Default: 300ms
   */
  minDisplayDuration?: number;
  /**
   * Delay (in ms) before showing the loader
   * This prevents showing loaders for very quick operations
   * Default: 150ms
   */
  showDelay?: number;
  /**
   * Whether to enable the smooth loader behavior
   * Default: true
   */
  enabled?: boolean;
}

/**
 * Hook to manage loader visibility with smooth transitions
 * Ensures loaders are visible for a minimum duration and have a small delay before showing
 * This prevents flickering and makes loaders appear smooth
 */
export function useSmoothLoader(
  isLoading: boolean,
  options: UseSmoothLoaderOptions = {}
): boolean {
  const {
    minDisplayDuration = 300,
    showDelay = 150,
    enabled = true,
  } = options;

  const [displayLoader, setDisplayLoader] = useState(false);
  const showTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isVisibleRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      // If disabled, just use the raw loading state
      setDisplayLoader(isLoading);
      isVisibleRef.current = isLoading;
      return;
    }

    if (isLoading) {
      // Clear any pending hide timeout since we're loading again
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = null;
      }

      // If loading, wait for showDelay before showing (only if not already visible)
      if (!isVisibleRef.current && !showTimeoutRef.current) {
        showTimeoutRef.current = setTimeout(() => {
          setDisplayLoader(true);
          isVisibleRef.current = true;
          showTimeoutRef.current = null;
        }, showDelay);
      } else if (isVisibleRef.current) {
        // Already visible, ensure it stays visible
        setDisplayLoader(true);
      }
    } else {
      // Clear any pending show timeout since we're not loading anymore
      if (showTimeoutRef.current) {
        clearTimeout(showTimeoutRef.current);
        showTimeoutRef.current = null;
      }

      // If not loading, ensure minimum display duration before hiding
      if (isVisibleRef.current) {
        // Clear any existing hide timeout
        if (hideTimeoutRef.current) {
          clearTimeout(hideTimeoutRef.current);
        }
        hideTimeoutRef.current = setTimeout(() => {
          setDisplayLoader(false);
          isVisibleRef.current = false;
          hideTimeoutRef.current = null;
        }, minDisplayDuration);
      } else {
        // If we never showed it, hide immediately
        setDisplayLoader(false);
        isVisibleRef.current = false;
      }
    }

    return () => {
      if (showTimeoutRef.current) {
        clearTimeout(showTimeoutRef.current);
        showTimeoutRef.current = null;
      }
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = null;
      }
    };
  }, [isLoading, minDisplayDuration, showDelay, enabled]);

  return displayLoader;
}

