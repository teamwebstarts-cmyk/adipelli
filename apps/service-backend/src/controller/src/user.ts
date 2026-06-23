import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import Crypt from "../../utils/src/crypt";
import { authTokenizer } from "../../auth/src/tokenizers";
import { json } from "../../middleware/src/middlewareFactory";
import { AuthType, IUser, UserRole } from "@adipeli/shared-types/src/user";
import { removeAllUserSessions } from "../../auth/src/sessionManager";
import { otpManager } from "./helper/otpManager";
import { sendVerificationCodeForDeletion, sendPhoneVerificationCodeForDeletion } from "./emailVerification";
import { sendEmail } from "./helper/sendEmail";
import { sendSms } from "./helper/sendSms";
import { Types } from "mongoose";
import { generateUserCode } from "./helper/userCode";
import { normalizePhone } from "./helper/otpManager";
import { normalizePersonName } from "./helper/personName";
import { assertPasswordStrength } from "./helper/passwordValidation";
import { trackReferralSignup } from "../../services/src/referralService";
import { routeParamId } from "../../utils/src/routeParams";
const crypt = new Crypt();
const router = express.Router();

function assertSelfOrAdmin(req: Request, targetUserId: string): void {
  const currentUser = (req as any).user;
  if (!currentUser?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }
  const isAdmin = currentUser.role === UserRole.ADMIN;
  if (!isAdmin && currentUser._id.toString() !== String(targetUserId)) {
    throw new Exception("Forbidden", Exception.Type.AuthFailed);
  }
}

