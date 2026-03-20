import { apiWithAuth, apiWithoutAuth } from "./utils";
import { IUser, AuthType } from "@adipeli/shared-types/src/user"

export class User {
  constructor(private readonly mountPath: string) { }

  //FIXME: change this to apiWithAuth when selfService is split from userService
  async add(userDetails: { [key: string]: any }): Promise<{ user: IUser }> {
    console.log("userDetails", userDetails)
    return await apiWithoutAuth.post(this.mountPath, { userDetails });
  }
  async bulkAdd(users: any): Promise<IUser[]> {
    return await apiWithAuth.post(`${this.mountPath}/bulk`, { users }) as IUser[];
  }

  async find(): Promise<IUser[]> {
    return await apiWithAuth.get(this.mountPath) as IUser[];
  }

  async get(id: string): Promise<IUser> {
    return await apiWithAuth.get(`${this.mountPath}/${id}`) as IUser;
  }

  // Email verification methods (public endpoints - for sign-up)
  async sendVerificationCode(email: string): Promise<{ message: string; email: string; expiresIn: number }> {
    const endpoint = `${this.mountPath}/send-verification-code`.replace(/\/+/g, '/'); // Remove double slashes
    console.log("[UserService] Sending verification code to:", endpoint);
    return await apiWithoutAuth.post(endpoint, { email });
  }

  /** Send OTP to the current user's email (authenticated). Use for account deletion, not sign-up. */
  async sendVerificationCodeForDeletion(): Promise<{ message: string; email: string; expiresIn: number }> {
    return await apiWithAuth.post(`${this.mountPath}/send-verification-code-for-deletion`, {});
  }

  /** Send OTP to the current user's phone (authenticated). Use for account deletion when user has no email. */
  async sendPhoneVerificationCodeForDeletion(): Promise<{ message: string; phone: string; expiresIn: number }> {
    return await apiWithAuth.post(`${this.mountPath}/send-phone-verification-code-for-deletion`, {});
  }

  async sendPhoneVerificationCode(phone: string): Promise<{ message: string; phone: string; expiresIn: number }> {
    const endpoint = `${this.mountPath}/send-phone-verification-code`.replace(/\/+/g, '/');
    return await apiWithoutAuth.post(endpoint, { phone });
  }

  async verifyPhone(phone: string, otp: string): Promise<{ message: string; phone: string; verified: boolean }> {
    const endpoint = `${this.mountPath}/verify-phone`.replace(/\/+/g, '/');
    return await apiWithoutAuth.post(endpoint, { phone, otp });
  }

  async verifyEmail(email: string, otp: string): Promise<{ message: string; email: string; verified: boolean }> {
    // Ensure proper endpoint path construction
    const endpoint = `${this.mountPath}/verify-email`.replace(/\/+/g, '/').replace(/^\//, ''); // Remove double slashes and leading slash
    console.log("[UserService] Verifying email at endpoint:", endpoint);
    console.log("[UserService] Request payload:", { email, otp: otp.substring(0, 2) + '****' }); // Log partial OTP for security
    try {
      const result = await apiWithoutAuth.post(endpoint, { email, otp }) as { message: string; email: string; verified: boolean };
      console.log("[UserService] Email verification successful");
      return result;
    } catch (error: any) {
      const status = error?.response?.status;
      const errorData = error?.response?.data;
      const requestUrl = error?.config?.url;
      const baseURL = error?.config?.baseURL;
      const fullUrl = baseURL ? `${baseURL}${requestUrl}` : requestUrl;
      
      console.error("[UserService] Email verification failed:");
      console.error("  Status:", status);
      console.error("  Error Data:", errorData);
      console.error("  Request URL:", requestUrl);
      console.error("  Full URL:", fullUrl);
      console.error("  Mount Path:", this.mountPath);
      
      // Enhance error message for 404
      if (status === 404) {
        const enhancedError = new Error("Verification service is temporarily unavailable. Please try again in a moment.");
        (enhancedError as any).response = error.response;
        (enhancedError as any).config = error.config;
        throw enhancedError;
      }

      // Attach user-facing message for 400 (invalid/expired code) so callers can show it reliably
      const apiMessage = errorData?.message;
      if (status === 400 && apiMessage) {
        const userError = new Error(apiMessage) as Error & { response?: any; config?: any };
        userError.response = error.response;
        userError.config = error.config;
        throw userError;
      }

      throw error;
    }
  }

  /** Send OTP for forgot password. Use type 'email' or 'phone' and pass the value in contact. */
  async sendForgotPasswordCode(contact: string, type: 'email' | 'phone'): Promise<{ message: string; email?: string; phone?: string; expiresIn: number }> {
    const payload = type === 'email' ? { email: contact } : { phone: contact };
    return await apiWithoutAuth.post(`${this.mountPath}/send-forgot-password-code`, payload);
  }

  async resetPassword(data: { email?: string; phone?: string; otp: string; newPassword: string }): Promise<{ message: string }> {
    return await apiWithoutAuth.post(`${this.mountPath}/reset-password`, data);
  }

  async deleteAccount(id: string): Promise<{ message: string; deleted: any }> {
    return await apiWithAuth.delete(`${this.mountPath}/${id}`) as { message: string; deleted: any };
  }

  /** Update authenticated user's email (OTP must be verified for newEmail first). */
  async updateEmail(newEmail: string, otp: string): Promise<{ message: string; email: string }> {
    return await apiWithAuth.post(`${this.mountPath}/update-email`, { newEmail, otp }) as { message: string; email: string };
  }

  /** Update authenticated user's phone (OTP must be verified for newPhone first). */
  async updatePhone(newPhone: string, otp: string): Promise<{ message: string; phone: string }> {
    return await apiWithAuth.post(`${this.mountPath}/update-phone`, { newPhone, otp }) as { message: string; phone: string };
  }

  /** Update authenticated user's password. Requires current password and new password. */
  async updatePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ message: string }> {
    return await apiWithAuth.put(`${this.mountPath}/${userId}/password`, {
      currentPassword,
      newPassword,
    }) as { message: string };
  }
}