// packages/shared-types/src/review.ts

// ---- Interfaces ----
export interface IReview<_Id = string> {
  _id: _Id;
  storeId: _Id; // Reference to Store
  userId: _Id; // Reference to User
  rating: number; // 1-5 stars
  comment?: string; // Optional review text
  createdAt?: Date;
  updatedAt?: Date;
}

// Populated review with user details
export interface IReviewPopulated<_Id = string> extends Omit<IReview<_Id>, 'userId'> {
  user?: {
    _id: _Id;
    name?: string;
    email?: string;
  };
}

// Review statistics for a store
export interface IReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: {
    [key: number]: number; // { 5: 10, 4: 5, 3: 2, 2: 1, 1: 0 }
  };
}

