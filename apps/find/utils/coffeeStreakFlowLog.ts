import { logger } from './logger';

const TAG = '[CoffeeStreak:Flow]';

/** Dev-only structured logs for tracing scan → streak → reward. */
export function logCoffeeStreakFlow(
  step: string,
  data?: Record<string, unknown>,
): void {
  if (typeof __DEV__ === 'undefined' || !__DEV__) return;
  if (data && Object.keys(data).length > 0) {
    logger.info(TAG, step, data);
  } else {
    logger.info(TAG, step);
  }
}
