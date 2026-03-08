import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { ICoupon, COUPON_STATUSES, COUPON_TYPES } from "@adipeli/shared-types/src/coupon";
import { UserRole } from "@adipeli/shared-types/src/user";
import QRCode from "qrcode";
import { sendCouponRevealedNotification, sendCouponRedeemedNotification } from "./helper/pushNotification";

const router = express.Router();
import { bucket, bucketName, uploadToGCS } from "../../config/storage";

// Helper to sign image URL if it's a GCS URL
const signImageUrl = async (url: string | undefined): Promise<string | undefined> => {
  if (!url) return undefined;

  // Check if it's a GCS URL
  if (typeof url !== 'string' || !url.includes('storage.googleapis.com')) return url;

  try {
    const parts = url.split(`${bucketName}/`);
    if (parts.length < 2) return url;

    const filename = parts[1].split('?')[0].split('#')[0];
    const [signedUrl] = await bucket.file(filename).getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + 60 * 60 * 1000, // 1 hour
    });

    return signedUrl;
  } catch (error) {
    console.error("Error signing URL:", error);
    return url; // Fallback to original
  }
};

const signCouponImage = async (coupon: any) => {
  if (!coupon) return coupon;

  const c = coupon.toObject ? coupon.toObject() : coupon;
  if (c.image) {
    c.image = await signImageUrl(c.image);
  }
  if (c.qrCode) {
    c.qrCode = await signImageUrl(c.qrCode);
  }
  return c;
};

/**
 * Generate QR code for coupon and upload to GCS
 * @param couponCode - The coupon code to encode in QR
 * @returns Public URL of uploaded QR code image
 */
