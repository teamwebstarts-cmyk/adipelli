import { applyCoffeeScan, StreakState } from "../utils/streakProgress";

function setFakeNow(iso: string): Date {
  const date = new Date(iso);
  jest.setSystemTime(date);
  return date;
}

function advanceFakeDays(days: number): Date {
  const nowMs = Date.now();
  const next = new Date(nowMs + days * 24 * 60 * 60 * 1000);
  jest.setSystemTime(next);
  return next;
}

describe("Coffee streak with mocked system time", () => {
  let state: StreakState;

  beforeEach(() => {
    jest.useFakeTimers();
    setFakeNow("2026-04-01T09:00:00.000Z");

    state = {
      currentStreak: 0,
      lastScanDate: null,
      rewardUnlocked: false,
    };
  });

  afterEach(() => {
    // Explicit reset example between test cases.
    jest.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    jest.useRealTimers();
  });

  it("increments streak for seven consecutive days and unlocks reward on day seven", () => {
    const onRewardUnlocked = jest.fn();

    for (let day = 1; day <= 7; day += 1) {
      state = applyCoffeeScan(state, {
        now: new Date(),
        maxDays: 7,
        onRewardUnlocked,
      });

      expect(state.currentStreak).toBe(day);
      expect(state.rewardUnlocked).toBe(day === 7);

      if (day < 7) {
        expect(onRewardUnlocked).toHaveBeenCalledTimes(0);
        advanceFakeDays(1);
      }
    }

    expect(onRewardUnlocked).toHaveBeenCalledTimes(1);
  });

  it("does not increment twice on the same day", () => {
    state = applyCoffeeScan(state, { now: new Date() });
    state = applyCoffeeScan(state, { now: new Date() });

    expect(state.currentStreak).toBe(1);
    expect(state.rewardUnlocked).toBe(false);
  });

  it("resets streak when one day is missed", () => {
    state = applyCoffeeScan(state, { now: new Date() }); // day 1
    advanceFakeDays(2); // skip one day
    state = applyCoffeeScan(state, { now: new Date() });

    expect(state.currentStreak).toBe(1);
    expect(state.rewardUnlocked).toBe(false);
  });
});
