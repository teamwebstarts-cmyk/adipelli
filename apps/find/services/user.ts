import { apiWithAuth, apiWithoutAuth } from "./utils";
import {IUser, AuthType} from "@adipeli/shared-types/src/user"

export class User {
  constructor(private readonly mountPath: string) {}

  //FIXME: change this to apiWithAuth when selfService is split from userService
  async add(authType: AuthType, authDetails: { username: string; password?: string; googleId?: string }, userDetails: { [key: string]: any }): Promise<{ user: IUser; authToken: string }> {
    return await apiWithoutAuth.post(this.mountPath, { authType, authDetails, userDetails });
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

}