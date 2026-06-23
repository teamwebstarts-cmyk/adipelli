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
