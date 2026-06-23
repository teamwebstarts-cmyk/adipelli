import React from "react";
import { render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import CoffeeStreakScreen from "../screens/CoffeeStreak";
import { streakService } from "../services";
import { session } from "../services/sessionManager";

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

jest.mock("../services/sessionManager", () => ({
  session: {
    getUser: jest.fn(),
    getToken: jest.fn(),
    onInvalidation: jest.fn(() => () => {}),
  },
}));

jest.mock("@/components/skeleton", () => ({
  CoffeeStreakSkeleton: () => null,
}));

jest.mock("expo-linear-gradient", () => ({
  LinearGradient: ({ children }: { children?: unknown }) => children ?? null,
}));

jest.mock(
  "@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg",
  () => "SvgMock",
);

jest.mock("@/screens/Profile/settingsFigmaUi", () => ({
  SettingsBackButton: () => null,
}));

jest.mock("@/screens/Auth/authFigmaUi", () => ({
  AuthCardBackground: () => null,
}));

const mockedStreakService = streakService as jest.Mocked<typeof streakService>;
const mockedSession = session as jest.Mocked<typeof session>;

function renderScreen() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
        frame: { x: 0, y: 0, width: 390, height: 844 },
      }}
    >
      <CoffeeStreakScreen />
    </SafeAreaProvider>,
  );
}

const baseStore = {
  _id: "store-123",
  name: "Cafe Test",
  photos: [],
  location: { type: "Point", coordinates: [0, 0] as [number, number] },
  isStreakPartner: true,
};

describe("CoffeeStreak screen (Fyngo UI) flow", () => {
  jest.setTimeout(15000);

  beforeEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
    mockedStreakService.getHistory.mockResolvedValue({ history: [] } as any);
    mockedSession.getUser.mockResolvedValue({ name: "Alex", _id: "u1" } as any);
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

    renderScreen();

    // Greeting is now time-of-day + real first name from session
    await waitFor(() => {
      expect(screen.getByText(/Good (Morning|Afternoon|Evening|Night), Alex!/)).toBeTruthy();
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

    renderScreen();

    await waitFor(() => {
      expect(screen.getByText("Overview")).toBeTruthy();
      expect(screen.getByText("History")).toBeTruthy();
      expect(screen.getByText("Guide")).toBeTruthy();
    }, { timeout: 8000 });
  });

  it("shows the reward-ready card when the cycle is completed", async () => {
    mockedStreakService.getStatus.mockResolvedValue({
      store: baseStore,
      streak: {
        currentStreak: 7,
        longestStreak: 7,
        totalCompletedCycles: 1,
        status: "completed",
        canScanToday: false,
        daysRemaining: 0,
        maxDays: 7,
        completedDays: [1, 2, 3, 4, 5, 6, 7],
        rewardCode: "COFFEE-FREE-1234",
        today: "2026-04-07",
      },
    } as any);

    renderScreen();

    await waitFor(() => {
      expect(screen.getByText("Your free coffee is ready")).toBeTruthy();
      expect(screen.getByText("COFFEE-FREE-1234")).toBeTruthy();
    }, { timeout: 8000 });
  });
});

