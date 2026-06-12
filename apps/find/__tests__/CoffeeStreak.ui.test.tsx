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

describe("CoffeeStreak screen (Fyngo UI) flow", () => {
  beforeEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
    mockedStreakService.getHistory.mockResolvedValue({ history: [] } as any);
  });

  it("renders the Fyngo journey and stats for an active streak", async () => {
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
      // Header (greeting has empty name when we don't pass one)
      expect(screen.getByText("Good Morning, !")).toBeTruthy();
    }, { timeout: 8000 });

    // Stat columns rendered
    expect(screen.getByText("Current Streak")).toBeTruthy();
    expect(screen.getByText("Best Streak")).toBeTruthy();
    expect(screen.getByText("Guide Rewards")).toBeTruthy();
    // Journey card title
    expect(screen.getByText("Your Streak Journey")).toBeTruthy();
    // Scan CTA exists
    expect(screen.getByLabelText("Scan receipt")).toBeTruthy();
  });

  it("renders the 3 tab bar (Overview, History, Guide)", async () => {
    mockedStreakService.getStatus.mockResolvedValue({
      store: baseStore,
      streak: {
        currentStreak: 1,
        longestStreak: 1,
        totalCompletedCycles: 0,
        status: "active",
        canScanToday: true,
        daysRemaining: 6,
        maxDays: 7,
        completedDays: [1],
        today: "2026-04-01",
      },
    } as any);

    render(<CoffeeStreakScreen />);

    await waitFor(() => {
      expect(screen.getByText("Overview")).toBeTruthy();
      expect(screen.getByText("History")).toBeTruthy();
      expect(screen.getByText("Guide")).toBeTruthy();
    }, { timeout: 8000 });
  });
});
