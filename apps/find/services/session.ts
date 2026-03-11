import { apiWithAuth, apiWithoutAuth } from "./apiConfig";
import { IUser } from "@adipeli/shared-types/src/user";

export class Session {
    constructor(private readonly mountPath: string) {}
  
    /**
     * Adds a new session by exchanging authToken for accessToken
     * @param authToken The authentication token to validate
     * @param force If true, invalidates any conflicting sessions and forces the login
     * @returns Object containing the session token and user information
     */
    async add(authToken: string, force: boolean = false): Promise<{ token: string; user: IUser }> {
      return await apiWithoutAuth.post(`${this.mountPath}`, { authToken, force });
    }
  
    /**
     * Removes the session associated with the provided accessToken
     * @param accessToken The access token of the session to remove
     * @returns Promise that resolves when the session is successfully removed
     */
    async remove(): Promise<void> {
      await apiWithAuth.delete(`${this.mountPath}`);
    }
    
    
}