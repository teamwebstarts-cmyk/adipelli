/**
 * Pub/sub used by other modules (e.g. the Profile screen) to ask the
 * root App component to flash the brand splash screen before navigating.
 *
 * We keep this in its own tiny module so screens don't have to import
 * App.tsx directly (avoids any potential circular-dependency issues).
 */
type SplashListener = () => void;
const listeners = new Set<SplashListener>();

/**
 * Trigger the splash to flash. App.tsx is the only subscriber and will
 * show the splash for its configured minimum duration.
 */
export function showSplashScreen() {
  listeners.forEach((l) => {
    try {
      l();
    } catch (e) {
      // Don't let one bad listener break the others.
      // eslint-disable-next-line no-console
      console.warn("[splash] listener threw", e);
    }
  });
}

/** Subscribe a listener. Returns an unsubscribe function. */
export function subscribeSplashScreen(listener: SplashListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}