function getGoogleAudiencesForLinking(): string[] {
  const csvAudiences = (process.env.GOOGLE_ALLOWED_AUDIENCES || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  return Array.from(
    new Set(
      [
        process.env.GOOGLE_WEB_CLIENT_ID,
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_ANDROID_CLIENT_ID,
        process.env.GOOGLE_IOS_CLIENT_ID,
        process.env.GOOGLE_ANDROID_CLIENT_ID_FIND,
        process.env.GOOGLE_IOS_CLIENT_ID_FIND,
        process.env.GOOGLE_ANDROID_CLIENT_ID_CARTSYNC,
        process.env.GOOGLE_IOS_CLIENT_ID_CARTSYNC,
        ...csvAudiences,
      ].filter(Boolean) as string[]
    )
  );
}

const linkGoogleAccount = async (req: Request) => {
  const currentUserId = (req as any)?.user?._id;
  const { idToken } = req.body || {};
  if (!currentUserId) {
    throw new Exception("Unauthorized", Exception.Type.AuthFailed);
  }
  if (!idToken) {
    throw new Exception("idToken is required", Exception.Type.InvalidParam);
  }

  const audiences = getGoogleAudiencesForLinking();
  if (!audiences.length) {
    throw new Exception("Google OAuth audiences are not configured", Exception.Type.InternalError);
  }

  const { OAuth2Client } = require('google-auth-library');
  const client = new OAuth2Client(audiences[0]);
  const ticket = await client.verifyIdToken({
    idToken,
    audience: audiences.length > 1 ? audiences : audiences[0],
  });
  const payload = ticket.getPayload();

  if (!payload || !payload.sub || !payload.email) {
    throw new Exception("Invalid Google token payload", Exception.Type.AuthFailed);
  }
  if (!payload.email_verified) {
    throw new Exception("Google email is not verified", Exception.Type.AuthFailed);
  }
  if (payload.iss !== 'accounts.google.com' && payload.iss !== 'https://accounts.google.com') {
    throw new Exception("Invalid Google token issuer", Exception.Type.AuthFailed);
  }

  const User = (req as any).models.user;
  const user = await User.findById(currentUserId).select('+local +gmailRefreshToken +googleSubject');
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  if (user.googleSubject || user.gmailRefreshToken) {
    console.info('[Auth][GoogleLink] Already linked', { userId: user._id });
    return { message: "Google account is already linked", userId: user._id };
  }

  const existingGoogleOwner = await User.findOne({
    $or: [{ googleSubject: payload.sub }, { gmailRefreshToken: payload.sub }],
    _id: { $ne: user._id },
  }).select('_id email');
  if (existingGoogleOwner) {
    console.warn('[Auth][GoogleLink] Conflict: subject linked elsewhere', {
      userId: user._id,
      existingUserId: existingGoogleOwner._id,
    });
    throw new Exception("This Google account is already linked to another user", Exception.Type.AlreadyExists);
  }

  const normalizedGoogleEmail = String(payload.email).toLowerCase();
  if (user.email && user.email.toLowerCase() !== normalizedGoogleEmail) {
    console.warn('[Auth][GoogleLink] Email mismatch', {
      userId: user._id,
      accountEmail: user.email?.toLowerCase(),
      googleEmail: normalizedGoogleEmail,
    });
    throw new Exception("Google email does not match your account email", Exception.Type.InvalidParam);
  }

  user.googleSubject = payload.sub;
  user.gmailRefreshToken = payload.sub;
  await user.save();
  console.info('[Auth][GoogleLink] Linked successfully', { userId: user._id, email: normalizedGoogleEmail });

  return {
    message: "Google account linked successfully",
    userId: user._id,
    email: normalizedGoogleEmail,
  };
};

const add = async (req: Request) => {
  const { userDetails, referralCode } = req.body;

  if (!userDetails) {
    throw new Exception("userDetails is required", Exception.Type.InvalidParam);
  }

  const { role, email, phone, name, profile, auth, emailVerified, phoneVerified } = userDetails;

  const password = auth?.password;
  const googleId = auth?.googleId; // Not part of IUser but still used for creating Google users
  const User = (req as any).models.user;

  if (!User) {
    throw new Exception("User model is not available", Exception.Type.InternalError);
  }

  // ---- Validations ----
  if (!role || !Object.values(UserRole).includes(role)) {
    throw new Exception(
      "Valid role is required (owner, customer, warehouse, manufacturer, admin)",
      Exception.Type.InvalidParam
    );
  }

  if (!email && !phone) {
    throw new Exception("Either email or phone is required", Exception.Type.InvalidParam);
  }

  // For local authentication with email, require email verification
  // Exception: Admin users can sign up without email verification
  if (email && password && !emailVerified && role !== UserRole.ADMIN) {
    throw new Exception(
      "Email must be verified before registration. Please verify your email first.",
      Exception.Type.InvalidParam
    );
  }
  // For local authentication with phone only, require phone verification
  if (phone && !email && password && !phoneVerified && role !== UserRole.ADMIN) {
    throw new Exception(
      "Mobile number must be verified before registration. Please verify your mobile number first.",
      Exception.Type.InvalidParam
    );
  }

  // Get current user if authenticated (for tracking creator)
  const currentUser = (req as any).user;
  const creatorRoles = [UserRole.ADMIN, UserRole.WAREHOUSE, UserRole.MANUFACTURER];
  const isCreatorCreatingSameRole = currentUser && creatorRoles.includes(currentUser.role) && currentUser.role === role;

  const normalizedPhone = phone ? normalizePhone(phone) : undefined;
  // ---- Prepare new user ----
  const newUser: Partial<IUser> = {
    role,
    email: email?.toLowerCase(),
    phone: normalizedPhone,
    name: normalizePersonName(name),
    emailVerified: email && password ? (emailVerified === true) : (googleId ? true : false),
    phoneVerified: phone && !email && password ? (phoneVerified === true) : false,
    profile: profile || {},
    preferences: profile?.preferences || new Map(),
  };

  // Track creator when admin/warehouse/manufacturer creates a user of the same role
  if (isCreatorCreatingSameRole && currentUser?._id) {
    newUser.createdBy = currentUser._id;
  }

  try {
    // ---- Handle Authentication Type ----
    if (password) {
      assertPasswordStrength(String(password));
      // Local user
      newUser.authType = AuthType.local;
      newUser.local = {
        password: await crypt.encrypt(password), // Hash password
      };

      // Store plain password temporarily for creator-invited users (admin/warehouse/manufacturer)
      if (isCreatorCreatingSameRole) {
        (newUser as any).tempPassword = password;
      }
    } else if (googleId) {
      // Google user
      newUser.authType = AuthType.google;
      newUser.gmailRefreshToken = googleId; // storing Google token
    } else {
      throw new Exception("Either password or googleId is required", Exception.Type.InvalidParam);
    }

    // ---- Check if user already exists ----
    const existingUser = await User.findOne({
      $or: [
        ...(email ? [{ email: email.toLowerCase() }] : []),
        ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
      ]
    });

    if (existingUser) {
      throw new Exception(
        "User with this email or phone already exists",
        Exception.Type.InvalidParam
      );
    }

    // ---- Generate and set userCode ----
    newUser.userCode = await generateUserCode(User, role);

    // ---- Save User ----
    const userInstance = new User(newUser);
    const savedUser = await userInstance.save();

    // ---- Track referral if code was provided ----
    let referralResult = null;
    if (referralCode && role === UserRole.CUSTOMER) {
      try {
        const models = (req as any).models;
        referralResult = await trackReferralSignup(
          models,
          savedUser._id.toString(),
          referralCode,
          {
            referredUserName: name,
            referredUserPhone: normalizedPhone,
            source: "signup",
          }
        );
        console.log("[user] Referral tracking result:", referralResult);
      } catch (referralError) {
        // Log but don't fail signup if referral tracking fails
        console.error("[user] Referral tracking failed:", referralError);
      }
    }

    // ---- Generate Auth Token ----
    const authToken = authTokenizer.generate({
      userId: savedUser._id.toString(),
      authType: savedUser.authType,
    });

    // ---- Return Registered User ----
    return {
      authToken,
      user: {
        _id: savedUser._id,
        userCode: savedUser.userCode,
        role: savedUser.role,
        email: savedUser.email,
        phone: savedUser.phone,
        name: savedUser.name,
        authType: savedUser.authType,
      },
      referral: referralResult, // Include referral result in response
    };

  } catch (err: any) {
    console.error(err);
    throw new Exception(
      `User registration failed: ${err.message}`,
      Exception.Type.InternalError
    );
  }
};

// const bulkAdd = async (req: Request) => {
//   const { users } = req.body;
//   const User = (req as any).models.user;

//   if (!users || users.length === 0) {
//     throw new Exception("No users provided", Exception.Type.InvalidParam);
//   }

//   const results: { email?: string; phone?: string; authToken: string; _id: string }[] = [];
//   const errors: { email?: string; phone?: string; error: string }[] = [];

//   for (const userDetails of users) {
//     try {
//       // Validate required fields
//       if (!userDetails.role || !Object.values(UserRole).includes(userDetails.role)) {
//         throw new Exception("Valid role is required", Exception.Type.InvalidParam);
//       }

//       if (!userDetails.email && !userDetails.phone) {
//         throw new Exception("Either email or phone is required", Exception.Type.InvalidParam);
//       }

//       if (!userDetails.password && !userDetails.googleId) {
//         throw new Exception("Either password or googleId is required", Exception.Type.InvalidParam);
//       }

//       // Check if user already exists
//       const existingUser = await User.findOne({
//         $or: [
//           ...(userDetails.email ? [{ email: userDetails.email.toLowerCase() }] : []),
//           ...(userDetails.phone ? [{ phone: userDetails.phone }] : []),
//         ]
//       });

//       if (existingUser) {
//         throw new Exception("User already exists", Exception.Type.InvalidParam);
//       }

//       // Build new user object
//       const newUser: Partial<IUser> = {
//         role: userDetails.role,
//         email: userDetails.email?.toLowerCase(),
//         phone: userDetails.phone,
//         name: userDetails.name,
//         auth: {
//           verified: userDetails.googleId ? true : false,
//         },
//         profile: userDetails.profile || {},
//       };

//       // Handle authentication
//       if (userDetails.password) {
//         newUser.auth!.passwordHash = await crypt.encrypt(userDetails.password);
//       } else if (userDetails.googleId) {
//         newUser.auth!.googleId = userDetails.googleId;
//       }

//       // Save user to DB
//       const userInstance = new User(newUser);
//       const savedUser = await userInstance.save();

//       // Generate auth token
//       // Note: Update authType and orgId based on your authentication system
//       const authToken = authTokenizer.generate({
//         userId: savedUser._id.toString(),
//         authType: userDetails.password ? "local" : "google",
//       });

//       results.push({ 
//         email: savedUser.email,
//         phone: savedUser.phone,
//         authToken,
//         _id: savedUser._id.toString()
//       });
//     } catch (error: any) {
//       errors.push({ 
//         email: userDetails.email,
//         phone: userDetails.phone,
//         error: error.message 
//       });
//     }
//   }

//   return { results, errors };
// };

const find = async (req: Request) => {
  const User = (req as any).models.user;
  const { role, email, phone, verified } = req.query;

  // Build filter object
  const filter: any = {};
  if (role) filter.role = role;
  if (email) filter.email = (email as string).toLowerCase();
  if (phone) filter.phone = phone;
  if (verified !== undefined) filter["auth.verified"] = verified === "true";

  const users = await User.find(filter).select("-auth.passwordHash");
  return users;
};

const findCreatedByMe = async (req: Request) => {
  const User = (req as any).models.user;
  const currentUser = (req as any).user;

  if (!currentUser || !currentUser._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }

  // Ensure _id is a valid ObjectId (handle both string and ObjectId)
  const creatorId = typeof currentUser._id === 'string' ? currentUser._id : currentUser._id.toString();

  // Find users created by this user (same role as current user), or legacy users with no createdBy and same role
  const currentRole = currentUser.role;
  const users = await User.find({
    role: currentRole,
    $or: [
      { createdBy: creatorId },
      { createdBy: { $exists: false } },
      { createdBy: null }
    ]
  })
    .select("name email tempPassword createdAt")
    .sort({ createdAt: -1 });

  return users;
};

const get = async (req: Request) => {
  const userId = routeParamId(req.params.id);
  const User = (req as any).models.user;

  // Validate that id is a valid ObjectId to prevent route conflicts
  if (!Types.ObjectId.isValid(userId)) {
    throw new Exception("Invalid user ID format", Exception.Type.InvalidParam);
  }

  const user = await User.findById(userId).select("-auth.passwordHash");

  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  return user;
};

const update = async (req: Request) => {
  const id = routeParamId(req.params.id);
  assertSelfOrAdmin(req, id);
  const { name, phone, email, profile, preferences, inventoryTourViewed } = req.body;
  const User = (req as any).models.user;

  const user = await User.findById(id);
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  if (name !== undefined) user.name = normalizePersonName(name);
  if (phone !== undefined) user.phone = phone;
  if (email !== undefined) user.email = email.toLowerCase();
  if (profile !== undefined) user.profile = { ...user.profile, ...profile };
  if (preferences !== undefined) user.preferences = preferences;
  if (req.body.age !== undefined) user.age = req.body.age;
  if (req.body.interests !== undefined) user.interests = req.body.interests;
  if (req.body.onboardingCompleted !== undefined) user.onboardingCompleted = req.body.onboardingCompleted;
  if (inventoryTourViewed !== undefined) user.inventoryTourViewed = inventoryTourViewed === true;

  const updatedUser = await user.save();
  return updatedUser;
};

const updatePassword = async (req: Request) => {
  const id = routeParamId(req.params.id);
  assertSelfOrAdmin(req, id);
  const { currentPassword, newPassword } = req.body;
  const User = (req as any).models.user;

  if (!currentPassword || !newPassword) {
    throw new Exception("Current password and new password are required", Exception.Type.InvalidParam);
  }

  // Select local field explicitly since it's excluded by default
  const user = await User.findById(id).select('+local');
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  // Verify current password
  if (!user.local || !user.local.password) {
    throw new Exception("User does not have a password set", Exception.Type.InvalidParam);
  }

  const isValid = await crypt.compare(currentPassword, user.local.password);
  if (!isValid) {
    throw new Exception("Current password is incorrect", Exception.Type.InvalidParam);
  }

  assertPasswordStrength(String(newPassword));

  // Update password
  if (!user.local) {
    user.local = {};
  }
  user.local.password = await crypt.encrypt(newPassword);
  await user.save();

  return { message: "Password updated successfully" };
};

/** Update authenticated user's email after OTP verification for the new email. */
const updateEmail = async (req: Request) => {
  const currentUser = (req as any).user;
  if (!currentUser?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }
  const { newEmail, otp } = req.body;
  if (!newEmail || !otp) {
    throw new Exception("New email and OTP are required", Exception.Type.InvalidParam);
  }
  const normalizedEmail = String(newEmail).toLowerCase().trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalizedEmail)) {
    throw new Exception("Invalid email format", Exception.Type.InvalidParam);
  }
  const isValid = await otpManager.validateOTP(normalizedEmail, otp);
  if (!isValid) {
    throw new Exception("Invalid or expired verification code", Exception.Type.InvalidParam);
  }
  const User = (req as any).models.user;
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing && existing._id.toString() !== currentUser._id.toString()) {
    throw new Exception("This email is already registered.", Exception.Type.InvalidParam);
  }
  const user = await User.findById(currentUser._id);
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }
  user.email = normalizedEmail;
  user.emailVerified = true;
  await user.save();
  return { message: "Email updated successfully", email: normalizedEmail };
};

