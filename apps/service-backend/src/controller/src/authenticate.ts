import express, { Request, Response } from 'express';
import passport from 'passport';
import { Exception } from '../../utils/src/exception';
import Authenticator from '../../middleware/src/authenticator';
import { addGoogleStrategy, addLocalStrategy } from '../../auth/src/config';
import Crypt from '../../utils/src/crypt';
import { config } from '../../utils/src/config';
import { IOrganization } from '@adipeli/shared-types/src/organization';
import { IUser } from '@adipeli/shared-types/user';
import { authTokenizer, accessTokenizer } from '../../auth/src/tokenizers';
import { addSession } from '../../auth/src/sessionManager';
import { generateUserCode } from './helper/userCode';
import { UserRole } from '@adipeli/shared-types/src/user';
import { normalizePhone } from './helper/otpManager';
const crypt = new Crypt();
const router = express.Router();

function getGoogleAudiences(): string[] {
  const envList = (process.env.GOOGLE_ALLOWED_AUDIENCES || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  return Array.from(
    new Set(
      [
        process.env.GOOGLE_WEB_CLIENT_ID,
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_ANDROID_CLIENT_ID,
        process.env.GOOGLE_IOS_CLIENT_ID,
        process.env.GOOGLE_ANDROID_CLIENT_ID_FIND,
        process.env.GOOGLE_IOS_CLIENT_ID_FIND,
        process.env.GOOGLE_ANDROID_CLIENT_ID_CARTSYNC,
        process.env.GOOGLE_IOS_CLIENT_ID_CARTSYNC,
        ...envList,
      ].filter(Boolean) as string[]
    )
  );
}

function getClientApp(req: Request): 'find' | 'cart-sync' | 'unknown' {
  const appFromBody = String((req.body as any)?.clientApp || '').toLowerCase();
  const appFromHeader = String((req.headers['x-client-app'] as string) || '').toLowerCase();
  const app = appFromBody || appFromHeader;

  if (app === 'find') return 'find';
  if (app === 'cart-sync' || app === 'cartsync') return 'cart-sync';
  return 'unknown';
}

// Utility function to get the partner organization
export async function getPartner(req: Request): Promise<IOrganization> {
  let partner = (req as any).partner;
  if (partner) {
    return partner as IOrganization;
  }

  // Fallback to default organization
  partner = await (req as any).models.organization.findOne({ partnerId: 'solveit' });

  if (!partner) {
    throw new Exception('Cannot determine associated or default partner organization');
  }
  return partner;
}

const checkUser = async (req: Request, username: string, password: string) => {
  const User = (req as any).models.user;


  if (!User) {
    throw new Error('User model is not available.');
  }
  const isEmail = typeof username === 'string' && username.includes('@');
  const normalizedUsername = isEmail
    ? (username as string).toLowerCase()
    : normalizePhone(username as string);
  const query = isEmail
    ? { email: normalizedUsername, authType: 'local' }
    : { phone: normalizedUsername, authType: 'local' };
  const user = await User.findOne(query).select('+local');

  if (!user) {
    // Diagnose: is there a user with that email/phone at all, but with a different authType?
    const anyUser = await User.findOne(
      isEmail ? { email: normalizedUsername } : { phone: normalizedUsername }
    ).select('authType role');
    if (anyUser) {
      console.log('[Auth][checkUser] No local-auth user found, but user exists with different authType', {
        username,
        authType: anyUser.authType,
        role: anyUser.role,
      });
    } else {
      console.log('[Auth][checkUser] No user found at all', { username });
    }
    return null;
  }

  const local = user.local;
  if (!local || !local.password) {
    console.log('[Auth][checkUser] Local user is missing local.password', {
      username,
      userId: user._id?.toString?.(),
      role: user.role,
    });
    return null;
  }

  const isMatch = await crypt.compare(password, local.password);
  if (!isMatch) {
    console.log('[Auth][checkUser] Password mismatch', { username });
    return null;
  }

  return user && typeof user.toObject === 'function' ? user.toObject() : user;
};

addLocalStrategy(checkUser);

// Local and Google Authentication Route /auth
router.post('/', async (req: Request, res: Response, next) => {
  const { authType, username, password, authToken } = req.body;
  // const organization = await getPartner(req);

  try {
    switch (authType) {
      case 'local':
        passport.authenticate('local', { session: false }, async (err: any, user: IUser, info: any) => {
          if (err || !user) {
            return res.status(401).json({ message: 'Invalid username or password' });
          }

          console.log('user', user);

          // Create a new session for the user
          const session = await addSession(req, user._id.toString(), { role: user.role }, user);

          // Generate access token properly signed with accessTokenizer and containing sessionId
          const authToken = accessTokenizer.generate({
            sessionId: session.sessionId,
            userId: user._id,
            authType: user.authType
          });

          res.json({ authToken, user });
        })(req, res, next);
        break;


      case 'google': {
        const { idToken } = req.body;
        const clientApp = getClientApp(req);
        const authLogContext: Record<string, any> = { clientApp };

        if (!idToken) {
          return res.status(400).json({ message: 'Missing idToken' });
        }

        // Verify the Google ID Token
        const { OAuth2Client } = require('google-auth-library');
        const audiences = getGoogleAudiences();
        if (!audiences.length) {
          return res.status(500).json({ message: 'Google OAuth audiences are not configured on server' });
        }
        const client = new OAuth2Client(audiences[0]);

        const ticket = await client.verifyIdToken({
          idToken: idToken,
          audience: audiences.length > 1 ? audiences : audiences[0],
        });
        const payload = ticket.getPayload();

        if (!payload) {
          throw new Exception("Invalid Google Token", Exception.Type.AuthFailed);
        }

        const googleId = payload.sub;
        const email = payload.email;
        const name = payload.name;
        const picture = payload.picture;
        const issuer = payload.iss;
        const emailVerified = payload.email_verified;
        authLogContext.email = email;
        authLogContext.issuer = issuer;

        if (!googleId || !email) {
          throw new Exception("Invalid Google token payload", Exception.Type.AuthFailed);
        }
        if (!emailVerified) {
          throw new Exception("Google email is not verified", Exception.Type.AuthFailed);
        }
        if (issuer !== 'accounts.google.com' && issuer !== 'https://accounts.google.com') {
          throw new Exception("Invalid Google token issuer", Exception.Type.AuthFailed);
        }

        const User = (req as any).models.user;
        const normalizedEmail = email.toLowerCase();

        // Existing linked Google account lookup (new + legacy fields).
        let user = await User.findOne({
          $or: [
            { googleSubject: googleId },
            { gmailRefreshToken: googleId },
            { 'auth.googleId': googleId },
          ],
        });

        if (!user) {
          const emailUser = await User.findOne({ email: normalizedEmail });
          if (emailUser) {
            // Professional-safe rule: do not auto-link local credentials implicitly.
            if (emailUser.authType === 'local') {
              console.warn('[Auth][Google] Link required for local account', authLogContext);
              return res.status(409).json({
                code: 'LINK_REQUIRED',
                message: 'Account exists with email/password. Sign in with password first, then link Google from settings.',
                email: normalizedEmail,
                userId: emailUser._id,
              });
            }
            user = emailUser;
          }
        }

        if (!user) {
          const role = clientApp === 'find' ? UserRole.CUSTOMER : UserRole.OWNER;
          const userCode = await generateUserCode(User, role);
          user = new User({
            name: name,
            email: normalizedEmail,
            authType: 'google',
            googleSubject: googleId,
            gmailRefreshToken: googleId,
            emailVerified: true,
            role,
            userCode,
            profile: {
              picture: picture
            }
          });
          await user.save();
          console.info('[Auth][Google] Created new user', { ...authLogContext, userId: user._id, role });
        } else {
          // Backward-compatible linking data hydration.
          if (!user.googleSubject) {
            user.googleSubject = googleId;
          }
          if (!user.gmailRefreshToken) {
            user.gmailRefreshToken = googleId;
          }
          await user.save();
          console.info('[Auth][Google] Logged in existing user', { ...authLogContext, userId: user._id, role: user.role });
        }

        // Optional app-level role safety on server side
        if (clientApp === 'find' && user.role !== UserRole.CUSTOMER) {
          throw new Exception('Access denied for Find app: only customer accounts are allowed.', Exception.Type.AuthFailed);
        }
        if (clientApp === 'cart-sync' && user.role === UserRole.CUSTOMER) {
          throw new Exception('Access denied for Cart-Sync app: customer accounts must use Find app.', Exception.Type.AuthFailed);
        }

        // Create a new session
        const session = await addSession(req, user._id.toString(), { role: user.role }, user);

        // Generate access token
        const newAuthToken = accessTokenizer.generate({
          sessionId: session.sessionId,
          userId: user._id,
          authType: user.authType
        });

        res.json({ authToken: newAuthToken, user: user && typeof user.toObject === 'function' ? user.toObject() : user });
        break;
      }

      default:
        return res.status(400).json({ message: 'Invalid authentication type' });
    }
  } catch (err) {
    next(err);
  }
});

// Define callback URLs
const googleCallbackUrl = `${config("BASE_URL")}/api/v1/auth/google/callback`;
const googleSignupCallbackUrl = `${config("BASE_URL")}/api/v1/auth/google/signup/callback`;

// Register strategies
addGoogleStrategy('google', googleCallbackUrl);
addGoogleStrategy('googlesignup', googleSignupCallbackUrl);

//Google Login Routes
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

// Google Sign-Up Routes
router.get('/google/signup', passport.authenticate('googlesignup', { scope: ['profile', 'email'] }));


// This route will be used to retrieve the user information
// Authenticator commented out temporarily - no auth required for now
// router.get('/', Authenticator, (req: Request, res: Response) => {
router.get('/', (req: Request, res: Response) => {
  try {
    // Return the user object (will be null/undefined without auth)
    return res.json({ user: req.user || null });
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : 'Unknown error';
    return res.status(500).json({ message: 'Server error', error });
  }
});

export { router };