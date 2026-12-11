/**
 * `/reviews/*` endpoints.
 */

import { MOCK_STORES } from "../data/catalog";
import { MOCK_USER } from "../config";
import { matchId, ok, type MockHandler, type MockRequest } from "../router";

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

type Review = {
  _id: string;
  storeId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment?: string;
  createdAt: string;
  updatedAt: string;
};

const REVIEW_AUTHORS = [
  { name: "Jordan Smith", avatar: "https://i.pravatar.cc/120?img=12" },
  { name: "Priya Patel", avatar: "https://i.pravatar.cc/120?img=45" },
  { name: "Sam Okafor", avatar: "https://i.pravatar.cc/120?img=33" },
  { name: "Alex Morgan", avatar: "https://i.pravatar.cc/120?img=8" },
  { name: "Chloe Barnes", avatar: "https://i.pravatar.cc/120?img=26" },
];

const REVIEW_TEXTS = [
  "Great little store — always clean and the staff are friendly.",
  "Good prices and everything I needed was in stock.",
  "Quick checkout and the deals here are genuinely worth it.",
  "Decent selection, though it can get busy at lunchtime.",
  "My go-to for late-night snacks. Never had an issue.",
  "Friendly team, fast service, and the coffee is surprisingly good.",
];

/** Deterministic reviews per store so the star breakdown is stable. */
function reviewsForStore(storeId: string, count = 6): Review[] {
  const storeIndex = Math.max(
    0,
    MOCK_STORES.findIndex((store) => store._id === storeId),
  );

  return Array.from({ length: count }, (_, index) => {
    const author = REVIEW_AUTHORS[(storeIndex + index) % REVIEW_AUTHORS.length];
    return {
      _id: `mock-review-${storeId}-${index}`,
      storeId,
      userId: `mock-reviewer-${index}`,
      userName: author.name,
      userAvatar: author.avatar,
      rating: 5 - (index % 3),
      comment: REVIEW_TEXTS[(storeIndex + index) % REVIEW_TEXTS.length],
      createdAt: isoDaysAgo(index * 3 + 1),
      updatedAt: isoDaysAgo(index * 3 + 1),
    };
  });
}

/** Aggregate the star distribution the review screen draws. */
function ratingBreakdown(reviews: Review[]) {
  const buckets = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<number, number>;
  for (const review of reviews) {
    buckets[Math.round(review.rating)] = (buckets[Math.round(review.rating)] ?? 0) + 1;
  }
  const total = reviews.length || 1;
  return [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: buckets[star] ?? 0,
    percent: Math.round(((buckets[star] ?? 0) / total) * 100),
  }));
}

export const mockReviewHandlers: MockHandler[] = [
  // GET /reviews?storeId=...
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "reviews") return null;
    const storeId = String(request.params.storeId ?? MOCK_STORES[0]._id);
    const reviews = reviewsForStore(storeId);
    const average = reviews.reduce((sum, row) => sum + row.rating, 0) / (reviews.length || 1);

    return ok({
      reviews,
      total: reviews.length,
      average: Number(average.toFixed(1)),
      breakdown: ratingBreakdown(reviews),
    });
  },

  // POST /reviews  → create
  (request: MockRequest) => {
    if (request.method !== "post" || request.path !== "reviews") return null;
    const body = (request.body ?? {}) as {
      storeId?: string;
      rating?: number;
      comment?: string;
    };
    return ok({
      _id: `mock-review-${Date.now()}`,
      storeId: String(body.storeId ?? MOCK_STORES[0]._id),
      userId: MOCK_USER._id,
      userName: MOCK_USER.name,
      rating: Number(body.rating ?? 5),
      comment: body.comment,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  },

  // PATCH /reviews/:id
  (request: MockRequest) => {
    if (request.method !== "patch") return null;
    const reviewId = matchId(request.path, "reviews");
    if (!reviewId) return null;
    const body = (request.body ?? {}) as { rating?: number; comment?: string };
    return ok({
      _id: reviewId,
      storeId: MOCK_STORES[0]._id,
      userId: MOCK_USER._id,
      userName: MOCK_USER.name,
      rating: Number(body.rating ?? 5),
      comment: body.comment,
      createdAt: isoDaysAgo(1),
      updatedAt: new Date().toISOString(),
    });
  },

  // DELETE /reviews/:id
  (request: MockRequest) => {
    if (request.method !== "delete") return null;
    const reviewId = matchId(request.path, "reviews");
    if (!reviewId) return null;
    return ok({ message: "Review deleted" });
  },
];