/** Update authenticated user's phone after OTP verification for the new phone. */
const updatePhone = async (req: Request) => {
  const currentUser = (req as any).user;
  if (!currentUser?._id) {
    throw new Exception("Authentication required", Exception.Type.AuthFailed);
  }
  const { newPhone, otp } = req.body;
  if (!newPhone || !otp) {
    throw new Exception("New phone and OTP are required", Exception.Type.InvalidParam);
  }
  const normalizedPhone = normalizePhone(String(newPhone).trim());
  if (!normalizedPhone || normalizedPhone.length < 10) {
    throw new Exception("Invalid phone number", Exception.Type.InvalidParam);
  }
  const isValid = await otpManager.validateOTPForPhone(normalizedPhone, otp);
  if (!isValid) {
    throw new Exception("Invalid or expired verification code", Exception.Type.InvalidParam);
  }
  const User = (req as any).models.user;
  const existing = await User.findOne({ phone: normalizedPhone });
  if (existing && existing._id.toString() !== currentUser._id.toString()) {
    throw new Exception("This mobile number is already registered.", Exception.Type.InvalidParam);
  }
  const user = await User.findById(currentUser._id);
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }
  user.phone = normalizedPhone;
  user.phoneVerified = true;
  await user.save();
  return { message: "Phone number updated successfully", phone: normalizedPhone };
};

