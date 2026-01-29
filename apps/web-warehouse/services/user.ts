import { apiWithoutAuth } from "./utils";
import { type IUser } from "@adipeli/shared-types/src/user";

export class User {
    constructor(private readonly mountPath: string) { }

    async register(userDetails: any): Promise<{ authToken: string; user: IUser }> {
        return await apiWithoutAuth.post(`${this.mountPath}`, { userDetails });
    }

    async sendVerificationCode(email: string): Promise<any> {
        // Note: The backend route is explicitly defined as /users/send-verification-code
        // effectively making it relative to the base URL, not the router mount path if we used mountPath
        // However, the service is initialized with mountPath = "/users"
        // So this.mountPath is "/users"
        // The endpoint is POST /users/send-verification-code
        // So we should verify if apiWithoutAuth base URL includes /api/v1
        // If base is .../api/v1, then .post(`${this.mountPath}/send-verification-code`) results in .../api/v1/users/send-verification-code
        return await apiWithoutAuth.post(`${this.mountPath}/send-verification-code`, { email });
    }

    async verifyEmail(email: string, otp: string): Promise<any> {
        return await apiWithoutAuth.post(`${this.mountPath}/verify-email`, { email, otp });
    }
}
