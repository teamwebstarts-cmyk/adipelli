// ---- Enums ----
export enum UserRole {
  OWNER = "owner",
  CUSTOMER = "customer",
  WAREHOUSE = "warehouse",
  MANUFACTURER = "manufacturer",
  ADMIN = "admin",
}

// ---- Interfaces ----
export interface IUser<_Id = string> {
  _id: _Id;
  role: UserRole;
  email?: string;
  phone?: string;
  name?: string;
  auth: {
    passwordHash?: string;
    googleId?: string;
    verified: boolean;
  };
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