const remove = async (req: Request) => {
  const id = routeParamId(req.params.id);
  assertSelfOrAdmin(req, id);
  const User = (req as any).models.user;
  const Store = (req as any).models.store;
  const DeletedStore = (req as any).models.deletedStore;
  const Inventory = (req as any).models.inventory;
  const Cart = (req as any).models.cart;
  const Purchase = (req as any).models.purchase;
  const Event = (req as any).models.event;
  const CouponRedemption = (req as any).models.couponRedemption;
  const Session = (req as any).models.session;

  // Verify user exists
  const user = await User.findById(id);
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  // Get all stores owned by this user
  const stores = await Store.find({ ownerId: id });
  const storeIds = stores.map((store: any) => store._id);

  // Delete all related data
  const deletionResults = {
    stores: 0,
    inventories: 0,
    carts: 0,
    purchases: 0,
    sessions: 0,
  };

  try {
    // Create deleted-store history records (used by Admin "Deleted Stores")
    // before we permanently delete the user and their stores.
    if (storeIds.length > 0 && DeletedStore) {
      const deletionRecords = await Promise.all(
        stores.map(async (store: any) => {
          const [
            inventoryCount,
            purchaseCount,
            cartCount,
            eventCount,
            couponRedemptionCount,
          ] = await Promise.all([
            Inventory.countDocuments({ storeId: store._id }),
            Purchase.countDocuments({ storeId: store._id }),
            Cart.countDocuments({ storeId: store._id }),
            Event?.countDocuments ? Event.countDocuments({ storeId: store._id }) : Promise.resolve(0),
            CouponRedemption?.countDocuments
              ? CouponRedemption.countDocuments({ storeId: store._id })
              : Promise.resolve(0),
          ]);

          return new DeletedStore({
            storeId: store._id,
            storeName: store.name,
            ownerId: store.ownerId,
            category: store.category,
            location: {
              address: store.location?.address,
              zip: store.location?.zip,
            },
            deletedAt: new Date(),
            deletedBy: user?._id || user?.id,
            metadata: {
              totalInventoryItems: inventoryCount,
              totalPurchases: purchaseCount,
              totalCarts: cartCount,
              totalEvents: eventCount,
              totalCouponRedemptions: couponRedemptionCount,
              verified: store.verified,
              status: store.status,
              // Snapshots for Admin UI (owner/deletedBy might be gone after permanent delete)
              ownerName: user?.name,
              ownerEmail: user?.email,
              deletedByName: user?.name,
              deletedByEmail: user?.email,
            },
          });
        })
      );

      await Promise.all(deletionRecords.map((r: any) => r.save()));
    }

    // Delete all stores owned by user
    if (storeIds.length > 0) {
      const storeResult = await Store.deleteMany({ _id: { $in: storeIds } });
      deletionResults.stores = storeResult.deletedCount || 0;

      // Delete all inventories for these stores
      const inventoryResult = await Inventory.deleteMany({ storeId: { $in: storeIds } });
      deletionResults.inventories = inventoryResult.deletedCount || 0;

      // Delete all carts for these stores
      const cartResult = await Cart.deleteMany({ storeId: { $in: storeIds } });
      deletionResults.carts = cartResult.deletedCount || 0;

      // Delete all purchases for these stores
      const purchaseResult = await Purchase.deleteMany({ storeId: { $in: storeIds } });
      deletionResults.purchases = purchaseResult.deletedCount || 0;

      // Extra cascade deletions to prevent orphans
      await Promise.all([
        Event?.deleteMany ? Event.deleteMany({ storeId: { $in: storeIds } }) : Promise.resolve(),
        CouponRedemption?.deleteMany
          ? CouponRedemption.deleteMany({ storeId: { $in: storeIds } })
          : Promise.resolve(),
      ]);
    }

    // Delete all carts owned by user (in case there are carts without stores)
    const userCartResult = await Cart.deleteMany({ ownerId: id });
    deletionResults.carts += userCartResult.deletedCount || 0;

    // Delete all purchases owned by user
    const userPurchaseResult = await Purchase.deleteMany({ ownerId: id });
    deletionResults.purchases += userPurchaseResult.deletedCount || 0;

    // Delete all sessions for this user
    // First, clear in-memory session store to prevent session conflicts
    try {
      await removeAllUserSessions(id as string);
      console.log(`[User Deletion] Cleared in-memory sessions for user ${id}`);
    } catch (sessionError) {
      console.error(`[User Deletion] Error clearing in-memory sessions:`, sessionError);
      // Continue with deletion even if in-memory cleanup fails
    }

    // Then delete from MongoDB
    if (Session) {
      const sessionResult = await Session.deleteMany({ userId: id });
      deletionResults.sessions = sessionResult.deletedCount || 0;
    }

    // Finally, delete the user
    await User.findByIdAndDelete(id);

    return {
      message: "User and all related data deleted successfully",
      _id: id,
      deleted: deletionResults,
    };
  } catch (error: any) {
    throw new Exception(
      `Error deleting user and related data: ${error.message}`,
      Exception.Type.InternalError
    );
  }
};

