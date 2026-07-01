// ---- Enums ----
export enum UserRole {
  OWNER = "owner",
  CUSTOMER = "customer",
  WAREHOUSE = "warehouse",
  MANUFACTURER = "manufacturer",
  ADMIN = "admin",
  STORE_MANAGER = "store_manager",
}

// Define an enum for authentication types
export enum AuthType {
  local = 'local',
  google = 'google',
}
// ---- Interfaces ----
export interface IUser<_Id = string> {
  _id: _Id;
  role: UserRole;
  /** Unique code per user with role prefix (e.g. own12344, cus3923403) */
  userCode?: string;
  email?: string;
  phone?: string;
  name?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  authType: AuthType;
  local?: { password: string };
  /** Stable Google account subject (sub claim). */
  googleSubject?: string;
  gmailRefreshToken?: string;
  history?: _Id[];
  profile?: {
    address?: {
      street?: string;
      city?: string;
      state?: string;
      zip?: string;
      geo?: {
        type?: string;
        coordinates?: number[];
      };
    };
    gstNumber?: string;
    documents?: _Id[];
  };
  preferences?: Map<string, string>;
  age?: number;
  interests?: string[];
  onboardingCompleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  recentLocations?: IRecentLocation[];
  pushToken?: string;
  pushTokenPlatform?: "ios" | "android" | "web";
  pushTokenDeviceId?: string;
  pushTokenUpdatedAt?: Date;
  /** True after the user has seen the inventory tour guide at least once */
  inventoryTourViewed?: boolean;
  /** ID of the admin user who created this user */
  createdBy?: _Id;
  /** Temporary plain password (only for admin-created users, shown once) */
  tempPassword?: string;
  /** Customer rewards cashback balance per tier (updated from receipt scan, etc.) */
  rewardsCashbackByTier?: {
    bronze?: number;
    silver?: number;
    gold?: number;
  };
  /**
   * Bronze tier only: daily counters for “batch” cashback (0.8% once/day when 10 receipts or $200 spend hit).
   * UTC calendar day (dayKey).
   */
  rewardsBronzeDailyProgress?: {
    dayKey: string;
    receiptCount: number;
    totalSpending: number;
    /** After true, no more bronze cashback until next day */
    bronzePayoutIssued: boolean;
  };
  rewardsSilverDailyProgress?: {
    dayKey: string;
    receiptCount: number;
    totalSpending: number;
    payoutIssued: boolean;
  };
  rewardsGoldDailyProgress?: {
    dayKey: string;
    receiptCount: number;
    totalSpending: number;
    payoutIssued: boolean;
  };
  /** IANA timezone string from user's device */
  timezone?: string;
  /** Cumulative coin balance earned via Promotional Products only. Surfaced additively on the home coin badge. */
  promoCoins?: number;
  /** Cumulative coin balance earned via Refer & Earn. Surfaced additively on the home coin badge. */
  referralCoins?: number;
  /** Lifetime coins redeemed via withdrawal. */
  coinsRedeemed?: number;
  /** Coins locked while a withdrawal is pending. */
  coinsRedemptionPending?: number;
}

export interface IRecentLocation {
  id: string; // Unique ID for the location entry
  type: "Home" | "Work" | "Other";
  address: string;
  lat: number;
  lng: number;
  label?: string;
  timestamp?: Date;
}