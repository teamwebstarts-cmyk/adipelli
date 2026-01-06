import { apiWithAuth, apiWithoutAuth } from "./utils";
import { AuthType, type IUser } from "@adipeli/shared-types/src/user";

export class Auth {
    constructor(private readonly mountPath: string) { }

    async authenticate(authType: AuthType, credentials: { [key: string]: any }): Promise<{ authToken: string; user: IUser }> {
        return await apiWithoutAuth.post(`${this.mountPath}`, { authType, ...credentials });
    }

    async getUserInfo() {
        return await apiWithAuth.get(`${this.mountPath}`);
    }
}
