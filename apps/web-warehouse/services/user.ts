import { apiWithoutAuth, apiWithAuth } from "./utils";
import { UserRole, type IUser } from "@adipeli/shared-types/src/user";

export class User {
    constructor(private readonly mountPath: string) { }

    async register(userDetails: any): Promise<{ authToken: string; user: IUser }> {
        return await apiWithoutAuth.post(`${this.mountPath}`, { userDetails });
    }

    async sendVerificationCode(email: string): Promise<any> {
        return await apiWithoutAuth.post(`${this.mountPath}/send-verification-code`, { email });
    }

    async verifyEmail(email: string, otp: string): Promise<any> {
        return await apiWithoutAuth.post(`${this.mountPath}/verify-email`, { email, otp });
    }

    /** Invite a user of the same role (warehouse/manufacturer/admin) - sets createdBy */
    async inviteUser(userDetails: {
        role: UserRole;
        email: string;
        name: string;
        auth: { password: string };
        emailVerified: boolean;
        profile?: any;
    }): Promise<{ authToken: string; user: IUser }> {
        return await apiWithAuth.post(`${this.mountPath}/invite-admin`, { userDetails });
    }

    async get(id: string): Promise<IUser> {
        return await apiWithAuth.get(`${this.mountPath}/${id}`);
    }

    async update(id: string, updates: Partial<IUser>): Promise<IUser> {
        return await apiWithAuth.put(`${this.mountPath}/${id}`, updates);
    }

    async getCreatedByMe(): Promise<Array<IUser & { tempPassword?: string }>> {
        return await apiWithAuth.get(`${this.mountPath}/created-by-me`);
    }

    async updatePassword(id: string, passwords: { currentPassword: string; newPassword: string }): Promise<{ message: string }> {
        return await apiWithAuth.put(`${this.mountPath}/${id}/password`, passwords);
    }
}
