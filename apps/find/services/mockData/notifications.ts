/**
 * Mock notifications — 20+ items across deal / reward / streak /
 * referral / system categories with realistic copy and timestamps.
 */

import { MOCK_STORES } from "./stores";
import { minutesAgo, newId } from "./helpers";

export interface MockNotification {
  _id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  type: "deal" | "reward" | "streak" | "referral" | "system" | "transaction";
  icon?: string;
  deeplink?: string;
  userId?: string;
  channel?: string;
}

const TEMPLATES: Array<Omit<MockNotification, "_id" | "createdAt" | "read">> = [
  { title: "Free coffee in 2 days", body: "You're on a 5-day coffee streak at Blue Bottle! Keep it going to earn a free cup.", type: "streak", icon: "☕", deeplink: "fyngo://coffee-streak" },
  { title: "30% off at Trader Joe's", body: "Today only — get 30% off organic produce with code FRESH30.", type: "deal", icon: "🛒", deeplink: "fyngo://deal/trader-joes" },
  { title: "$5 added to your wallet", body: "Sarah Johnson joined Fyngo with your code. $5 bonus added to your wallet.", type: "referral", icon: "🎁", deeplink: "fyngo://wallet" },
  { title: "Welcome to Fyngo!", body: "Thanks for joining. Here's $5 in your wallet to get you started.", type: "system", icon: "👋", deeplink: "fyngo://home" },
  { title: "10¢ off at Shell", body: "We spotted a 10¢ drop in regular gas at Shell on Market St.", type: "deal", icon: "⛽", deeplink: "fyngo://deal/shell" },
  { title: "You earned 50 coins", body: "Receipt scan at Whole Foods earned you 50 cashback coins.", type: "reward", icon: "🪙", deeplink: "fyngo://rewards" },
  { title: "Smart Basket saved $12.40", body: "Your morning essentials basket would save $12.40 at Safeway vs. Whole Foods.", type: "deal", icon: "🧺", deeplink: "fyngo://smart-basket" },
  { title: "Cheese Pizza is 25% off", body: "Pepperoni Pizza is 25% off at Slice House until 8pm tonight.", type: "deal", icon: "🍕", deeplink: "fyngo://deal/slice-house" },
  { title: "Gold tier — 200 coins to go", body: "Spend $50 more this month to unlock Gold tier and earn 1.5x cashback.", type: "reward", icon: "🏆", deeplink: "fyngo://rewards" },
  { title: "Day 6 of coffee streak", body: "Don't break the chain! Visit a partner coffee shop today.", type: "streak", icon: "☕", deeplink: "fyngo://coffee-streak" },
  { title: "Marcus Lee signed up", body: "Marcus Lee used your code FRANK-2026. Reward pending first scan.", type: "referral", icon: "👤", deeplink: "fyngo://referral" },
  { title: "Withdraw sent", body: "$25.00 PayPal withdrawal sent to fr***@gmail.com. Usually arrives in 1-3 days.", type: "transaction", icon: "💸", deeplink: "fyngo://wallet" },
  { title: "Coca-Cola 2 for $4", body: "Mix and match Coke products at Safeway this week.", type: "deal", icon: "🥤", deeplink: "fyngo://deal/coke" },
  { title: "Receipt scanned successfully", body: "Your receipt at CVS was scanned for $14.82. You earned 12 coins.", type: "reward", icon: "🧾", deeplink: "fyngo://rewards" },
  { title: "Avocado Toast $2 off", body: "Avocado Toast at Réveille is $2 off until 11am.", type: "deal", icon: "🥑", deeplink: "fyngo://deal/reveille" },
  { title: "Streak partner added", body: "Souvla is now a coffee streak partner. Earn free coffee on a 7-day streak.", type: "streak", icon: "☕", deeplink: "fyngo://coffee-streak" },
  { title: "Your free coffee is ready!", body: "Visit any streak partner today to claim your 7-day reward.", type: "streak", icon: "🎉", deeplink: "fyngo://coffee-streak" },
  { title: "Top 10% of referrers this month", body: "You're in the top 10% of referrers this month! Keep sharing to stay there.", type: "referral", icon: "🌟", deeplink: "fyngo://referral" },
  { title: "Wallet update", body: "Your wallet balance is $42.85. Tap to withdraw.", type: "transaction", icon: "💰", deeplink: "fyngo://wallet" },
  { title: "Lay's chips — 20% off", body: "Lay's Classic Potato Chips 20% off at CVS Pharmacy.", type: "deal", icon: "🥔", deeplink: "fyngo://deal/cvs-lays" },
  { title: "Red Bull 20% off", body: "Red Bull 12oz cans are 20% off at your local 7-Eleven.", type: "deal", icon: "🔋", deeplink: "fyngo://deal/redbull" },
  { title: "Cheetos 12% off", body: "Cheetos Crunchy on sale for 12% off at Walgreens.", type: "deal", icon: "🌽", deeplink: "fyngo://deal/cheetos" },
  { title: "Smart Basket — back to school", body: "Save on back-to-school essentials with our pre-built Smart Basket.", type: "deal", icon: "🎒", deeplink: "fyngo://smart-basket" },
];

export const MOCK_NOTIFICATIONS: MockNotification[] = TEMPLATES.map((t, i) => ({
  _id: newId("notif_"),
  ...t,
  createdAt: minutesAgo(i * 23 + 5),
  read: i > 3, // first 4 unread
  channel: "inapp",
}));

export function getUnreadNotifications(): MockNotification[] {
  return MOCK_NOTIFICATIONS.filter((n) => !n.read);
}
