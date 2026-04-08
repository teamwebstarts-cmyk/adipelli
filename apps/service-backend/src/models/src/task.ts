import { Connection, Model, Schema, Types } from "mongoose";
import {
  ITask,
  TASK_CATEGORIES,
  TASK_BADGES,
  TASK_PROGRESS_METRICS,
  TASK_PROGRESS_WINDOWS,
  TASK_REWARD_TYPES,
  TASK_LEVELS,
} from "@adipeli/shared-types/src/task";

type _Task = ITask<Types.ObjectId>;

const TaskSchema = new Schema<_Task>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    heading: { type: String, required: true, trim: true },
    subHeading: { type: String, trim: true },
    reward: { type: String, required: true, trim: true },
    expiresAt: { type: Date, required: true, index: true },
    description: { type: String, required: true },
    storeTypeTags: { type: [String], default: [] },
    inStoreOnly: { type: Boolean, default: false },
    image: { type: String },
    category: {
      type: String,
      enum: [...TASK_CATEGORIES],
      required: true,
      index: true,
    },
    badge: {
      type: String,
      enum: [...TASK_BADGES],
      required: false,
    },
    receiptRequired: { type: Boolean, default: false },
    rewardType: {
      type: String,
      enum: [...TASK_REWARD_TYPES],
      default: "non_cashback",
    },
    rewardCashbackAmount: { type: Number, default: 0 },
    automation: {
      metric: { type: String, enum: [...TASK_PROGRESS_METRICS] },
      target: { type: Number },
      window: { type: String, enum: [...TASK_PROGRESS_WINDOWS] },
      rewardTier: { type: String, enum: [...TASK_LEVELS] },
      repeatable: { type: Boolean, default: false },
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

TaskSchema.index({ category: 1, expiresAt: -1 });

export const task = (connection: Connection): Model<_Task> =>
  connection.model<_Task>("Task", TaskSchema);
