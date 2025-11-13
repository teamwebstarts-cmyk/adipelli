import Tokenizer from '../../utils/src/jwt'; 
import { config } from '../../utils/src/config'; 
import { setting } from '../../utils/src/setting';
import { AccessPayload } from './session';

// Define the structure of the payloads
export type AuthTokenPayload = {
  userId: string; // profile.id of an authenticated google user in its callback; or userid of authenticated local solveit user
  authType: string;
  orgId: string;
};

// Create a single instance of Tokenizer for session management
const secret = config('AUTH_JWT_SECRET');
const authSetting = setting("authentication.authToken")
const accessSetting = setting("authentication.accessToken")
const encryptionKey = config('AUTH_ENCRYPTION_KEY');

for (const [key, setting] of [["auth", authSetting], ["access", accessSetting]]) {
  if (!setting.jwtOptions?.expiresIn) {
    throw new Error(`${key}Token configuration error: expiresIn not defined`, setting);
  }
}

export const authTokenizer = new Tokenizer<AuthTokenPayload>(
  secret,
  authSetting.jwtOptions,
  encryptionKey,
);

export const accessTokenizer = new Tokenizer<AccessPayload>(
  secret,
  accessSetting.jwtOptions,
  encryptionKey,
);