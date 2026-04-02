import { Connection, Model, Schema, Types } from "mongoose";
import { IReferral, REFERRAL_STATUSES } from "@adipeli/shared-types/src/referral";

type _Referral = IReferral<Types.ObjectId>;

const ReferralSchema = new Schema<_Referral>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    
    // Referrer info
    referrerId: { 
      type: Schema.Types.ObjectId, 
      ref: "User", 
      required: true,
      index: true,
    },
    referrerCode: { 
      type: String, 
      required: true, 
      index: true,
    },
    
    // Referred user info
    referredUserId: { 
      type: Schema.Types.ObjectId, 
      ref: "User",
      sparse: true,
      index: true,
    },
    referredUserName: { type: String },
    referredUserPhone: { type: String },
    
    // Status tracking
    status: {
      type: String,
      enum: [...REFERRAL_STATUSES],
      default: "pending",
      index: true,
    },
    
    // Reward info
    rewardAmount: { type: Number, default: 20 },
    referrerRewardCredited: { type: Boolean, default: false },
    referredRewardCredited: { type: Boolean, default: false },
    rewardCreditedAt: { type: Date },
    
    // Attribution
    source: { type: String },
    deviceInfo: { type: String },
    ipAddress: { type: String },
    
    // Fraud prevention
    flaggedForReview: { type: Boolean, default: false },
    reviewNotes: { type: String },
    
    // Key dates
    signedUpAt: { type: Date },
    firstScanAt: { type: Date },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

// Indexes for common queries
ReferralSchema.index({ referrerId: 1, status: 1 });
ReferralSchema.index({ referredUserId: 1 }, { sparse: true });
ReferralSchema.index({ referrerCode: 1, referredUserId: 1 });
ReferralSchema.index({ status: 1, createdAt: -1 });
ReferralSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 }); // TTL for old pending referrals

export const referral = (connection: Connection): Model<_Referral> =>
  connection.model<_Referral>("Referral", ReferralSchema);
