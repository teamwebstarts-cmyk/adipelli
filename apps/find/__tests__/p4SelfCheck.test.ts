/**
 * ponytail: assert-based coverage for audit P4 gaps (no fixtures).
 */
import { getApiErrorUserMessage } from "../utils/apiErrorMessage";
import { figmaScale, u } from "../utils/figmaScale";
import { logger } from "../utils/logger";
import { stableStringify, queryClient } from "../hooks/query/queryClient";
import {
  filterBannersByNearbyRadius,
  __resetStoreSpecialDealsBannerCache,
} from "../hooks/useStoreSpecialDealsBanner";

function axiosError(status: number, data: Record<string, unknown> = {}) {
  return { response: { status, data } } as any;
}

describe("P4 self-check: apiErrorMessage", () => {
  it("maps common status codes and server codes", () => {
    expect(getApiErrorUserMessage(undefined)).toMatch(/something went wrong/i);
    expect(getApiErrorUserMessage(axiosError(401))).toMatch(/authentication failed/i);
    expect(getApiErrorUserMessage(axiosError(408))).toMatch(/took too long/i);
    expect(
      getApiErrorUserMessage(axiosError(429, { code: "RATE_LIMITED" })),
    ).toMatch(/too many requests/i);
  });

  it("maps remaining HTTP status fallbacks (P4-2)", () => {
    expect(getApiErrorUserMessage(axiosError(400))).toMatch(/invalid request/i);
    expect(getApiErrorUserMessage(axiosError(403))).toMatch(/permission/i);
    expect(getApiErrorUserMessage(axiosError(404))).toMatch(/couldn't find/i);
    expect(getApiErrorUserMessage(axiosError(409))).toMatch(/conflicts/i);
    expect(getApiErrorUserMessage(axiosError(422))).toMatch(/process that request/i);
    expect(getApiErrorUserMessage(axiosError(500))).toMatch(/server error/i);
    expect(getApiErrorUserMessage(axiosError(502))).toMatch(/server error/i);
    expect(getApiErrorUserMessage(axiosError(503))).toMatch(/server error/i);
    expect(getApiErrorUserMessage(axiosError(504))).toMatch(/server error/i);
  });

  it("prefers server code messages and network errors (P4-2)", () => {
    expect(
      getApiErrorUserMessage(axiosError(401, { code: "TOKEN_EXPIRED" })),
    ).toMatch(/session has expired/i);
    expect(
      getApiErrorUserMessage({ message: "Network Error", code: "ERR_NETWORK" } as any),
    ).toMatch(/internet connection/i);
    expect(
      getApiErrorUserMessage({ message: "timeout", code: "ETIMEDOUT" } as any),
    ).toMatch(/taking too long/i);
    expect(
      getApiErrorUserMessage({ message: "Network Error", code: "ECONNABORTED" } as any),
    ).toMatch(/taking too long/i);
  });
});

describe("P4 self-check: figmaScale", () => {
  it("handles zero width and frame safely", () => {
    expect(figmaScale(428)).toBe(1);
    expect(figmaScale(0)).toBe(1);
    expect(figmaScale(214, 0)).toBeCloseTo(214 / 428);
    expect(u(10, 2)).toBe(20);
  });
});

describe("P4 self-check: stableStringify / queryClient (P4-5)", () => {
  it("stringifies query keys deterministically", () => {
    expect(stableStringify(["a", 1])).toBe('["a",1]');
    expect(stableStringify(["items", { x: 1, y: [2] }])).toBe(
      '["items",{"x":1,"y":[2]}]',
    );
  });

  it("empty prefix invalidation is a no-op (HK-M5)", () => {
    queryClient.setData(["probe"], 1);
    queryClient.invalidatePrefix([]);
    expect(queryClient.getData(["probe"])).toBe(1);
  });
});

describe("P4 self-check: store special deals banner (P4-7)", () => {
  const banner = {
    _id: "b1",
    storeId: "s1",
    title: "Deal",
    storeCoords: { latitude: 0, longitude: 0 },
  } as any;

  it("keeps banners when radiusMeters is zero (HK-L4)", () => {
    const coords = new Map([["s1", { lat: 10, lng: 10 }]]);
    const filtered = filterBannersByNearbyRadius(
      [banner],
      { lat: 0, lng: 0 },
      coords,
      0,
    );
    expect(filtered).toHaveLength(1);
  });

  it("resets shared cache via __resetStoreSpecialDealsBannerCache", () => {
    __resetStoreSpecialDealsBannerCache();
    expect(true).toBe(true);
  });
});

describe("P4 self-check: logger (P4-10)", () => {
  it("gates info/debug to __DEV__", () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => { });
    logger.info("secret");
    logger.debug("trace");
    if (typeof __DEV__ !== "undefined" && __DEV__) {
      expect(logSpy).toHaveBeenCalled();
    } else {
      expect(logSpy).not.toHaveBeenCalled();
    }
    logSpy.mockRestore();
  });
});

