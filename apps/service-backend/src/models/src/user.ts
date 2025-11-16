import { Connection, Model, Schema, Types } from "mongoose";

// Define an enum for authentication types
export enum AuthType {
  local = 'local',
  google = 'google',
  partner = 'partner',
  // Add more types as per requirement
}

export interface IUser<_Id = string> {
  _id: _Id;
  id: string;
  authType: AuthType;
  orgId: _Id; // Refers to Organization._id
  name: string;
  gmailRefreshToken: string;
  email: string;
  role: "intern" | "mentor" | "admin";
  local?: { password: string };
  isActive?: Boolean;
  profilePicture?: string;
  mappedOsUser?: string;
  
  // Attendance tracking fields
  lastLoginDate?: Date; // Last login date (YYYY-MM-DD)
  lastLoginTime?: Date; // Timestamp of last login
  totalAttendanceDays?: number; // Total days attended
}

// Define server-side type with ObjectId
type _User = IUser<Types.ObjectId>;

const LocalSchema = new Schema(
  {
    password: { type: String, required: true },
  },
  { _id: false } // Disables the automatic creation of _id for subdocuments
);

const UserSchema: Schema<_User> = new Schema<_User>(
  {
    authType: {
      type: String,
      enum: Object.values(AuthType),
      default: AuthType.local,
      required: true,
    },
    id: { type: String, required: true },
    orgId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true }, // Organization reference
    local: { type: LocalSchema, select: false },
    name: { type: String, required: true },
    gmailRefreshToken: { type: String, select: false },
    email: { type: String, required: true },
    role: {
      type: String,
      enum: ["intern", "mentor", "admin"],
      default: "intern",
      required: true,
    },
    isActive: { type: Boolean, default: true },
    profilePicture: { type: String },
    mappedOsUser: { type: String },
    
    // Attendance tracking fields
    lastLoginDate: { type: Date }, // Last login date (YYYY-MM-DD)
    lastLoginTime: { type: Date }, // Timestamp of last login
    totalAttendanceDays: { type: Number, default: 0 }, // Total days attended
   },
  { timestamps: true }
);

// Unique per (authType, orgId, id) 
UserSchema.index({ authType: 1, orgId: 1, id: 1 }, { unique: true });

// Ensure only one active user per email
UserSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { isActive: true },
  }
);

// Indexes for attendance tracking
UserSchema.index({ orgId: 1, lastLoginDate: 1 }); // For org-wide attendance reports
UserSchema.index({ orgId: 1, role: 1, lastLoginDate: 1 }); // For batch/role-based attendance
UserSchema.index({ lastLoginDate: 1, isActive: 1 }); // For daily attendance queries

export const user = (connection: Connection): Model<_User> =>
  connection.model<_User>("User", UserSchema);

