/**
 * Unit tests for the bundled Coffee Streak mock data. We do not exercise
 * the real StreakService class here because the flag is read at module
 * load time and Jest would need env injection; the mock helper itself
 * is what the service delegates to, so this covers the full surface
 * of the data we ship.
 */

import {
  MOCK_STREAK_STORE_IDS,
  getMockHistory,
  getMockScanResponse,
  getMockStatus,
  isMockStreakStore,
} from "../services/streakServiceMock";

describe("streakServiceMock", () => {
  it("recognises the three documented mock store ids", () => {
    expect(isMockStreakStore(MOCK_STREAK_STORE_IDS.active)).toBe(true);
    expect(isMockStreakStore(MOCK_STREAK_STORE_IDS.completed)).toBe(true);
    expect(isMockStreakStore(MOCK_STREAK_STORE_IDS.nonPartner)).toBe(true);
    expect(isMockStreakStore("anything-else")).toBe(false);
    expect(isMockStreakStore(undefined)).toBe(false);
  });

  it("returns an active streak (day 3 of 7) for the active store", () => {
    const status = getMockStatus(MOCK_STREAK_STORE_IDS.active);
    expect(status.streak.currentStreak).toBe(3);
    expect(status.streak.completedDays).toEqual([1, 2, 3]);
    expect(status.streak.status).toBe("active");
    expect(status.streak.canScanToday).toBe(true);
    expect(status.streak.rewardCode).toBeNull();
    expect(status.store.isStreakPartner).toBe(true);
  });

  it("returns a completed streak with reward code for the completed store", () => {
    const status = getMockStatus(MOCK_STREAK_STORE_IDS.completed);
    expect(status.streak.status).toBe("completed");
    expect(status.streak.completedDays).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(status.streak.rewardCode).toBe("COFFEE-FREE-7K2P");
    expect(status.streak.canScanToday).toBe(false);
  });

  it("returns a non-partner payload for the non-partner store", () => {
    const status = getMockStatus(MOCK_STREAK_STORE_IDS.nonPartner);
    expect(status.store.isStreakPartner).toBe(false);
    expect(status.streak.completedDays).toEqual([]);
    expect(status.streak.currentStreak).toBe(0);
  });

  it("returns rich history with valid + rejected entries for the active store", () => {
    const { history } = getMockHistory(MOCK_STREAK_STORE_IDS.active);
    expect(history.length).toBeGreaterThanOrEqual(3);
    const valid = history.filter((h) => h.validationStatus === "valid");
    const rejected = history.filter((h) => h.validationStatus === "rejected");
    expect(valid.length).toBeGreaterThan(0);
    expect(rejected.length).toBeGreaterThan(0);
    expect(rejected[0]?.rejectionReason).toBeDefined();
  });

  it("returns the full 7-day history for the completed store", () => {
    const { history } = getMockHistory(MOCK_STREAK_STORE_IDS.completed);
    const valid = history.filter((h) => h.validationStatus === "valid");
    expect(valid.length).toBe(7);
  });

  it("returns an empty history for the non-partner store", () => {
    const { history } = getMockHistory(MOCK_STREAK_STORE_IDS.nonPartner);
    expect(history).toEqual([]);
  });

  it("mocks a successful scan that advances the streak for the active store", async () => {
    const res = await getMockScanResponse(MOCK_STREAK_STORE_IDS.active, {
      uri: "file:///tmp/fake.jpg",
      name: "fake.jpg",
      type: "image/jpeg",
    });
    expect(res.success).toBe(true);
    expect(res.streakCompleted).toBe(false);
    expect(res.dayNumber).toBe(4);
  });

  it("mocks a streak-completed scan for the completed store", async () => {
    const res = await getMockScanResponse(MOCK_STREAK_STORE_IDS.completed, {
      uri: "file:///tmp/fake.jpg",
    });
    expect(res.success).toBe(true);
    expect(res.streakCompleted).toBe(true);
  });

  it("mocks a rejection for the non-partner store", async () => {
    const res = await getMockScanResponse(MOCK_STREAK_STORE_IDS.nonPartner, {
      uri: "file:///tmp/fake.jpg",
    });
    expect(res.success).toBe(false);
    expect(res.rejectionReason).toBe("STORE_MISMATCH");
  });
});