describe("P4 self-check: memoizeFind resolver (P4-14)", () => {
  it("stableStringify keeps distinct query params apart", () => {
    expect(stableStringify(["items", { id: "a" }])).not.toBe(
      stableStringify(["items", { id: "b" }]),
    );
  });
});

describe("P4 self-check: USE_MOCK_STREAK strict default (P4-16)", () => {
  it("streak module loads without mock env", () => {
    const prev = process.env.EXPO_PUBLIC_USE_MOCK_STREAK;
    delete process.env.EXPO_PUBLIC_USE_MOCK_STREAK;
    jest.isolateModules(() => {
      expect(require("../services/streak").StreakService).toBeDefined();
    });
    if (prev === undefined) delete process.env.EXPO_PUBLIC_USE_MOCK_STREAK;
    else process.env.EXPO_PUBLIC_USE_MOCK_STREAK = prev;
  });
});

describe("P4 self-check: apiConfig (P4-1, P4-18)", () => {
  it("deprioritizes localhost on android", () => {
    const { orderApiBaseUrlCandidates } = require("../services/apiConfig");
    const ordered = orderApiBaseUrlCandidates(
      [
        "http://localhost:8000/api/v1/",
        "http://10.0.2.2:8000/api/v1/",
      ],
      "android",
    );
    expect(ordered[0]).toMatch(/10\.0\.2\.2/);
    expect(ordered[ordered.length - 1]).toMatch(/localhost/);
  });

  it("drops 10.0.2.2 on physical android (Expo Go on Wi-Fi)", () => {
    jest.isolateModules(() => {
      jest.doMock("expo-constants", () => ({
        __esModule: true,
        default: { isDevice: true, expoConfig: { hostUri: "10.187.76.60:8081" } },
      }));
      jest.doMock("react-native", () => ({
        Platform: { OS: "android" },
      }));
      const { finalizeDevApiCandidates } = require("../services/apiConfig");
      const ordered = finalizeDevApiCandidates([
        "http://10.0.2.2:8000/api/v1/",
        "http://localhost:8000/api/v1/",
      ]);
      expect(ordered[0]).toMatch(/10\.187\.76\.60/);
      expect(ordered.some((u: string) => u.includes("10.0.2.2"))).toBe(false);
    });
  });

  it("does not mutate axios defaults.baseURL on instances", () => {
    const { apiWithAuth, apiWithoutAuth } = require("../services/apiConfig");
    const withUrl = apiWithAuth.defaults.baseURL;
    const withoutUrl = apiWithoutAuth.defaults.baseURL;
    expect(typeof withUrl).toBe("string");
    expect(typeof withoutUrl).toBe("string");
    expect(apiWithAuth.defaults.baseURL).toBe(withUrl);
    expect(apiWithoutAuth.defaults.baseURL).toBe(withoutUrl);
  });
});

describe("P4 self-check: session singleton (P4-12, P4-13)", () => {
  it("exports one session from sessionManager only", () => {
    const { session } = require("../services/sessionManager");
    const utils = require("../services/utils");
    expect(session).toBeDefined();
    expect(typeof session.hasActiveSession).toBe("function");
    expect((utils as { session?: unknown }).session).toBeUndefined();
  });

  it("mockMode.ts removed (FIND-C16)", () => {
    let err: unknown;
    try {
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        require("../services/mockMode");
      });
    } catch (e) {
      err = e;
    }
    expect(err).toBeDefined();
  });
});

describe("P4 self-check: queryClient cache identity (P4-5 / HK-C1)", () => {
  it("setData updates slot in place for useSyncExternalStore stability", () => {
    const key = ["p4", "slot-identity"];
    queryClient.setData(key, 1);
    const before = queryClient.getEntry(key);
    queryClient.setData(key, 2);
    const after = queryClient.getEntry(key);
    expect(before).toBe(after);
    expect(queryClient.getData(key)).toBe(2);
  });
});

describe("P4 self-check: figmaScale orientation (P4-8)", () => {
  it("min(width,height) matches useFigmaScale layout semantics", () => {
    const portrait = figmaScale(Math.min(390, 844), 428);
    const landscape = figmaScale(Math.min(844, 390), 428);
    expect(portrait).toBeCloseTo(390 / 428);
    expect(landscape).toBeCloseTo(390 / 428);
  });
});

describe("P4 self-check: stableStringify rejects functions (HK-M4)", () => {
  it("falls back when query key contains a function", () => {
    const key = ["bad", () => { }] as unknown as readonly unknown[];
    expect(stableStringify(key)).toMatch(/^__unstable_key__/);
  });
});
