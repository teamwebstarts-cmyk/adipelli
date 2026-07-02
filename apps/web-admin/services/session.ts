import { apiWithAuth, apiWithoutAuth } from "./utils";
import type { IUser } from "@adipeli/shared-types/src/user";

/** Exchange short-lived authToken from POST /auth for access token (sessionId JWT). */
export class SessionApi {
  constructor(private readonly mountPath: string) { }

  async add(
    authToken: string,
    force: boolean = false
  ): Promise<{ token: string; user: IUser }> {
    return await apiWithoutAuth.post(`${this.mountPath}`, { authToken, force });
  }

  async remove(): Promise<void> {
    await apiWithAuth.delete(`${this.mountPath}`);
  }
}

export const sessionService = new SessionApi("session");
