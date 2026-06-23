/**
 * P4-11, P4-17, P4-19, P4-20 — final audit gap smoke tests
 */
import { resolveSafeInitialRoute } from "../navigation/resolveInitialRoute";
import {
  coordsCacheKey,
  isLatestRequest,
  shouldFetchForCoords,
} from "../utils/refreshRace";

describe("P4-11 App auth initial route", () => {
  it("keeps explicit post-login routes like AgeVerification", () => {
    expect(resolveSafeInitialRoute("AgeVerification", true)).toBe("AgeVerification");
    expect(resolveSafeInitialRoute("", true)).toBe("AppTabs");
    expect(resolveSafeInitialRoute("", false)).toBe("Onboarding");
  });
});

describe("P4-19 Favorites coords dedup", () => {
  it("skips duplicate coords and refetches when coords change", () => {
    const key = coordsCacheKey(12.9716, 77.5946);
    expect(shouldFetchForCoords(key, 12.9716, 77.5946)).toBe(false);
    expect(shouldFetchForCoords(key, 12.972, 77.595)).toBe(true);
    expect(shouldFetchForCoords(null, 12.9716, 77.5946)).toBe(true);
  });
});

describe("P4-20 Rewards stale refresh guard", () => {
  it("discards responses from superseded refresh ids", () => {
    expect(isLatestRequest(1, 2)).toBe(false);
    expect(isLatestRequest(2, 2)).toBe(true);
  });
});

describe("P4-17 apiConfig parallel no-token invalidation", () => {
  it("runs guarded work once for parallel callers", async () => {
    const { runOnceNoTokenInvalidation } = require("../services/apiConfig");
    let runs = 0;
    let resolveDelay!: () => void;
    const delay = new Promise<void>((r) => {
      resolveDelay = r;
    });
    const work = async () => {
      runs += 1;
      await delay;
    };

    const first = runOnceNoTokenInvalidation(work);
    const second = runOnceNoTokenInvalidation(work);
    resolveDelay();
    await Promise.all([first, second]);

    expect(runs).toBe(1);
  });
});
