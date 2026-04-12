import React from "react";
import { render, screen, waitFor } from "@testing-library/react-native";
import CoffeeStreakScreen from "../screens/CoffeeStreak";
import { streakService } from "../services";

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockAddListener = jest.fn(() => jest.fn());

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    addListener: mockAddListener,
  }),
  useRoute: () => ({
    params: {
      storeId: "store-123",
      storeName: "Cafe Test",
    },
  }),
}));

jest.mock("react-native-barcode-svg", () => "Barcode");

jest.mock("../services", () => ({
  streakService: {
    getStatus: jest.fn(),
    getHistory: jest.fn(),
  },
}));

const mockedStreakService = streakService as jest.Mocked<typeof streakService>;

const baseStore = {
  _id: "store-123",
  name: "Cafe Test",
  photos: [],
  location: { type: "Point", coordinates: [0, 0] as [number, number] },
  isStreakPartner: true,
};

describe("CoffeeStreak screen UI flow", () => {
  beforeEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
    mockedStreakService.getHistory.mockResolvedValue({ history: [] } as any);
  });

  it(
    "shows reward barcode UI when streak is completed",
    async () => {
    mockedStreakService.getStatus.mockResolvedValue({
      store: baseStore,
      streak: {
        currentStreak: 2,
        longestStreak: 7,
        totalCompletedCycles: 1,
        status: "completed",
        lastScanDate: "2026-04-07",
        rewardIssuedAt: "2026-04-07T10:00:00.000Z",
        rewardCode: "ABC123XYZ789",
        canScanToday: false,
        daysRemaining: 0,
        maxDays: 7,
        completedDays: [1, 2, 3, 4, 5, 6, 7],
        today: "2026-04-07",
      },
    } as any);

    render(<CoffeeStreakScreen />);

    await waitFor(() => {
      expect(screen.getByText("Reward ready! ☕")).toBeTruthy();
    }, { timeout: 8000 });

    expect(screen.getByText("Your free coffee barcode")).toBeTruthy();
    expect(screen.getByText("ABC123XYZ789")).toBeTruthy();
    expect(screen.getByText("Reward Barcode Below")).toBeTruthy();
  },
    15000
  );

  it("does not render barcode card for active streak", async () => {
    mockedStreakService.getStatus.mockResolvedValue({
      store: baseStore,
      streak: {
        currentStreak: 3,
        longestStreak: 3,
        totalCompletedCycles: 0,
        status: "active",
        lastScanDate: "2026-04-03",
        rewardIssuedAt: null,
        rewardCode: null,
        canScanToday: true,
        daysRemaining: 4,
        maxDays: 7,
        completedDays: [1, 2, 3],
        today: "2026-04-04",
      },
    } as any);

    render(<CoffeeStreakScreen />);

    await waitFor(() => {
      expect(screen.getByText("Day 4 is ready")).toBeTruthy();
    }, { timeout: 8000 });

    expect(screen.queryByText("Your Free Coffee Barcode")).toBeNull();
    expect(screen.queryByText("Reward ready! ☕")).toBeNull();
    expect(screen.getByText("Scan Today's Receipt")).toBeTruthy();
  });
});
