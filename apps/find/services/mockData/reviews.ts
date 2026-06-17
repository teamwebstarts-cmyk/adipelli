/**
 * Mock reviews — 30+ reviews distributed across the store list with
 * realistic ratings, comments, photos, and like counts. Shapes
 * mirror the `IReviewPopulated` / `IReviewStats` types in
 * `services/review.ts`.
 */

import { MOCK_STORES } from "./stores";
import { daysAgo, newId, randInt } from "./helpers";
import { picsum, userAvatar } from "./images";

const REVIEW_NAMES = [
  "Alex Rivera",
  "Bailey Chen",
  "Casey Johnson",
  "Dakota Williams",
  "Emerson Park",
  "Finley Garcia",
  "Gray Martin",
  "Harper Lee",
  "Indigo Patel",
  "Jordan Smith",
  "Kai Nguyen",
  "Logan Brown",
  "Morgan Davis",
  "Nico Foster",
  "Oakley Wilson",
  "Parker Singh",
  "Quinn Murphy",
  "River Thompson",
  "Sage Kim",
  "Taylor Hall",
  "Umar Khan",
  "Vega Lopez",
  "Wren Carter",
  "Xavier Wright",
  "Yuki Tanaka",
  "Zion Adams",
  "Avery Cooper",
  "Blake Edwards",
  "Cameron Rivera",
  "Drew Bennett",
];

const REVIEW_BODIES = [
  "Great spot — friendly staff and a quick service. Will be back!",
  "Solid coffee, clean store. A bit pricey but worth it on a Friday.",
  "My go-to place for lunch. The portions are generous and the staff remembers my order.",
  "Quality has slipped over the past few months. Used to be a 5-star place for me.",
  "Convenient location and reasonable prices. The mobile app makes it easy to check deals.",
  "Solid 4-star experience. Will return.",
  "Amazing espresso! Best in the neighborhood by far.",
  "The new menu items are great. Service was attentive and fast.",
  "Decent place, nothing special. Average prices.",
  "I love the atmosphere. Perfect for a quick coffee break.",
  "Always crowded on weekends but worth the wait. Their signature drink is excellent.",
  "Stopped by on a whim — ended up becoming a regular.",
  "The 25% off promo on the Fyngo app is what brought me in. Will be back for sure.",
  "Pretty good. The cashier was super friendly.",
  "Excellent service. The new seasonal drink is amazing.",
  "Surprisingly good for the price. Got a fresh sandwich in under 5 minutes.",
  "Clean store, quick checkout, friendly staff. Could use more seating.",
  "Decent coffee, good vibes, parking is a nightmare.",
  "The free coffee from the streak program is what keeps me coming back.",
  "Tried the rewards program and earned coins on my first visit. Great app integration.",
  "Tasty burrito, fair price, and they honored the app deal at checkout.",
  "Top-notch customer service. Had a small issue and they fixed it on the spot.",
  "Big thumbs up for the loyalty program. Already earned a free drink.",
  "Loved the seasonal pastry. Will be back next week.",
  "Average. Nothing stood out.",
  "Outstanding — the new cold foam is a game-changer.",
  "Loved the in-app deal. Saved a few dollars on my morning coffee.",
  "Quick service, good food, clean restrooms. Solid 4 stars.",
  "Friendly staff, good prices, and a rewards program that actually rewards you.",
  "Best coffee in the Mission, hands down. Worth the line.",
];

export interface MockReview {
  id: string;
  _id: string;
  storeId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  rating: number;
  comment: string;
  createdAt: string;
  photos: string[];
  likes: number;
}

export const MOCK_REVIEWS: MockReview[] = REVIEW_NAMES.flatMap((name, i) => {
  const store = MOCK_STORES[i % MOCK_STORES.length];
  if (!store) return [];
  const rating = ((i * 7) % 3) + 3; // 3..5
  return [
    {
      id: newId("rev_"),
      _id: newId("rev_"),
      storeId: store._id,
      userId: newId("user_"),
      userName: name,
      userAvatar: userAvatar(i, i % 2 === 0 ? "men" : "women"),
      rating,
      comment: REVIEW_BODIES[i],
      createdAt: daysAgo(i * 0.4 + 0.1),
      photos: i % 4 === 0 ? [picsum(`rev-${i}`, 600, 400)] : [],
      likes: randInt(0, 48),
    },
  ];
});

// Always make sure we have at least 30+ reviews total
while (MOCK_REVIEWS.length < 30) {
  const i = MOCK_REVIEWS.length;
  const store = MOCK_STORES[i % MOCK_STORES.length];
  if (!store) break;
  MOCK_REVIEWS.push({
    id: newId("rev_"),
    _id: newId("rev_"),
    storeId: store._id,
    userId: newId("user_"),
    userName: REVIEW_NAMES[i % REVIEW_NAMES.length],
    userAvatar: userAvatar(i, i % 2 === 0 ? "men" : "women"),
    rating: 4,
    comment: REVIEW_BODIES[i % REVIEW_BODIES.length],
    createdAt: daysAgo(i * 0.2),
    photos: [],
    likes: randInt(0, 24),
  });
}

export function getReviewsByStore(storeId: string) {
  return MOCK_REVIEWS.filter((r) => r.storeId === storeId);
}

export function getReviewStats(storeId: string) {
  const reviews = getReviewsByStore(storeId);
  const total = reviews.length;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  const avg = total > 0 ? +(sum / total).toFixed(1) : 0;
  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    breakdown[r.rating as 1 | 2 | 3 | 4 | 5] += 1;
  });
  return {
    averageRating: avg,
    totalReviews: total,
    breakdown,
  };
}
