import { Auth } from "./auth";
import { session } from "./sessionManager";
import { apiWithAuth } from "./utils";
import { User } from "./user";

const authService = new Auth("/auth");
const userService = new User("/users");

export {
    authService,
    userService,
    session,
    apiWithAuth
};
