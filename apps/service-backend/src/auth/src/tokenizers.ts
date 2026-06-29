import Tokenizer from '../../utils/src/jwt';
import { config } from '../../utils/src/config';
import { setting } from '../../utils/src/setting';
import { AccessPayload } from './session';

// Define the structure of the payloads
export type AuthTokenPayload = {
  userId: string; // profile.id of an authenticated google user in its callback; or userid of authenticated local solveit user
  authType: string;
};

// Create a single instance of Tokenizer for session management
const secret = config('AUTH_JWT_SECRET');
const authSetting = setting("authentication.authToken")
const accessSetting = setting("authentication.accessToken")
const encryptionKey = config('AUTH_ENCRYPTION_KEY');

// ponytail: dev phones keep AsyncStorage tokens across overnight restarts — 12h JWT was kicking users to login daily
const isProd = (process.env.NODE_ENV || "development") === "production";
const devAccessExpiresIn = process.env.DEV_ACCESS_TOKEN_EXPIRES_IN || "7d";
const accessJwtOptions = isProd
  ? accessSetting.jwtOptions
  : { ...accessSetting.jwtOptions, expiresIn: devAccessExpiresIn };

for (const [key, setting] of [["auth", authSetting], ["access", accessSetting]]) {
  if (!setting.jwtOptions?.expiresIn) {
    throw new Error(`${key}Token configuration error: expiresIn not defined`);
  }
}

export const authTokenizer = new Tokenizer<AuthTokenPayload>(
  secret,
  authSetting.jwtOptions,
  encryptionKey,
);

export const accessTokenizer = new Tokenizer<AccessPayload>(
  secret,
  accessJwtOptions,
  encryptionKey,
);