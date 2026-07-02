import {
  buildHeroHeadline,
  buildJourneyDays,
  resolveJourneyMaxDays,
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

  it("shows scan subtitle when day is ready", () => {
    const { buildHeroSubtitle } = require("../screens/CoffeeStreak/coffeeStreakAdapter");
    expect(
      buildHeroSubtitle(
        baseStreak({
          currentStreak: 0,
          completedDays: [],
          canScanToday: true,
        })
      )
    ).toContain("coffee or tea");
  });

  it("shows short done-today subtitle after scan", () => {
    const { buildHeroSubtitle } = require("../screens/CoffeeStreak/coffeeStreakAdapter");
    expect(
      buildHeroSubtitle(
        baseStreak({
          currentStreak: 1,
          completedDays: [1],
          canScanToday: false,
        })
      )
    ).toBe("Come back tomorrow to continue your streak.");
  });

  it("does not mark next day as today when scan already done", () => {
    const days = buildJourneyDays(
      baseStreak({
        currentStreak: 1,
        completedDays: [1],
        canScanToday: false,
      }),
    );
    expect(days).toHaveLength(7);
    expect(days.find((d) => d.day === 1)?.status).toBe("complete");
    expect(days.find((d) => d.day === 2)?.status).toBe("upcoming");
    expect(days.find((d) => d.day === 7)?.status).toBe("reward");
    expect(days.filter((d) => d.status === "today")).toHaveLength(0);
  });

  it("renders all 7 journey steps when backend still sends maxDays=1", () => {
    const streak = baseStreak({ maxDays: 1, requiredScans: 6, completedDays: [] });
    expect(resolveJourneyMaxDays(streak)).toBe(7);
    const days = buildJourneyDays(streak);
    expect(days).toHaveLength(7);
    expect(days.filter((d) => d.status === "reward" || d.status === "rewardReady")).toHaveLength(1);
    expect(days.find((d) => d.day === 7)?.status).toBe("reward");
    expect(days.filter((d) => d.status === "upcoming")).toHaveLength(5);
    expect(days.find((d) => d.day === 1)?.status).toBe("today");
  });

  it("returns to day 1 after the store redeems the reward", () => {
    const { isRewardReady } = require("../screens/CoffeeStreak/coffeeStreakAdapter");
    const streak = baseStreak({
      status: "redeemed",
      currentStreak: 0,
      completedDays: [],
      canScanToday: true,
      rewardCode: null,
    });
    expect(isRewardReady(streak)).toBe(false);
    expect(buildHeroHeadline(streak)).toBe("Day 1 is ready");
  });

  it("shows expired reward copy", () => {
    const { buildHeroSubtitle } = require("../screens/CoffeeStreak/coffeeStreakAdapter");
    expect(
      buildHeroHeadline(baseStreak({ status: "expired", currentStreak: 0, canScanToday: true }))
    ).toBe("Reward expired");
    expect(
      buildHeroSubtitle(baseStreak({ status: "expired", currentStreak: 0, canScanToday: true }))
    ).toMatch(/expired/i);
  });

  it("shows free coffee claimed in history", () => {
    const { buildHistoryItems } = require("../screens/CoffeeStreak/coffeeStreakAdapter");
    const items = buildHistoryItems([
      {
        _id: "claim-1",
        validationStatus: "reward_claimed",
        receiptDate: "2026-07-02",
        createdAt: "2026-07-02T12:00:00.000Z",
      },
    ] as any);
    expect(items[0]?.type).toBe("claimed");
    expect(items[0]?.dayLabel).toBe("Free coffee claimed");
    expect(items[0]?.amount).toBe("Free");
  });

  it("injects claim row from status when history API omitted it", () => {
    const { buildHistoryItems } = require("../screens/CoffeeStreak/coffeeStreakAdapter");
    const items = buildHistoryItems(
      [
        {
          _id: "scan-1",
          validationStatus: "valid",
          receiptDate: "2026-07-02",
          dayNumber: 1,
          totalAmount: 4.5,
          createdAt: "2026-07-02T10:00:00.000Z",
        },
      ] as any,
      {
        lastRedeemedAt: "2026-07-02T15:00:00.000Z",
        storeId: "store-abc",
      },
    );
    expect(items.some((i) => i.type === "claimed")).toBe(true);
  });
});