/** Send OTP for forgot password: accepts email or phone. User must exist with local auth. */
const sendForgotPasswordCode = async (req: Request) => {
  const { email, phone } = req.body;
  const User = (req as any).models.user;

  if (!User) {
    throw new Exception("User model is not available", Exception.Type.InternalError);
  }

  const hasEmail = email != null && String(email).trim() !== "";
  const hasPhone = phone != null && String(phone).trim() !== "";
  if (hasEmail && hasPhone) {
    throw new Exception("Provide either email or phone, not both", Exception.Type.InvalidParam);
  }
  if (!hasEmail && !hasPhone) {
    throw new Exception("Email or phone is required", Exception.Type.InvalidParam);
  }

  if (hasEmail) {
    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail, authType: AuthType.local });
    if (!user) {
      throw new Exception("No account found with this email", Exception.Type.NotFound);
    }
    const otp = await otpManager.generateOTP(normalizedEmail);
    const subject = "Password Reset Code - Adipelli";
    const emailText = `Your password reset code is: ${otp}\n\nThis code will expire in 5 minutes.\n\nIf you didn't request this, please ignore this email.\n\nAdipelli Team`;
    try {
      await sendEmail(normalizedEmail, subject, emailText);
    } catch (error: any) {
      throw new Exception(`Failed to send verification email: ${error.message}`, Exception.Type.InternalError);
    }
    return { message: "Verification code sent to your email", email: normalizedEmail, expiresIn: 5 };
  }

  const normalizedPhone = normalizePhone(String(phone).trim());
  if (!normalizedPhone || normalizedPhone.length < 10) {
    throw new Exception("Invalid phone number", Exception.Type.InvalidParam);
  }
  const user = await User.findOne({ phone: normalizedPhone, authType: AuthType.local });
  if (!user) {
    throw new Exception("No account found with this phone number", Exception.Type.NotFound);
  }
  const otp = await otpManager.generateOTPForPhone(normalizedPhone);
  const smsText = `Your Adipelli password reset code is: ${otp}. Valid for 5 minutes.`;
  try {
    await sendSms(normalizedPhone, smsText);
  } catch (error: any) {
    throw new Exception(`Failed to send verification SMS: ${error.message}`, Exception.Type.InternalError);
  }
  return { message: "Verification code sent to your mobile number", phone: normalizedPhone, expiresIn: 5 };
};

