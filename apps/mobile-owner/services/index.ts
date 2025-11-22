// Import entity modules

import { User } from "./user";
import { Auth } from "./auth";
import { Session } from "./session";

export * from "./utils";

// Define mount paths
const userMountPath = "users";
const authMountPath = "auth";
const sessionMountPath = "session";


// Export APIs centrally

export const userService = new User(userMountPath);
export const authService = new Auth(authMountPath);
export const sessionService = new Session(sessionMountPath)

