import { Exception } from "../../../utils/src/exception";
import { UserRole } from "@adipeli/shared-types/src/user";

/** Role to userCode prefix (e.g. owner -> own, customer -> cus) */
export const ROLE_PREFIX: Record<UserRole, string> = {
  [UserRole.OWNER]: "own",
  [UserRole.CUSTOMER]: "cus",
  [UserRole.WAREHOUSE]: "war",
  [UserRole.MANUFACTURER]: "man",
  [UserRole.ADMIN]: "adm",
  [UserRole.STORE_MANAGER]: "stm",
};

/**
 * Generate a unique userCode for the given role (prefix + 7-digit numeric part).
 * @param User - Mongoose User model
 * @param role - User role for prefix
 * @returns Unique userCode e.g. own1234567, cus3923403
 */
export async function generateUserCode(User: any, role: UserRole): Promise<string> {
  const prefix = ROLE_PREFIX[role];
  if (!prefix) {
    throw new Exception(`Unknown role: ${role}`, Exception.Type.InvalidParam);
  }
  const maxAttempts = 20;
  for (let i = 0; i < maxAttempts; i++) {
    const num = Math.floor(1000000 + Math.random() * 8999999); // 7 digits
    const userCode = `${prefix}${num}`;
    const exists = await User.findOne({ userCode });
    if (!exists) return userCode;
  }
  throw new Exception("Failed to generate unique userCode", Exception.Type.InternalError);
}
