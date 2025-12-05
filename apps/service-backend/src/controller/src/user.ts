  import express, { Request, Response } from "express";
  import { Exception } from "../../utils/src/exception";
  import Crypt from "../../utils/src/crypt";
  import { authTokenizer } from "../../auth/src/tokenizers";
  import { json } from "../../middleware/src/middlewareFactory";
  import {AuthType, IUser, UserRole } from "@adipeli/shared-types/src/user";
  const crypt = new Crypt();
  const router = express.Router();

  const add = async (req: Request) => {
    const { userDetails } = req.body;
    const { role, email, phone, name, profile, auth } = userDetails;

    const password = auth?.password;
    const googleId = auth?.googleId; // Not part of IUser but still used for creating Google users
    const User = (req as any).models.user;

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

    // ---- Prepare new user ----
    const newUser: Partial<IUser> = {
      role,
      email: email?.toLowerCase(),
      phone,
      name,
      profile: profile || {},
      preferences: new Map(),
    };

    try {
      // ---- Handle Authentication Type ----
      if (password) {
        // Local user
        newUser.authType = AuthType.local;
        newUser.local = {
          password: await crypt.encrypt(password), // Hash password
        };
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
          ...(phone ? [{ phone }] : []),
        ]
      });

      if (existingUser) {
        throw new Exception(
          "User with this email or phone already exists",
          Exception.Type.InvalidParam
        );
      }

      // ---- Save User ----
      const userInstance = new User(newUser);
      const savedUser = await userInstance.save();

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
          role: savedUser.role,
          email: savedUser.email,
          phone: savedUser.phone,
          name: savedUser.name,
          authType: savedUser.authType,
        }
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

  const get = async (req: Request) => {
    const { id } = req.params;
    const User = (req as any).models.user;
    const user = await User.findById(id).select("-auth.passwordHash");
    
    if (!user) {
      throw new Exception("User not found", Exception.Type.NotFound);
    }
    
    return user;
  };

  const update = async (req: Request) => {
    const { id } = req.params;
    const { name, phone, email, profile, preferences } = req.body;
    const User = (req as any).models.user;

    const user = await User.findById(id);
    if (!user) {
      throw new Exception("User not found", Exception.Type.NotFound);
    }

    // Update allowed fields
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (email !== undefined) user.email = email.toLowerCase();
    if (profile !== undefined) user.profile = { ...user.profile, ...profile };
    if (preferences !== undefined) user.preferences = preferences;

    const updatedUser = await user.save();
    return updatedUser;
  };

  const updatePassword = async (req: Request) => {
    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;
    const User = (req as any).models.user;

    if (!currentPassword || !newPassword) {
      throw new Exception("Current password and new password are required", Exception.Type.InvalidParam);
    }

    const user = await User.findById(id);
    if (!user) {
      throw new Exception("User not found", Exception.Type.NotFound);
    }

    // Verify current password
    if (user.auth.passwordHash) {
      const isValid = await crypt.compare(currentPassword, user.auth.passwordHash);
      if (!isValid) {
        throw new Exception("Current password is incorrect", Exception.Type.InvalidParam);
      }
    }

    // Update password
    user.auth.passwordHash = await crypt.encrypt(newPassword);
    await user.save();

    return { message: "Password updated successfully" };
  };

  const remove = async (req: Request) => {
    const { id } = req.params;
    const User = (req as any).models.user;

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      throw new Exception("User not found", Exception.Type.NotFound);
    }

    return { message: "User deleted successfully", _id: id };
  };

  // router.post("/", json(add)); 
  // router.post("/bulk", json(bulkAdd)); 
  router.get("/", json(find)); 
  router.get("/:id", json(get)); 
  router.put("/:id", json(update)); 
  router.put("/:id/password", json(updatePassword)); 
  router.delete("/:id", json(remove)); 

  export { router, add };
