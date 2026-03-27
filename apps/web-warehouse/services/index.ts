import { Auth } from "./auth";
import { session } from "./sessionManager";
import { apiWithAuth } from "./utils";
import { User } from "./user";
import { sendPasswordResetOTP, resetPasswordWithOTP } from "./passwordReset";

const authService = new Auth("/auth");
const userService = new User("/users");

export {
    authService,
    userService,
    session,
    apiWithAuth,
    sendPasswordResetOTP,
    resetPasswordWithOTP,
};

export { streakService } from "./streak";
