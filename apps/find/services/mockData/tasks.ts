/**
 * Mock tasks — 20+ available reward tasks. Each task has a title,
 * description, reward, progress state, and a deadline.
 */

import { daysFromNow, newId } from "./helpers";

export interface MockTask {
  id: string;
  _id: string;
  title: string;
  description: string;
  reward: number;
  type: "receipt_count" | "spend_amount" | "streak_days" | "referral_count" | "review_count";
  progress: number;
  target: number;
  expiresAt: string;
  icon: string;
  completed: boolean;
  progressPercent: number;
}

const TASK_DEFS: Array<Omit<MockTask, "_id" | "id" | "progressPercent">> = [
  { title: "Scan 5 receipts this week", description: "Earn 100 bonus coins when you scan 5 receipts in 7 days.", reward: 100, type: "receipt_count", progress: 3, target: 5, expiresAt: daysFromNow(5), icon: "🧾", completed: false },
  { title: "Spend $200 this month", description: "Earn 200 bonus coins when you hit $200 in monthly spend.", reward: 200, type: "spend_amount", progress: 142, target: 200, expiresAt: daysFromNow(20), icon: "💵", completed: false },
  { title: "Complete a 7-day coffee streak", description: "Earn 500 bonus coins for a 7-day streak at any partner cafe.", reward: 500, type: "streak_days", progress: 5, target: 7, expiresAt: daysFromNow(14), icon: "☕", completed: false },
  { title: "Refer 3 friends", description: "Earn 250 bonus coins when 3 friends sign up with your code.", reward: 250, type: "referral_count", progress: 1, target: 3, expiresAt: daysFromNow(30), icon: "👥", completed: false },
  { title: "Write 5 reviews", description: "Earn 75 bonus coins when you write 5 reviews on stores you've visited.", reward: 75, type: "review_count", progress: 2, target: 5, expiresAt: daysFromNow(15), icon: "⭐", completed: false },
  { title: "Scan 10 receipts this month", description: "Earn 150 bonus coins for scanning 10 receipts in 30 days.", reward: 150, type: "receipt_count", progress: 6, target: 10, expiresAt: daysFromNow(22), icon: "🧾", completed: false },
  { title: "Spend $50 at gas stations", description: "Earn 75 bonus coins for $50 in gas station spend this month.", reward: 75, type: "spend_amount", progress: 18, target: 50, expiresAt: daysFromNow(20), icon: "⛽", completed: false },
  { title: "Visit 3 new stores", description: "Earn 100 coins for your first scan at 3 new stores.", reward: 100, type: "receipt_count", progress: 1, target: 3, expiresAt: daysFromNow(25), icon: "🆕", completed: false },
  { title: "Save 5 smart baskets", description: "Earn 50 coins when you save 5 smart baskets.", reward: 50, type: "receipt_count", progress: 2, target: 5, expiresAt: daysFromNow(30), icon: "🧺", completed: false },
  { title: "Try 2 new promo products", description: "Earn 200 coins for trying 2 different promo products.", reward: 200, type: "receipt_count", progress: 0, target: 2, expiresAt: daysFromNow(18), icon: "🎁", completed: false },
  { title: "Hit Gold tier", description: "Earn 1000 coins when you reach Gold rewards tier.", reward: 1000, type: "spend_amount", progress: 248, target: 500, expiresAt: daysFromNow(60), icon: "🏆", completed: false },
  { title: "Write a review with photos", description: "Earn 25 coins for a review that includes at least one photo.", reward: 25, type: "review_count", progress: 0, target: 1, expiresAt: daysFromNow(30), icon: "📸", completed: false },
  { title: "Daily login bonus (Day 1)", description: "Earn 5 coins for opening the app today.", reward: 5, type: "receipt_count", progress: 1, target: 1, expiresAt: daysFromNow(1), icon: "🌅", completed: true },
  { title: "Scan your first receipt", description: "Welcome to Fyngo! Earn 50 coins for your first receipt scan.", reward: 50, type: "receipt_count", progress: 1, target: 1, expiresAt: daysFromNow(60), icon: "🎉", completed: true },
  { title: "Complete your profile", description: "Earn 25 coins for completing your user profile.", reward: 25, type: "receipt_count", progress: 1, target: 1, expiresAt: daysFromNow(60), icon: "✅", completed: true },
  { title: "Spend $100 at coffee shops", description: "Earn 150 bonus coins for $100 in cafe spend this month.", reward: 150, type: "spend_amount", progress: 38, target: 100, expiresAt: daysFromNow(20), icon: "☕", completed: false },
  { title: "Complete a 14-day coffee streak", description: "Earn 1500 bonus coins for a 14-day streak at any partner cafe.", reward: 1500, type: "streak_days", progress: 5, target: 14, expiresAt: daysFromNow(45), icon: "☕", completed: false },
  { title: "Refer 10 friends", description: "Earn 1000 bonus coins for referring 10 friends.", reward: 1000, type: "referral_count", progress: 1, target: 10, expiresAt: daysFromNow(60), icon: "👥", completed: false },
  { title: "Write 25 reviews", description: "Earn 250 bonus coins for writing 25 reviews.", reward: 250, type: "review_count", progress: 2, target: 25, expiresAt: daysFromNow(60), icon: "⭐", completed: false },
  { title: "Scan receipts at 5 different stores", description: "Earn 200 coins for scanning receipts at 5 different stores.", reward: 200, type: "receipt_count", progress: 3, target: 5, expiresAt: daysFromNow(28), icon: "🧾", completed: false },
];

export const MOCK_TASKS: MockTask[] = TASK_DEFS.map((t) => {
  const id = newId("task_");
  return {
    id,
    _id: id,
    ...t,
    progressPercent: Math.min(100, Math.round((t.progress / t.target) * 100)),
  };
});