const resetPassword = async (req: Request) => {
  const { email, phone, otp, newPassword } = req.body;
  const User = (req as any).models.user;

  const hasEmail = email != null && String(email).trim() !== "";
  const hasPhone = phone != null && String(phone).trim() !== "";
  if (hasEmail && hasPhone) {
    throw new Exception("Provide either email or phone, not both", Exception.Type.InvalidParam);
  }
  if (!hasEmail && !hasPhone) {
    throw new Exception("Email or phone is required", Exception.Type.InvalidParam);
  }
  if (!otp || !newPassword) {
    throw new Exception("OTP and new password are required", Exception.Type.InvalidParam);
  }

  assertPasswordStrength(String(newPassword));

  if (hasEmail) {
    const normalizedEmail = String(email).toLowerCase().trim();
    const isValid = await otpManager.validateOTP(normalizedEmail, otp);
    if (!isValid) {
      throw new Exception("Invalid or expired verification code", Exception.Type.InvalidParam);
    }
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      throw new Exception("User not found", Exception.Type.NotFound);
    }
    if (!user.local) user.local = {};
    user.local.password = await crypt.encrypt(newPassword);
    if (!user.authType || user.authType === AuthType.google) {
      user.authType = AuthType.local;
    }
    await user.save();
    try {
      await removeAllUserSessions(user._id.toString());
    } catch (e) {
      console.warn("Failed to clear sessions after password reset", e);
    }
    return { message: "Password reset successfully" };
  }

  const normalizedPhone = normalizePhone(String(phone).trim());
  if (!normalizedPhone || normalizedPhone.length < 10) {
    throw new Exception("Invalid phone number", Exception.Type.InvalidParam);
  }
  const isValid = await otpManager.validateOTPForPhone(normalizedPhone, otp);
  if (!isValid) {
    throw new Exception("Invalid or expired verification code", Exception.Type.InvalidParam);
  }
  const user = await User.findOne({ phone: normalizedPhone });
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }
  if (!user.local) user.local = {};
  user.local.password = await crypt.encrypt(newPassword);
  if (!user.authType || user.authType === AuthType.google) {
    user.authType = AuthType.local;
  }
  await user.save();
  try {
    await removeAllUserSessions(user._id.toString());
  } catch (e) {
    console.warn("Failed to clear sessions after password reset", e);
  }
  return { message: "Password reset successfully" };
};

