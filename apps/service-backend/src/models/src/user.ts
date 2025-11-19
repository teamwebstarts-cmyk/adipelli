import { Connection, Model, Schema, Types } from "mongoose";

// ---- Enums ----
export enum UserRole {
  OWNER = "owner",
  CUSTOMER = "customer",
  WAREHOUSE = "warehouse",
  MANUFACTURER = "manufacturer",
  ADMIN = "admin",
}

// ---- Interfaces ----
export interface IUser<T = Types.ObjectId> {
  _id: T;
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
    documents?: T[];
  };
  preferences?: Map<string, string>;
  createdAt?: Date;
  updatedAt?: Date;
}

// ---- Schema Definition ----
const AddressSchema = new Schema(
  {
    street: { type: String },
    city: { type: String },
    state: { type: String },
    zip: { type: String },
    geo: {
      type: {
        type: String,
        default: "Point",
      },
      coordinates: [Number],
    },
  },
  { _id: false }
);

const ProfileSchema = new Schema(
  {
    address: { type: AddressSchema },
    gstNumber: { type: String },
    documents: [{ type: Schema.Types.ObjectId, ref: "Media" }],
  },
  { _id: false }
);

const AuthSchema = new Schema(
  {
    passwordHash: { type: String },
    googleId: { type: String, index: true, sparse: true },
    verified: { type: Boolean, default: false },
  },
  { _id: false }
);

const UserSchema: Schema<IUser> = new Schema<IUser>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    role: {
      type: String,
      enum: Object.values(UserRole),
      required: true,
      index: true,
    },
    email: { type: String, lowercase: true, index: true, sparse: true },
    phone: { type: String, index: true, sparse: true },
    name: { type: String },
    auth: { type: AuthSchema, required: true },
    profile: { type: ProfileSchema },
    preferences: { type: Map, of: String },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// ---- Indexes ----
UserSchema.index({ "profile.address.geo": "2dsphere" });
UserSchema.index({ role: 1, email: 1 }, { unique: false });

// ---- Exported Model Factory ----
export const user = (connection: Connection): Model<IUser> =>
  connection.model<IUser>("User", UserSchema);
