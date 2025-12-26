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
const crypt = new Crypt();
const router = express.Router();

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
  const user = await User.findOne({
    email: username,
    authType: 'local',
  }).select('+local');

  console.log("user in checkUser", user, username)
  const local = user?.local;
  const isMatch = local && password && await crypt.compare(password, local.password);
  return isMatch ? (user && typeof user.toObject === 'function' ? user.toObject() : user) : null;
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
        // Verify the provided authToken
        const authPayload = authTokenizer.verify(authToken);

        // Extract the userId from authPayload
        const userId = authPayload.userId;

        // Get the SolveIt user from the database
        const User = (req as any).models.user; // Assuming req.models.user is set up
        const user = await User.findOne({ id: userId, authType: 'google' });

        if (!user) {
          return res.status(401).json({ message: 'User not found' });
        }

        // await loginAttempt(req, user.id, true, 'google', organization._id.toString());
        // Generate a new authToken for the SolveIt user
        const newAuthToken = authTokenizer.generate({ userId: user.id, authType: user.authType });

        // Return the new authToken and user info (safely convert MongoDB document to plain object)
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