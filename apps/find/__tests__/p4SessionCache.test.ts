/**
 * P4-3: sessionManager.hasActiveSession cache behavior
 */
describe("P4-3 sessionManager.hasActiveSession cache", () => {
  let session: typeof import("../services/sessionManager").session;
  let AsyncStorage: {
    setItem: (k: string, v: string) => Promise<void>;
    removeItem: (k: string) => Promise<void>;
  };
  let mockGetUser: jest.Mock;

  beforeEach(async () => {
    jest.resetModules();
    mockGetUser = jest.fn().mockResolvedValue({ _id: "user-1" });
    // This suite covers the *real* server-validation path, so mock mode must
    // be off. (Mock mode intentionally skips validation — see the dedicated
    // mockRouter tests for that behaviour.)
    jest.doMock("../mock/config", () => ({
      MOCK_ENABLED: false,
      // Shape must stay compatible with the fixtures that read it at import time.
      MOCK_USER: {
        _id: "mock-user-0001",
        email: "demo@fyngo.app",
        phone: "+15551234567",
        name: "Anurag",
        interests: [],
        rewardsCashbackByTier: { bronze: 0, silver: 0, gold: 0 },
        profile: { address: {} },
      },
      MOCK_TOKEN: "",
      MOCK_LOGIN_HINT: {},
      MOCK_HOME_COORDS: { lat: 0, lng: 0 },
      MOCK_LATENCY_MS: 0,
    }));
    jest.doMock("../services/user", () => ({
      User: jest.fn().mockImplementation(() => ({ get: mockGetUser })),
    }));
    jest.doMock("../services/session", () => ({
      Session: jest.fn().mockImplementation(() => ({
        add: jest.fn(),
        remove: jest.fn(),
      })),
    }));

    AsyncStorage = require("@react-native-async-storage/async-storage");
    ({ session } = require("../services/sessionManager"));
    session.clearSessionCache();
    await AsyncStorage.setItem(
      "authInfo",
      JSON.stringify({ token: "tok", user: { _id: "user-1" } }),
    );
  });

  it("reuses cached validation within 2s window", async () => {
    expect(await session.hasActiveSession()).toBe(true);
    expect(await session.hasActiveSession()).toBe(true);
    expect(mockGetUser).toHaveBeenCalledTimes(1);
  });

  it("bypasses cache when forceCheck is true", async () => {
    expect(await session.hasActiveSession()).toBe(true);
    expect(await session.hasActiveSession(true)).toBe(true);
    expect(mockGetUser).toHaveBeenCalledTimes(2);
  });

  it("returns false immediately when no local token", async () => {
    await AsyncStorage.removeItem("authInfo");
    session.clearSessionCache();
    expect(await session.hasActiveSession()).toBe(false);
    expect(mockGetUser).not.toHaveBeenCalled();
  });
});
