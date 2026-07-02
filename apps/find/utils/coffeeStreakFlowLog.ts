import { logger } from './logger';

const TAG = '[CoffeeStreak:Flow]';

/** Dev / env structured logs for tracing scan → streak → reward. */
export function logCoffeeStreakFlow(
  step: string,
  data?: Record<string, unknown>,
): void {
  const enabled =
    (typeof __DEV__ !== 'undefined' && __DEV__) ||
    process.env.EXPO_PUBLIC_COFFEE_STREAK_FLOW_LOG === '1';
  if (!enabled) return;
  if (data && Object.keys(data).length > 0) {
    logger.info(TAG, step, data);
  } else {
    logger.info(TAG, step);
  }
}
