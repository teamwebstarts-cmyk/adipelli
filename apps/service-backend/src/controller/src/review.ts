import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IReview, IReviewPopulated, IReviewStats } from "@adipeli/shared-types/src/review";

const router = express.Router();

// Helper function to calculate and update store rating
const updateStoreRating = async (req: Request, storeId: any) => {
  const Review = (req as any).models.review;
  const Store = (req as any).models.store;

  // Calculate rating statistics
  const reviews = await Review.find({ storeId }).lean();
  const totalReviews = reviews.length;
  
  if (totalReviews === 0) {
    await Store.findByIdAndUpdate(storeId, {
      $set: { rating: { avg: 0, count: 0 } }
    });
    return;
  }

  const sum = reviews.reduce((acc: number, r: any) => acc + (r.rating || 0), 0);
  const averageRating = sum / totalReviews;

  // Calculate rating distribution
  const distribution: { [key: number]: number } = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r: any) => {
    const rating = Math.round(r.rating);
    if (rating >= 1 && rating <= 5) {
      distribution[rating] = (distribution[rating] || 0) + 1;
    }
  });

  // Update store rating
  await Store.findByIdAndUpdate(storeId, {
    $set: {
      rating: {
        avg: Math.round(averageRating * 10) / 10, // Round to 1 decimal
        count: totalReviews
      }
    }
  });
};

// Create a new review
const create = async (req: Request) => {
  const { storeId, rating, comment } = req.body;
  const user = (req as any).user;
  
  if (!user || !user._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }

  if (!storeId) {
    throw new Exception("Store ID is required", Exception.Type.InvalidParam);
  }

  if (!rating || rating < 1 || rating > 5) {
    throw new Exception("Rating must be between 1 and 5", Exception.Type.InvalidParam);
  }

  const Review = (req as any).models.review;
  const Store = (req as any).models.store;

  // Verify store exists
  const store = await Store.findById(storeId);
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }

  // Check if user already reviewed this store
  const existingReview = await Review.findOne({ userId: user._id, storeId });
  if (existingReview) {
    throw new Exception("You have already reviewed this store. You can update your existing review.", Exception.Type.InvalidParam);
  }

  // Create review
  const review = new Review({
    storeId,
    userId: user._id,
    rating: Math.round(rating), // Ensure integer rating
    comment: comment?.trim() || undefined,
  });

  await review.save();

  // Update store rating
  await updateStoreRating(req, storeId);

  // Populate user info for response
  const populatedReview = await Review.findById(review._id)
    .populate("userId", "name email")
    .lean();

  return {
    ...populatedReview,
    user: populatedReview?.userId ? {
      _id: populatedReview.userId._id,
      name: populatedReview.userId.name,
      email: populatedReview.userId.email,
    } : undefined,
  };
};

// Update an existing review
const update = async (req: Request) => {
  const { reviewId } = req.params;
  const { rating, comment } = req.body;
  const user = (req as any).user;

  if (!user || !user._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }

  if (!rating || rating < 1 || rating > 5) {
    throw new Exception("Rating must be between 1 and 5", Exception.Type.InvalidParam);
  }

  const Review = (req as any).models.review;

  // Find review and verify ownership
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new Exception("Review not found", Exception.Type.NotFound);
  }

  if (review.userId.toString() !== user._id.toString()) {
    throw new Exception("You can only update your own reviews", Exception.Type.AuthFailed);
  }

  // Update review
  review.rating = Math.round(rating);
  review.comment = comment?.trim() || undefined;
  await review.save();

  // Update store rating
  await updateStoreRating(req, review.storeId);

  // Populate user info for response
  const populatedReview = await Review.findById(review._id)
    .populate("userId", "name email")
    .lean();

  return {
    ...populatedReview,
    user: populatedReview?.userId ? {
      _id: populatedReview.userId._id,
      name: populatedReview.userId.name,
      email: populatedReview.userId.email,
    } : undefined,
  };
};

// Delete a review
const remove = async (req: Request) => {
  const { reviewId } = req.params;
  const user = (req as any).user;

  if (!user || !user._id) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }

  const Review = (req as any).models.review;

  // Find review and verify ownership
  const review = await Review.findById(reviewId);
  if (!review) {
    throw new Exception("Review not found", Exception.Type.NotFound);
  }

  if (review.userId.toString() !== user._id.toString()) {
    throw new Exception("You can only delete your own reviews", Exception.Type.AuthFailed);
  }

  const storeId = review.storeId;
  await review.deleteOne();

  // Update store rating
  await updateStoreRating(req, storeId);

  return { message: "Review deleted successfully" };
};

// Get reviews for a store (with pagination)
const getByStore = async (req: Request) => {
  const { storeId } = req.params;
  console.log("get by stoer called")
  console.log("storeId", storeId);
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const Review = (req as any).models.review;

  const reviews = await Review.find({ storeId })
    .populate("userId", "name email")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const total = await Review.countDocuments({ storeId });

  return {
    reviews: reviews.map((r: any) => ({
      _id: r._id,
      storeId: r.storeId,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      user: r.userId ? {
        _id: r.userId._id,
        name: r.userId.name,
        email: r.userId.email,
      } : undefined,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get review statistics for a store
const getStats = async (req: Request) => {
  const { storeId } = req.params;

  const Review = (req as any).models.review;

  const reviews = await Review.find({ storeId }).lean();
  const totalReviews = reviews.length;

  if (totalReviews === 0) {
    return {
      averageRating: 0,
      totalReviews: 0,
      ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };
  }

  const sum = reviews.reduce((acc: number, r: any) => acc + (r.rating || 0), 0);
  const averageRating = Math.round((sum / totalReviews) * 10) / 10;

  const distribution: { [key: number]: number } = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r: any) => {
    const rating = Math.round(r.rating);
    if (rating >= 1 && rating <= 5) {
      distribution[rating] = (distribution[rating] || 0) + 1;
    }
  });

  return {
    averageRating,
    totalReviews,
    ratingDistribution: distribution,
  };
};

// Get user's review for a specific store
const getByUserAndStore = async (req: Request) => {
  const { storeId } = req.params;
  const user = (req as any).user;

  if (!user || !user._id) {
    return null; // Return null if not authenticated (not an error)
  }

  const Review = (req as any).models.review;

  const review = await Review.findOne({ userId: user._id, storeId })
    .populate("userId", "name email")
    .lean();

  if (!review) {
    return null;
  }

  return {
    _id: review._id,
    storeId: review.storeId,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
    user: review.userId ? {
      _id: review.userId._id,
      name: review.userId.name,
      email: review.userId.email,
    } : undefined,
  };
};

// Routes
router.post("/", json(create));
router.patch("/:reviewId", json(update));
router.delete("/:reviewId", json(remove));
router.get("/store/:storeId/user", json(getByUserAndStore));

// Export public routes separately for registration before auth middleware
export const publicRoutes = express.Router();
publicRoutes.get("/store/:storeId", json(getByStore));
publicRoutes.get("/store/:storeId/stats", json(getStats));

export { router };

