import type { TaskProgressMetric, TaskProgressWindow } from "./task";

export const TASK_PROGRESS_STATUSES = [
  "not_started",
  "in_progress",
  "completed",
  "rewarded",
  "expired",
] as const;
export type TaskProgressStatus = (typeof TASK_PROGRESS_STATUSES)[number];

export interface ITaskProgress<_Id = string> {
  _id: _Id;
  userId: _Id;
  taskId: _Id;
  metric: TaskProgressMetric;
  window: TaskProgressWindow;
  windowKey: string;
  progressValue: number;
  progressTarget: number;
  progressPercent: number;
  status: TaskProgressStatus;
  rewardAmount?: number;
  completedAt?: Date | string;
  rewardAppliedAt?: Date | string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