const addRecentLocation = async (req: Request) => {
  const id = routeParamId(req.params.id);
  const { location } = req.body;
  const User = (req as any).models.user;

  if (!location || !location.address || !location.lat || !location.lng) {
    throw new Exception("Invalid location data", Exception.Type.InvalidParam);
  }

  const user = await User.findById(id);
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  // Ensure array exists
  if (!user.recentLocations) {
    user.recentLocations = [];
  }

  // Remove duplicates (by address or close proximity if desired, simple address check here)
  user.recentLocations = user.recentLocations.filter((l: any) => l.address !== location.address);

  // Add new location to top
  user.recentLocations.unshift({
    ...location,
    id: location.id || Math.random().toString(36).substr(2, 9),
    timestamp: new Date()
  });

  // Limit to 5
  if (user.recentLocations.length > 5) {
    user.recentLocations = user.recentLocations.slice(0, 5);
  }

  await user.save();
  return user.recentLocations;
};

const getRecentLocations = async (req: Request) => {
  const id = routeParamId(req.params.id);
  const User = (req as any).models.user;

  const user = await User.findById(id).select("recentLocations");
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  return user.recentLocations || [];
};

const removeRecentLocation = async (req: Request) => {
  const id = routeParamId(req.params.id);
  const locationId = routeParamId(req.params.locationId);
  const User = (req as any).models.user;

  const user = await User.findById(id);
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  if (user.recentLocations) {
    user.recentLocations = user.recentLocations.filter((l: any) => l.id !== locationId);
    await user.save();
  }

  return user.recentLocations || [];
};

