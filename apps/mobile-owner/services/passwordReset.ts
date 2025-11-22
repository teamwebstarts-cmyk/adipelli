import { apiWithoutAuth } from "./utils";

export interface ForgotPasswordRequest {
  email: string;
  username: string;
}

export interface ForgotPasswordResponse {
  message: string;
  email: string;
  expiresIn: number;
}

export interface ResetPasswordRequest {
  email: string;
  username: string;
  otp: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
  userId: string;
}

export class PasswordReset {
  constructor(private readonly mountPath: string) {}

  async sendOTP(request: ForgotPasswordRequest): Promise<ForgotPasswordResponse> {
    return await apiWithoutAuth.post(`${this.mountPath}/forgot-password`, request);
  }

  async resetPassword(request: ResetPasswordRequest): Promise<ResetPasswordResponse> {
    return await apiWithoutAuth.post(`${this.mountPath}/reset-password`, request);
  }
} 