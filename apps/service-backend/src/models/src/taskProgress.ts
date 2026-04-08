import { Connection, Model, Schema, Types } from "mongoose";
import { ITaskProgress, TASK_PROGRESS_STATUSES } from "@adipeli/shared-types/src/taskProgress";
import { TASK_PROGRESS_METRICS, TASK_PROGRESS_WINDOWS } from "@adipeli/shared-types/src/task";

type _TaskProgress = ITaskProgress<Types.ObjectId>;

const TaskProgressSchema = new Schema<_TaskProgress>(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    taskId: { type: Schema.Types.ObjectId, ref: "Task", required: true, index: true },
    metric: { type: String, enum: [...TASK_PROGRESS_METRICS], required: true },
    window: { type: String, enum: [...TASK_PROGRESS_WINDOWS], required: true },
    windowKey: { type: String, required: true },
    progressValue: { type: Number, default: 0 },
    progressTarget: { type: Number, required: true },
    progressPercent: { type: Number, default: 0 },
    status: { type: String, enum: [...TASK_PROGRESS_STATUSES], default: "not_started", index: true },
    rewardAmount: { type: Number, default: 0 },
    completedAt: { type: Date },
    rewardAppliedAt: { type: Date },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } }
);

TaskProgressSchema.index({ userId: 1, taskId: 1, windowKey: 1 }, { unique: true });
TaskProgressSchema.index({ userId: 1, status: 1, updatedAt: -1 });

export const taskProgress = (connection: Connection): Model<_TaskProgress> =>
  connection.model<_TaskProgress>("TaskProgress", TaskProgressSchema);

