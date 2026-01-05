import { apiWithoutAuth } from "./utils";
import { type IUser } from "@adipeli/shared-types/src/user";

export class User {
    constructor(private readonly mountPath: string) { }

    async register(userDetails: any): Promise<{ authToken: string; user: IUser }> {
        return await apiWithoutAuth.post(`${this.mountPath}`, { userDetails });
    }
}
