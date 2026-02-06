import { apiWithoutAuth, apiWithAuth } from "./utils";
import { UserRole, type IUser } from "@adipeli/shared-types/src/user";

export class User {
    constructor(private readonly mountPath: string) { }

    async register(userDetails: {
        role: UserRole;
        email: string;
        name: string;
        auth: { password: string };
        emailVerified: boolean;
        profile?: any;
    }): Promise<{ authToken: string; user: IUser }> {
        return await apiWithoutAuth.post(`${this.mountPath}`, { userDetails });
    }

    async sendVerificationCode(email: string): Promise<{ message: string; email: string; expiresIn: number }> {
        return await apiWithoutAuth.post(`${this.mountPath}/send-verification-code`, { email });
    }

    async verifyEmail(email: string, otp: string): Promise<{ message: string; email: string; verified: boolean }> {
        return await apiWithoutAuth.post(`${this.mountPath}/verify-email`, { email, otp });
    }

    async get(id: string): Promise<IUser> {
        return await apiWithAuth.get(`${this.mountPath}/${id}`);
    }

    async update(id: string, updates: Partial<IUser>): Promise<IUser> {
        return await apiWithAuth.put(`${this.mountPath}/${id}`, updates);
    }
}

const userMountPath = "users";
export const userService = new User(userMountPath);
