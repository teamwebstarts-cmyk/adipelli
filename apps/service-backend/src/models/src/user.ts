import { Connection, Model, Schema, Types } from "mongoose";
import { IUser, UserRole, AuthType } from "@adipeli/shared-types/src/user"

// MongoDB-specific type
type _User = IUser<Types.ObjectId>;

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
  }
);

const ProfileSchema = new Schema({
  address: { type: AddressSchema },
  gstNumber: { type: String },
  documents: [{ type: Schema.Types.ObjectId, ref: "Media" }],
});

const LocalSchema = new Schema(
  {
    password: { type: String, required: true },
  },
  { _id: false } // Disables the automatic creation of _id for subdocuments
);

const UserSchema = new Schema(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    authType: {
      type: String,
      enum: Object.values(AuthType),
      default: AuthType.local,
      required: true,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      required: true,
      index: true,
    },
    userCode: { type: String, unique: true, sparse: true, index: true },
    email: { type: String, lowercase: true, index: true, sparse: true },
    phone: { type: String, index: true, sparse: true },
    name: { type: String },
    emailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    local: { type: LocalSchema, select: false },
    googleSubject: { type: String, select: false, sparse: true, index: true },
    gmailRefreshToken: { type: String, select: false },
    profile: { type: ProfileSchema },
    preferences: { type: Map, of: String },
    age: { type: Number },
    interests: [{ type: String }],
    onboardingCompleted: { type: Boolean, default: false },
    history: [{ type: Schema.Types.ObjectId, ref: "History" }],
    recentLocations: [{
      id: { type: String, required: true },
      type: { type: String, enum: ["Home", "Work", "Other"], default: "Other" },
      address: { type: String, required: true },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      label: { type: String },
      timestamp: { type: Date, default: Date.now }
    }],
    pushToken: { type: String, index: true, sparse: true },
    pushTokenPlatform: { type: String, enum: ["ios", "android", "web"], sparse: true },
    pushTokenDeviceId: { type: String, sparse: true },
    pushTokenUpdatedAt: { type: Date },
    inventoryTourViewed: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", index: true },
    tempPassword: { type: String, select: false }, // Temporary plain password for admin-created users
    rewardsCashbackByTier: {
      type: {
        bronze: { type: Number },
        silver: { type: Number },
        gold: { type: Number },
      },
      default: {},
    },
    rewardsBronzeDailyProgress: {
      type: {
        dayKey: { type: String },
        receiptCount: { type: Number, default: 0 },
        totalSpending: { type: Number, default: 0 },
        bronzePayoutIssued: { type: Boolean, default: false },
      },
      default: undefined,
    },
    rewardsSilverDailyProgress: {
      type: {
        dayKey: { type: String },
        receiptCount: { type: Number, default: 0 },
        totalSpending: { type: Number, default: 0 },
        payoutIssued: { type: Boolean, default: false },
      },
      default: undefined,
    },
    rewardsGoldDailyProgress: {
      type: {
        dayKey: { type: String },
        receiptCount: { type: Number, default: 0 },
        totalSpending: { type: Number, default: 0 },
        payoutIssued: { type: Boolean, default: false },
      },
      default: undefined,
    },
    timezone: { type: String },
    // Cumulative coin balance earned via Promotional Products. Surfaced additively on the home coin badge.
    promoCoins: { type: Number, default: 0, index: true },
    // Cumulative coin balance earned via Refer & Earn. Surfaced additively on the home coin badge.
    referralCoins: { type: Number, default: 0 },
    /** Lifetime coins redeemed via PayPal withdrawal (deducted from badge). */
    coinsRedeemed: { type: Number, default: 0 },
    /** Coins locked while a withdrawal is pending. */
    coinsRedemptionPending: { type: Number, default: 0 },

    // Referral Program
    referralProfile: {
      referralCode: { type: String, unique: true, sparse: true, index: true },
      referralLink: { type: String },
      totalReferrals: { type: Number, default: 0 },
      successfulReferrals: { type: Number, default: 0 },
      totalEarned: { type: Number, default: 0 },
      referredBy: { type: String }, // Code of the user who referred this user
      referredByUserId: { type: String },
      joinedViaReferral: { type: Boolean, default: false },
      welcomeBonusCredited: { type: Boolean, default: false },
    },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// ---- Indexes ----
UserSchema.index({ "profile.address.geo": "2dsphere" });
UserSchema.index({ role: 1, email: 1 }, { unique: false });
UserSchema.index({ "referralProfile.referralCode": 1 }, { unique: true, sparse: true });

// ---- Exported Model Factory ----
export const user = (connection: Connection): Model<_User> =>
  connection.model<_User>("User", UserSchema);
