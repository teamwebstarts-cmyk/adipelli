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

  // Email verification methods (public endpoints)
  async sendVerificationCode(email: string): Promise<{ message: string; email: string; expiresIn: number }> {
    return await apiWithoutAuth.post(`${this.mountPath}/send-verification-code`, { email });
  }

  async verifyEmail(email: string, otp: string): Promise<{ message: string; email: string; verified: boolean }> {
    return await apiWithoutAuth.post(`${this.mountPath}/verify-email`, { email, otp });
  }

  async resetPassword(data: { email: string; otp: string; newPassword: string }): Promise<{ message: string }> {
    return await apiWithoutAuth.post(`${this.mountPath}/reset-password`, data);
  }
}