const generateAndUploadQRCode = async (couponCode: string): Promise<string> => {
  try {
    // Generate QR code as PNG buffer
    const qrCodeBuffer = await QRCode.toBuffer(couponCode, {
      type: 'png',
      width: 400,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    // Create a mock multer file object for uploadToGCS
    const mockFile = {
      fieldname: 'qrcode',
      originalname: `coupon-${couponCode}-qr.png`,
      encoding: '7bit',
      mimetype: 'image/png',
      buffer: qrCodeBuffer,
      size: qrCodeBuffer.length,
      destination: '',
      filename: '',
      path: '',
      stream: null as any
    } as Express.Multer.File;

    // Upload to GCS in 'coupon-qrcodes' folder
    const publicUrl = await uploadToGCS(mockFile, 'coupon-qrcodes');
    return publicUrl;
  } catch (error: any) {
    console.error('Error generating QR code:', error);
    throw new Exception(`Failed to generate QR code: ${error.message}`, Exception.Type.InternalError);
  }
};

/**
 * Generate a unique 8-character alphanumeric code for customer redemption
 */
const generateUniqueCode = (couponId: string, couponName: string, userId: string): string => {
  // Use chars that are easy to read (exclude 0, O, I, 1, l)
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const timestamp = Date.now();
  const seed = `${couponId}-${couponName}-${userId}-${timestamp}`;

  let code = '';
  let hash = 0;

  // Generate hash from seed
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }

  // Generate 8-character code
  let num = Math.abs(hash) + timestamp;
  for (let i = 0; i < 8; i++) {
    code += chars[num % chars.length];
    num = Math.floor(num / chars.length);
    // Add more entropy if we run out
    if (num < chars.length && i < 7) {
      num = Math.abs(hash) + timestamp + i * 1000;
    }
  }

  return code;
};

const add = async (req: Request) => {
  const { name, description, type, value, minPurchaseAmount, maxDiscountAmount, products, categories, startDate, endDate, status } = req.body;
  const Coupon = (req as any).models.coupon;
  const Product = (req as any).models.product;
  const user = (req as any).user;

  // Admin / owner / store manager can create coupons (store manager same as owner)
  if (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Only admins can create coupons", Exception.Type.AuthFailed);
  }

  // Validate required fields
  if (!name) {
    throw new Exception("Coupon name is required", Exception.Type.InvalidParam);
  }
  if (!type || !COUPON_TYPES.includes(type)) {
    throw new Exception(`Valid coupon type is required (${COUPON_TYPES.join(', ')})`, Exception.Type.InvalidParam);
  }
  if (value === undefined || value < 0) {
    throw new Exception("Valid discount value is required", Exception.Type.InvalidParam);
  }

  // Validate value based on type
  if (type === "percentage" && (value < 0 || value > 100)) {
    throw new Exception("Percentage discount must be between 0 and 100", Exception.Type.InvalidParam);
  }

  // Validate date range
  if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
    throw new Exception("Start date must be before end date", Exception.Type.InvalidParam);
  }

  // Validate products if provided
  if (products && Array.isArray(products) && products.length > 0) {
    const validProducts = await Product.find({ _id: { $in: products } });
    if (validProducts.length !== products.length) {
      throw new Exception("Some products are invalid or do not exist", Exception.Type.InvalidParam);
    }
  }

  const newCoupon: Partial<ICoupon> = {
    name,
    description,
    type,
    value,
    minPurchaseAmount,
    maxDiscountAmount,
    products: products || [],
    categories: categories || [],
    startDate: startDate ? new Date(startDate) : undefined,
    endDate: endDate ? new Date(endDate) : undefined,
    status: status || "active",
    createdBy: user._id,
  };

  try {
    const couponInstance = new Coupon(newCoupon);
    const savedCoupon = await couponInstance.save();

    // No QR code generation at admin creation - QR codes are generated per-customer on scratch

    return await signCouponImage(savedCoupon);
  } catch (err: any) {
    console.error(err);
    if (err.code === 11000) {
      throw new Exception("A coupon with these details already exists", Exception.Type.InvalidParam);
    }
    throw new Exception(`Coupon creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

const find = async (req: Request) => {
  const Coupon = (req as any).models.coupon;
  const { code, name, status, type } = req.query;
  const user = (req as any).user;

  // Build filter object
  const filter: any = {};

  // Admin / owner / store manager can view all coupons; others can only view active ones
  if (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    filter.status = "active";
    // Also check date validity
    const now = new Date();
    filter.$or = [
      { startDate: { $lte: now }, endDate: { $gte: now } },
      { startDate: { $lte: now }, endDate: null },
      { startDate: null, endDate: { $gte: now } },
      { startDate: null, endDate: null }
    ];
  }

  if (code) filter.code = { $regex: new RegExp(code as string, 'i') };
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };
  if (status) filter.status = status;
  if (type) filter.type = type;

  const coupons = await Coupon.find(filter)
    .populate('products', 'name price category')
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 });

  return await Promise.all(coupons.map(async (c: any) => await signCouponImage(c)));
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Coupon = (req as any).models.coupon;
  const user = (req as any).user;

  const coupon = await Coupon.findById(id)
    .populate('products', 'name price category')
    .populate('createdBy', 'name email');

  if (!coupon) {
    throw new Exception("Coupon not found", Exception.Type.NotFound);
  }

  // Non-privileged users can only view active coupons (admin/owner/store manager see all)
  if (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    if (coupon.status !== "active") {
      throw new Exception("Coupon not available", Exception.Type.NotFound);
    }
    // Check if coupon is within valid date range
    const now = new Date();
    if (coupon.startDate && new Date(coupon.startDate) > now) {
      throw new Exception("Coupon not yet available", Exception.Type.NotFound);
    }
    if (coupon.endDate && new Date(coupon.endDate) < now) {
      throw new Exception("Coupon has expired", Exception.Type.NotFound);
    }
  }

  return await signCouponImage(coupon);
};

const getByCode = async (req: Request) => {
  const { code } = req.params;
  const Coupon = (req as any).models.coupon;

  const coupon = await Coupon.findOne({ code: (code as string).toUpperCase() })
    .populate('products', 'name price category')
    .populate('createdBy', 'name email');

  if (!coupon) {
    throw new Exception("Coupon not found", Exception.Type.NotFound);
  }

  // Check if coupon is active and valid
  if (coupon.status !== "active") {
    throw new Exception("Coupon is not active", Exception.Type.InvalidParam);
  }

  const now = new Date();
  if (coupon.startDate && new Date(coupon.startDate) > now) {
    throw new Exception("Coupon not yet available", Exception.Type.InvalidParam);
  }
  if (coupon.endDate && new Date(coupon.endDate) < now) {
    throw new Exception("Coupon has expired", Exception.Type.InvalidParam);
  }

  // Check usage limit
  if (coupon.usageLimit && coupon.usedCount && coupon.usedCount >= coupon.usageLimit) {
    throw new Exception("Coupon usage limit reached", Exception.Type.InvalidParam);
  }

  return await signCouponImage(coupon);
};

// Get redemption by unique code (for owner scanning)
const getByUniqueCode = async (req: Request) => {
  const { code } = req.query;
  const CouponRedemption = (req as any).models.couponRedemption;

  if (!code || typeof code !== 'string') {
    throw new Exception("Unique code is required", Exception.Type.InvalidParam);
  }

  const redemption = await CouponRedemption.findOne({ uniqueCode: code })
    .populate('userId', 'name email')
    .populate({
      path: 'couponId',
      populate: {
        path: 'products',
        select: 'name price'
      }
    });

  if (!redemption) {
    throw new Exception("Coupon not found", Exception.Type.NotFound);
  }

  // Check if already redeemed
  if (redemption.status === 'redeemed') {
    throw new Exception("This coupon has already been redeemed", Exception.Type.InvalidParam);
  }

  const coupon = redemption.couponId;

  // Check if coupon still exists (might be deleted)
  if (!coupon) {
    throw new Exception("This coupon is no longer available", Exception.Type.NotFound);
  }

  // Check if coupon is still active
  if (coupon.status !== "active") {
    throw new Exception("Coupon is no longer active", Exception.Type.InvalidParam);
  }

  const now = new Date();
  if (coupon.startDate && new Date(coupon.startDate) > now) {
    throw new Exception("Coupon not yet available", Exception.Type.InvalidParam);
  }
  if (coupon.endDate && new Date(coupon.endDate) < now) {
    throw new Exception("Coupon has expired", Exception.Type.InvalidParam);
  }

  // Sign the QR code URL if it exists
  if (redemption.qrCode) {
    redemption.qrCode = await signImageUrl(redemption.qrCode);
  }

  return redemption;
};

const update = async (req: Request) => {
  const id = req.params.id;
  const { code, name, description, type, value, minPurchaseAmount, maxDiscountAmount, image, products, categories, startDate, endDate, usageLimit, status } = req.body;
  const Coupon = (req as any).models.coupon;
  const Product = (req as any).models.product;
  const user = (req as any).user;

  // Admin / owner / store manager can update coupons (store manager same as owner)
  if (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Only admins can update coupons", Exception.Type.AuthFailed);
  }

  const coupon = await Coupon.findById(id);
  if (!coupon) {
    throw new Exception("Coupon not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  let codeChanged = false;
  if (code !== undefined) {
    const upperCode = code.toUpperCase().trim();
    // Check if new code conflicts with existing coupon
    if (upperCode !== coupon.code) {
      const existingCoupon = await Coupon.findOne({ code: upperCode });
      if (existingCoupon) {
        throw new Exception("Coupon code already exists", Exception.Type.InvalidParam);
      }
      coupon.code = upperCode;
      codeChanged = true; // Mark that code changed, so we need to regenerate QR
    }
  }
  if (name !== undefined) coupon.name = name;
  if (description !== undefined) coupon.description = description;
  if (type !== undefined) {
    if (!COUPON_TYPES.includes(type)) {
      throw new Exception(`Valid coupon type is required (${COUPON_TYPES.join(', ')})`, Exception.Type.InvalidParam);
    }
    coupon.type = type;
  }
  if (value !== undefined) {
    if (value < 0) {
      throw new Exception("Discount value must be non-negative", Exception.Type.InvalidParam);
    }
    if (coupon.type === "percentage" && (value < 0 || value > 100)) {
      throw new Exception("Percentage discount must be between 0 and 100", Exception.Type.InvalidParam);
    }
    coupon.value = value;
  }
  if (minPurchaseAmount !== undefined) coupon.minPurchaseAmount = minPurchaseAmount;
  if (maxDiscountAmount !== undefined) coupon.maxDiscountAmount = maxDiscountAmount;
  if (image !== undefined) coupon.image = image;
  if (products !== undefined && Array.isArray(products)) {
    if (products.length > 0) {
      const validProducts = await Product.find({ _id: { $in: products } });
      if (validProducts.length !== products.length) {
        throw new Exception("Some products are invalid or do not exist", Exception.Type.InvalidParam);
      }
    }
    coupon.products = products;
  }
  if (categories !== undefined) coupon.categories = categories || [];
  if (startDate !== undefined) coupon.startDate = startDate ? new Date(startDate) : undefined;
  if (endDate !== undefined) coupon.endDate = endDate ? new Date(endDate) : undefined;
  if (usageLimit !== undefined) coupon.usageLimit = usageLimit;
  if (status !== undefined) {
    if (!COUPON_STATUSES.includes(status)) {
      throw new Exception(`Valid status is required (${COUPON_STATUSES.join(', ')})`, Exception.Type.InvalidParam);
    }
    coupon.status = status;
  }

  // Validate date range
  if (coupon.startDate && coupon.endDate && coupon.startDate > coupon.endDate) {
    throw new Exception("Start date must be before end date", Exception.Type.InvalidParam);
  }

  const updatedCoupon = await coupon.save();

  // Regenerate QR code if coupon code changed
  if (codeChanged) {
    try {
      const qrCodeUrl = await generateAndUploadQRCode(updatedCoupon.code);
      updatedCoupon.qrCode = qrCodeUrl;
      await updatedCoupon.save();
    } catch (qrError: any) {
      console.error('Failed to regenerate QR code:', qrError);
      // Don't fail the update if QR code generation fails
    }
  }

  return await signCouponImage(updatedCoupon);
};

const updateStatus = async (req: Request) => {
  const { id } = req.params;
  const { status } = req.body;
  const Coupon = (req as any).models.coupon;
  const user = (req as any).user;

  // Admin / owner / store manager can update status (store manager same as owner)
  if (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Only admins can update coupon status", Exception.Type.AuthFailed);
  }

  if (!status || !COUPON_STATUSES.includes(status as any)) {
    throw new Exception(`Valid status is required (${COUPON_STATUSES.join(', ')})`, Exception.Type.InvalidParam);
  }

  const coupon = await Coupon.findById(id);
  if (!coupon) {
    throw new Exception("Coupon not found", Exception.Type.NotFound);
  }

  coupon.status = status;
  await coupon.save();

  return await signCouponImage(coupon);
};

const incrementUsage = async (req: Request) => {
  const { id } = req.params;
  const Coupon = (req as any).models.coupon;

  const coupon = await Coupon.findById(id);
  if (!coupon) {
    throw new Exception("Coupon not found", Exception.Type.NotFound);
  }

  // Increment used count
  coupon.usedCount = (coupon.usedCount || 0) + 1;

  // Auto-update status if usage limit reached
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    coupon.status = "used";
  }

  await coupon.save();
  return await signCouponImage(coupon);
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Coupon = (req as any).models.coupon;
  const user = (req as any).user;

  // Admin / owner / store manager can delete coupons (store manager same as owner)
  if (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Only admins can delete coupons", Exception.Type.AuthFailed);
  }

  const coupon = await Coupon.findById(id);
  if (!coupon) {
    throw new Exception("Coupon not found", Exception.Type.NotFound);
  }

  await Coupon.findByIdAndDelete(id);
  return coupon;
};

// ===== Redemption Endpoints =====

/**
 * Get available coupons for a customer (not yet scratched by this user)
 */
const getAvailableCoupons = async (req: Request) => {
  const Coupon = (req as any).models.coupon;
  const CouponRedemption = (req as any).models.couponRedemption;
  const user = (req as any).user;

  // Only customers can view available coupons
  if (user.role !== UserRole.CUSTOMER) {
    throw new Exception("Only customers can view available coupons", Exception.Type.AuthFailed);
  }

  // Get all active coupons
  const now = new Date();
  const activeCoupons = await Coupon.find({
    status: "active",
    $or: [
      { startDate: { $lte: now }, endDate: { $gte: now } },
      { startDate: { $lte: now }, endDate: null },
      { startDate: null, endDate: { $gte: now } },
      { startDate: null, endDate: null }
    ]
  }).lean();

  // Get user's redemptions
  const userRedemptions = await CouponRedemption.find({ userId: user._id }).lean();
  const redeemedCouponIds = new Set(userRedemptions.map((r: any) => r.couponId.toString()));

  // Filter out already scratched/redeemed coupons
  const availableCoupons = activeCoupons.filter((c: any) => !redeemedCouponIds.has(c._id.toString()));

  // Sign images
  const signedCoupons = await Promise.all(availableCoupons.map((c: any) => signCouponImage(c)));
  return signedCoupons;
};

/**
 * Get scratched coupons for a customer (scratched but not redeemed)
 */
const getScratchedCoupons = async (req: Request) => {
  const CouponRedemption = (req as any).models.couponRedemption;
  const user = (req as any).user;

  // Only customers can view their scratched coupons
  if (user.role !== UserRole.CUSTOMER) {
    throw new Exception("Only customers can view their coupons", Exception.Type.AuthFailed);
  }

  const redemptions = await CouponRedemption.find({
    userId: user._id,
    status: { $in: ["scratched", "redeemed"] }
  })
    .populate({
      path: 'couponId',
      select: 'name description type value startDate endDate status minPurchaseAmount maxDiscountAmount'
    })
    .sort({ scratchedAt: -1 })
    .lean();

  // Sign coupon images and QR codes
  const signedRedemptions = await Promise.all(
    redemptions.map(async (r: any) => {
      if (r.couponId) {
        r.couponId = await signCouponImage(r.couponId);
      }
      if (r.qrCode) {
        r.qrCode = await signImageUrl(r.qrCode);
      }
      return r;
    })
  );

  return signedRedemptions;
};

/**
 * Scratch a coupon (reveal code/QR for customer)
 */
const scratchCoupon = async (req: Request) => {
  const { id } = req.params;
  const Coupon = (req as any).models.coupon;
  const CouponRedemption = (req as any).models.couponRedemption;
  const user = (req as any).user;

  // Only customers can scratch coupons
  if (user.role !== UserRole.CUSTOMER) {
    throw new Exception("Only customers can scratch coupons", Exception.Type.AuthFailed);
  }

  // Check if coupon exists and is active
  const coupon = await Coupon.findById(id);
  if (!coupon) {
    throw new Exception("Coupon not found", Exception.Type.NotFound);
  }

  if (coupon.status !== "active") {
    throw new Exception("Coupon is not active", Exception.Type.InvalidParam);
  }

  // Check date validity
  const now = new Date();
  if (coupon.startDate && new Date(coupon.startDate) > now) {
    throw new Exception("Coupon not yet available", Exception.Type.InvalidParam);
  }
  if (coupon.endDate && new Date(coupon.endDate) < now) {
    throw new Exception("Coupon has expired", Exception.Type.InvalidParam);
  }

  // Check if already scratched by this user
  const existingRedemption = await CouponRedemption.findOne({
    couponId: id,
    userId: user._id
  });

  if (existingRedemption) {
    // Check if old redemption is missing uniqueCode (backwards compatibility)
    if (!existingRedemption.uniqueCode) {
      // Generate and update with unique code
      const uniqueCode = generateUniqueCode(id as string, coupon.name, user._id.toString());
      existingRedemption.uniqueCode = uniqueCode;

      // Try to generate QR code if missing (optional - not critical)
      if (!existingRedemption.qrCode) {
        try {
          const qrCodeUrl = await generateAndUploadQRCode(uniqueCode);
          existingRedemption.qrCode = qrCodeUrl;
        } catch (qrError: any) {
          console.error('Failed to generate QR code for existing redemption:', qrError.message);
          // Continue without QR code - the frontend will generate it from uniqueCode
        }
      }

      await existingRedemption.save();
    }

    // Return existing redemption if already scratched
    const populatedRedemption = await CouponRedemption.findById(existingRedemption._id)
      .populate({
        path: 'couponId',
        select: 'name description type value startDate endDate status minPurchaseAmount maxDiscountAmount'
      })
      .lean();

    if (populatedRedemption && (populatedRedemption as any).couponId) {
      (populatedRedemption as any).couponId = await signCouponImage((populatedRedemption as any).couponId);
    }

    // Sign QR code URL if exists (optional)
    if (populatedRedemption && (populatedRedemption as any).qrCode) {
      try {
        (populatedRedemption as any).qrCode = await signImageUrl((populatedRedemption as any).qrCode);
      } catch (signError: any) {
        console.error('Failed to sign QR URL:', signError.message);
        // Remove invalid QR URL - frontend will generate from uniqueCode
        (populatedRedemption as any).qrCode = undefined;
      }
    }

    return populatedRedemption;
  }

  // Generate unique code for this customer
  const uniqueCode = generateUniqueCode(id as string, coupon.name, user._id.toString());
  console.log(`Generated uniqueCode for coupon ${id} and user ${user._id}: ${uniqueCode}`);

  // Generate QR code with unique code (optional - frontend can generate from uniqueCode)
  let qrCodeUrl: string | undefined;
  try {
    qrCodeUrl = await generateAndUploadQRCode(uniqueCode);
    console.log(`QR code uploaded successfully: ${qrCodeUrl}`);
  } catch (qrError: any) {
    console.error('Failed to generate QR code:', qrError.message);
    console.log('Continuing without QR URL - frontend will generate from uniqueCode');
    // Continue without QR code - it's not critical
  }

  // Create redemption record with "scratched" status
  const redemption = new CouponRedemption({
    couponId: id,
    userId: user._id,
    uniqueCode,
    qrCode: qrCodeUrl,
    status: "scratched",
    scratchedAt: new Date()
  });

  await redemption.save();

  console.log(`Redemption saved with ID: ${redemption._id}, uniqueCode: ${redemption.uniqueCode}`);

  // Return coupon with signed images
  const populatedRedemption = await CouponRedemption.findById(redemption._id)
    .populate({
      path: 'couponId',
      select: 'name description type value startDate endDate status minPurchaseAmount maxDiscountAmount'
    })
    .lean();

  console.log('Populated redemption:', JSON.stringify(populatedRedemption, null, 2));

  if (populatedRedemption && (populatedRedemption as any).couponId) {
    (populatedRedemption as any).couponId = await signCouponImage((populatedRedemption as any).couponId);
  }

  // Sign QR code URL
  if (populatedRedemption && (populatedRedemption as any).qrCode) {
    (populatedRedemption as any).qrCode = await signImageUrl((populatedRedemption as any).qrCode);
  }

  try {
    const Notification = (req as any).models.notification;
    const User = (req as any).models.user;
    const customer = await User.findById(user._id).select("pushToken").lean();
    if (Notification && customer) {
      await sendCouponRevealedNotification(
        Notification,
        user._id.toString(),
        (customer as any).pushToken,
        coupon.name
      );
    }
  } catch (notifErr: any) {
    console.warn("[Coupon] Failed to send coupon revealed notification:", notifErr?.message);
  }

  return populatedRedemption;
};

/**
 * Redeem a coupon (owner scans customer's QR code)
 */
const redeemCoupon = async (req: Request) => {
  const { uniqueCode, orderAmount } = req.body;
  const Coupon = (req as any).models.coupon;
  const CouponRedemption = (req as any).models.couponRedemption;
  const Store = (req as any).models.store;
  const user = (req as any).user; // Owner

  // Only owners can redeem coupons
  if (user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Only store owners can redeem coupons", Exception.Type.AuthFailed);
  }

  if (!uniqueCode) {
    throw new Exception("Unique code is required", Exception.Type.InvalidParam);
  }

  // Find redemption by unique code
  const redemption = await CouponRedemption.findOne({
    uniqueCode,
    status: "scratched" // Must be scratched, not yet redeemed
  }).populate('couponId');

  if (!redemption) {
    throw new Exception("Coupon not found or already redeemed", Exception.Type.InvalidParam);
  }

  const coupon = await Coupon.findById(redemption.couponId);
  if (!coupon) {
    throw new Exception("Coupon not found", Exception.Type.NotFound);
  }

  // Check if coupon is still valid
  if (coupon.status !== "active") {
    throw new Exception("Coupon is no longer active", Exception.Type.InvalidParam);
  }

  const now = new Date();
  if (coupon.endDate && new Date(coupon.endDate) < now) {
    throw new Exception("Coupon has expired", Exception.Type.InvalidParam);
  }

  // Calculate discount
  let discountApplied = 0;
  if (orderAmount) {
    // Check minimum purchase
    if (coupon.minPurchaseAmount && orderAmount < coupon.minPurchaseAmount) {
      throw new Exception(`Minimum purchase amount is $${coupon.minPurchaseAmount}`, Exception.Type.InvalidParam);
    }

    if (coupon.type === "percentage") {
      discountApplied = (orderAmount * coupon.value) / 100;
      if (coupon.maxDiscountAmount && discountApplied > coupon.maxDiscountAmount) {
        discountApplied = coupon.maxDiscountAmount;
      }
    } else if (coupon.type === "fixed") {
      discountApplied = Math.min(coupon.value, orderAmount);
    }
  }

  // Get owner's store
  const ownerStore = await Store.findOne({ ownerId: user._id });

  // Update redemption record
  redemption.status = "redeemed";
  redemption.redeemedAt = new Date();
  redemption.ownerId = user._id;
  redemption.storeId = ownerStore?._id;
  redemption.orderAmount = orderAmount;
  redemption.discountApplied = discountApplied;
  await redemption.save();

  try {
    const Notification = (req as any).models.notification;
    const User = (req as any).models.user;
    const customerId = (redemption.userId as any)?.toString?.() ?? redemption.userId;
    const customer = await User.findById(customerId).select("pushToken").lean();
    const storeName = ownerStore?.name;
    if (Notification && customerId) {
      await sendCouponRedeemedNotification(
        Notification,
        customerId,
        (customer as any)?.pushToken,
        coupon.name,
        storeName
      );
    }
  } catch (notifErr: any) {
    console.warn("[Coupon] Failed to send coupon redeemed notification:", notifErr?.message);
  }

  // Return populated redemption
  const populatedRedemption = await CouponRedemption.findById(redemption._id)
    .populate('couponId', 'name type value')
    .populate('userId', 'name email');

  return populatedRedemption;
};

/**
 * Get redemption history for a coupon (admin only)
 */
const getRedemptionHistory = async (req: Request) => {
  const { id } = req.params;
  const CouponRedemption = (req as any).models.couponRedemption;
  const user = (req as any).user;

  // Only admin can view redemption history
  if (user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can view redemption history", Exception.Type.AuthFailed);
  }

  const redemptions = await CouponRedemption.find({ couponId: id })
    .populate('userId', 'name email')
    .populate('ownerId', 'name')
    .populate('storeId', 'name address')
    .sort({ createdAt: -1 })
    .lean();

  return redemptions;
};

// Get redemptions made by owner (store owner's redemption history)
const getOwnerRedemptions = async (req: Request) => {
  const CouponRedemption = (req as any).models.couponRedemption;
  const user = (req as any).user;

  // Only owners/store managers can access their redemptions
  if (user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Access denied", Exception.Type.AuthFailed);
  }

  const redemptions = await CouponRedemption.find({
    ownerId: user._id,
    status: 'redeemed'
  })
    .populate('userId', 'name email phone')
    .populate({
      path: 'couponId',
      select: 'name description type value minPurchaseAmount maxDiscountAmount products',
      populate: {
        path: 'products',
        select: 'name price'
      }
    })
    .populate('storeId', 'name address')
    .sort({ redeemedAt: -1 })
    .lean();

  // Filter out any with deleted coupons
  return redemptions.filter((r: any) => r.couponId !== null);
};

// Routes
router.post("/", json(add));
router.get("/", json(find));
router.get("/available", json(getAvailableCoupons)); // Get available coupons for customer
router.get("/my-coupons", json(getScratchedCoupons)); // Get customer's scratched/redeemed coupons
router.get("/my-redemptions", json(getOwnerRedemptions)); // Get owner's redemption history
router.get("/scan", json(getByUniqueCode)); // Get redemption by unique code (for owner scanning)
router.get("/code/:code", json(getByCode)); // Get coupon by code (legacy)
router.get("/:id", json(get));
router.get("/:id/redemptions", json(getRedemptionHistory)); // Get redemption history (admin)
router.post("/:id/scratch", json(scratchCoupon)); // Scratch coupon (customer)
router.post("/redeem", json(redeemCoupon)); // Redeem coupon by unique code (owner)
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.delete("/:id", json(remove));

export { router, add };
