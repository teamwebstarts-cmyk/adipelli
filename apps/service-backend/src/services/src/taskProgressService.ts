import { Types } from "mongoose";
import { ITask, ITaskAutomationRule, TaskLevel, TaskProgressMetric, TaskProgressWindow } from "@adipeli/shared-types/src/task";
import { creditWallet } from "./walletService";

type Models = any;

function utcDayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function utcMonthKey(d: Date): string {
  return d.toISOString().slice(0, 7);
}

function windowKeyFor(window: TaskProgressWindow, now: Date, repeatable?: boolean): string {
  if (repeatable === false) return "lifetime";
  if (window === "daily_utc") return utcDayKey(now);
  if (window === "monthly_utc") return utcMonthKey(now);
  return "lifetime";
}

function parseCurrencyAmount(text?: string): number {
  if (!text) return 0;
  const m = text.match(/\$?\s*(\d+(\.\d{1,2})?)/);
  if (!m) return 0;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : 0;
}

function inferRule(task: ITask<any>): ITaskAutomationRule | null {
  if (task.automation?.metric && Number(task.automation.target) > 0) return task.automation;
  const body = `${task.heading || ""} ${task.subHeading || ""} ${task.description || ""}`.toLowerCase();
  const window: TaskProgressWindow =
    /month|monthly/.test(body) ? "monthly_utc" : /day|daily|today/.test(body) ? "daily_utc" : "lifetime";

  const streak = body.match(/(\d+)\s*[- ]?(day|days)\s*(coffee\s*)?streak/);
  if (streak) {
    return { metric: "streak_days", target: Number(streak[1]), window: "lifetime", repeatable: false };
  }

  const receipts = body.match(/(\d+)\s*receipts?/);
  if (receipts) {
    return { metric: "receipt_count", target: Number(receipts[1]), window, repeatable: window !== "lifetime" };
  }

  const spend = body.match(/spend\s*\$?\s*(\d+(\.\d{1,2})?)/);
  if (spend) {
    return { metric: "spend_amount", target: Number(spend[1]), window, repeatable: window !== "lifetime" };
  }

  return null;
}

async function metricValue(models: Models, userId: string, metric: TaskProgressMetric, window: TaskProgressWindow, now: Date): Promise<number> {
  if (metric === "streak_days") {
    const rec = await models.streakRecord.findOne({ userId: new Types.ObjectId(userId) }).sort({ updatedAt: -1 }).lean();
    return Number((rec as any)?.currentStreak) || 0;
  }

  const from =
    window === "daily_utc"
      ? new Date(`${utcDayKey(now)}T00:00:00.000Z`)
      : window === "monthly_utc"
        ? new Date(`${utcMonthKey(now)}-01T00:00:00.000Z`)
        : null;

  const q: any = {
    customerId: new Types.ObjectId(userId),
    notes: { $regex: /^Rewards receipt scan/ },
  };
  if (from) q.createdAt = { $gte: from, $lte: now };

  if (metric === "receipt_count") {
    return await models.purchase.countDocuments(q);
  }

  const agg = await models.purchase.aggregate([
    { $match: q },
    { $group: { _id: null, total: { $sum: "$totals.grandTotal" } } },
  ]);
  return Number(agg?.[0]?.total) || 0;
}

function pct(value: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.round((value / target) * 100));
}

export async function evaluateCustomerTasks(models: Models, userId: string, opts?: { now?: Date }) {
  const now = opts?.now || new Date();
  const Task = models.task;
  const TaskProgress = models.taskProgress;
  const User = models.user;

  // Evaluate progress for every task the admin has defined (including
  // already-expired ones) so the customer can see what was offered.
  // Expired tasks are reported with status "expired" so the UI can render
  // them with an "Expired" pill while still preventing further credit.
  const tasks = await Task.find({}).lean();
  const out: Array<{ taskId: string; progress: any }> = [];

  for (const task of tasks as any[]) {
    const expiresAt = task.expiresAt ? new Date(task.expiresAt) : null;
    const isExpired = expiresAt ? expiresAt.getTime() < now.getTime() : false;

    if (isExpired) {
      out.push({
        taskId: String(task._id),
        progress: {
          status: "expired",
          progressValue: 0,
          progressTarget: 0,
          progressPercent: 0,
          metric: null,
          windowKey: "n/a",
          rewardedCashback: 0,
        },
      });
      continue;
    }

    const rule = inferRule(task as ITask<any>);
    if (!rule) {
      out.push({
        taskId: String(task._id),
        progress: { status: "not_started", progressValue: 0, progressTarget: 0, progressPercent: 0, metric: null, windowKey: "n/a", rewardedCashback: 0 },
      });
      continue;
    }

    const key = windowKeyFor(rule.window, now, rule.repeatable);
    const value = await metricValue(models, userId, rule.metric, rule.window, now);
    const target = Number(rule.target) || 0;
    const percent = pct(value, target);
    const completed = target > 0 && value >= target;
    const rewardAmount = Number(task.rewardCashbackAmount) > 0 ? Number(task.rewardCashbackAmount) : parseCurrencyAmount(task.reward);
    const rewardTier: TaskLevel = (task.automation?.rewardTier || "bronze") as TaskLevel;

    const existing = await TaskProgress.findOne({
      userId: new Types.ObjectId(userId),
      taskId: task._id,
      windowKey: key,
    });

    const alreadyFulfilled = Boolean(existing?.rewardAppliedAt);
    const status = alreadyFulfilled
      ? "rewarded"
      : completed
        ? "completed"
        : value > 0
          ? "in_progress"
          : "not_started";

    const baseDoc = {
      metric: rule.metric,
      window: rule.window,
      windowKey: key,
      progressValue: value,
      progressTarget: target,
      progressPercent: percent,
      status,
      rewardAmount: rewardAmount > 0 ? rewardAmount : 0,
      ...(completed ? { completedAt: existing?.completedAt || now } : {}),
    };

    let doc = existing;
    if (!doc) {
      doc = await TaskProgress.create({
        userId: new Types.ObjectId(userId),
        taskId: task._id,
        ...baseDoc,
      });
    } else {
      Object.assign(doc, baseDoc);
      await doc.save();
    }

    // One-time fulfillment: cashback updates both rewards tier balance and wallet ledger/history.
    if (completed && !doc.rewardAppliedAt) {
      if (rewardAmount > 0) {
        await User.updateOne(
          { _id: new Types.ObjectId(userId) },
          { $inc: { [`rewardsCashbackByTier.${rewardTier}`]: rewardAmount } }
        );
        await creditWallet(
          models,
          userId,
          rewardAmount,
          "cashback",
          `Task cashback added: ${task.heading || "Task completion reward"}`,
          String(task._id),
          "task"
        );
      }
      doc.rewardAppliedAt = now;
      doc.status = "rewarded";
      await doc.save();
    }

    out.push({
      taskId: String(task._id),
      progress: {
        status: doc.status,
        progressValue: Number(doc.progressValue) || 0,
        progressTarget: Number(doc.progressTarget) || 0,
        progressPercent: Number(doc.progressPercent) || 0,
        metric: doc.metric,
        window: doc.window,
        windowKey: doc.windowKey,
        rewardedCashback: Number(doc.rewardAppliedAt ? doc.rewardAmount : 0) || 0,
      },
    });
  }

  return out;
}

