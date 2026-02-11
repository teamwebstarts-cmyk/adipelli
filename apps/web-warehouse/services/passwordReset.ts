import { apiWithoutAuth } from './utils';

const mountPath = '/password-reset';

export interface ForgotPasswordResponse {
    message: string;
    email: string;
    expiresIn: number;
}

export interface ResetPasswordPayload {
    email: string;
    otp: string;
    newPassword: string;
}

export interface ResetPasswordResponse {
    message: string;
    email: string;
}

export async function sendPasswordResetOTP(email: string): Promise<ForgotPasswordResponse> {
    const normalized = email.trim().toLowerCase();
    return await apiWithoutAuth.post(`${mountPath}/forgot-password`, { email: normalized });
}

export async function resetPasswordWithOTP(payload: ResetPasswordPayload): Promise<ResetPasswordResponse> {
    const { email, otp, newPassword } = payload;
    return await apiWithoutAuth.post(`${mountPath}/reset-password`, {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
    });
}
