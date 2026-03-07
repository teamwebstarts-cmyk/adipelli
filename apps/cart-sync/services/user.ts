import { apiWithAuth, apiWithoutAuth } from "./utils";
import {IUser, AuthType} from "@adipeli/shared-types/src/user"

export class User {
  constructor(private readonly mountPath: string) {}

  // User registration is a public endpoint, so it uses apiWithoutAuth
  // This allows new users to register without being authenticated
  async add(userDetails: { [key: string]: any }): Promise<{ user: IUser}> {
    return await apiWithoutAuth.post(this.mountPath, {userDetails});
  }
  async bulkAdd(users:any): Promise<IUser[]> {
    return await apiWithAuth.post(`${this.mountPath}/bulk`, { users }) as IUser[];
  }

  async find(): Promise<IUser[]> {
    return await apiWithAuth.get(this.mountPath) as IUser[];
  }

  async get(id: string): Promise<IUser> {
    return await apiWithAuth.get(`${this.mountPath}/${id}`) as IUser;
  }

  async update(id: string, data: Partial<Pick<IUser, 'name' | 'phone' | 'email' | 'profile' | 'preferences'> & { inventoryTourViewed?: boolean }>): Promise<IUser> {
    return await apiWithAuth.put(`${this.mountPath}/${id}`, data, { timeout: 60000 }) as IUser;
  }

  async deleteAccount(id: string): Promise<{ message: string; deleted: any }> {
    return await apiWithAuth.delete(`${this.mountPath}/${id}`) as { message: string; deleted: any };
  }

  // Email verification methods (public endpoints - for sign-up)
  async sendVerificationCode(email: string): Promise<{ message: string; email: string; expiresIn: number }> {
    return await apiWithoutAuth.post(`${this.mountPath}/send-verification-code`, { email });
  }

  /** Send OTP to the current user's email (authenticated). Use for account deletion, not sign-up. */
  async sendVerificationCodeForDeletion(): Promise<{ message: string; email: string; expiresIn: number }> {
    return await apiWithAuth.post(`${this.mountPath}/send-verification-code-for-deletion`, {});
  }

  async verifyEmail(email: string, otp: string): Promise<{ message: string; email: string; verified: boolean }> {
    return await apiWithoutAuth.post(`${this.mountPath}/verify-email`, { email, otp });
  }

  /** Update authenticated user's email. OTP must have been sent to the new email (e.g. via sendVerificationCode). */
  async updateEmail(newEmail: string, otp: string): Promise<{ message: string; email: string }> {
    return await apiWithAuth.post(`${this.mountPath}/update-email`, { newEmail: newEmail.trim().toLowerCase(), otp }) as { message: string; email: string };
  }

  /** Update authenticated user's password. Requires current password and new password. */
  async updatePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ message: string }> {
    return await apiWithAuth.put(`${this.mountPath}/${userId}/password`, {
      currentPassword,
      newPassword,
    }) as { message: string };
  }
}