const updatePushToken = async (req: Request) => {
  const id = routeParamId(req.params.id);
  const { pushToken, platform, deviceId } = req.body;
  const User = (req as any).models.user;

  if (!pushToken) {
    throw new Exception("Push token is required", Exception.Type.InvalidParam);
  }

  const user = await User.findById(id);
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  // Update push token
  user.pushToken = pushToken;
  user.pushTokenPlatform = platform || null;
  user.pushTokenDeviceId = deviceId || null;
  user.pushTokenUpdatedAt = new Date();

  await user.save();

  return {
    message: "Push token updated successfully",
    pushToken: user.pushToken,
    platform: user.pushTokenPlatform,
  };
};

const deletePushToken = async (req: Request) => {
  const id = routeParamId(req.params.id);
  const User = (req as any).models.user;

  const user = await User.findById(id);
  if (!user) {
    throw new Exception("User not found", Exception.Type.NotFound);
  }

  // Clear push token
  user.pushToken = undefined;
  user.pushTokenPlatform = undefined;
  user.pushTokenDeviceId = undefined;
  user.pushTokenUpdatedAt = undefined;

  await user.save();

  return { message: "Push token removed successfully" };
};

router.post("/", json(add));
router.post("/invite-admin", json(add)); // Same handler; req.user is set so createdBy is set
// router.post("/bulk", json(bulkAdd)); 
router.get("/", json(find));
router.get("/created-by-me", json(findCreatedByMe));
router.post("/update-email", json(updateEmail));
router.post("/update-phone", json(updatePhone));
router.post("/me/link/google", json(linkGoogleAccount));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/password", json(updatePassword));
router.post("/reset-password", json(resetPassword));
router.post("/send-verification-code-for-deletion", json(sendVerificationCodeForDeletion));
router.post("/send-phone-verification-code-for-deletion", json(sendPhoneVerificationCodeForDeletion));
router.delete("/:id", json(remove));

// Recent Locations Routes
router.post("/:id/recent-locations", json(addRecentLocation));
router.get("/:id/recent-locations", json(getRecentLocations));
router.delete("/:id/recent-locations/:locationId", json(removeRecentLocation));

// Push Token Routes
router.put("/:id/push-token", json(updatePushToken));
router.delete("/:id/push-token", json(deletePushToken));

export { router, add, resetPassword, sendForgotPasswordCode };
