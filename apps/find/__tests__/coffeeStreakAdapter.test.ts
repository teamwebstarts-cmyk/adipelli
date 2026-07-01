import {
  buildHeroHeadline,
  buildJourneyDays,
} from "../screens/CoffeeStreak/coffeeStreakAdapter";
import type { StreakStatusResponse } from "../services/streak";

function baseStreak(
  overrides: Partial<StreakStatusResponse["streak"]> = {}
): StreakStatusResponse["streak"] {
  return {
    currentStreak: 0,
    longestStreak: 0,
    totalCompletedCycles: 0,
    status: "active",
    lastScanDate: null,
    rewardIssuedAt: null,
    rewardCode: null,
    canScanToday: true,
    daysRemaining: 6,
    maxDays: 7,
    requiredScans: 6,
    completedDays: [],
    today: "2026-07-01",
    ...overrides,
  };
}

describe("coffeeStreakAdapter", () => {
  it("shows tomorrow message after today's scan", () => {
    const headline = buildHeroHeadline(
      baseStreak({
        currentStreak: 1,
        completedDays: [1],
        canScanToday: false,
        lastScanDate: "2026-07-01",
      })
    );
    expect(headline).toBe("Day 1 complete");
  });

  it("does not mark next day as today when scan already done", () => {
    const days = buildJourneyDays(
      baseStreak({
        currentStreak: 1,
        completedDays: [1],
        canScanToday: false,
      }),
      7
    );
    expect(days.find((d) => d.day === 1)?.status).toBe("complete");
    expect(days.find((d) => d.day === 2)?.status).toBe("upcoming");
    expect(days.filter((d) => d.status === "today")).toHaveLength(0);
  });
});
