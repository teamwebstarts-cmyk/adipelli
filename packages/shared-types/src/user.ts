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
  timezone?: string;
  streakStats?: {
    currentStreak: number;
    totalCyclesCompleted: number;
    lastStreakActivity: Date | null;
  };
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