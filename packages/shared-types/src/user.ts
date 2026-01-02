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
  email: string;
  phone?: string;
  name?: string;
  emailVerified?: boolean;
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
  createdAt?: Date;
  updatedAt?: Date;
}