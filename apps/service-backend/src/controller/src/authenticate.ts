import express, { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { Exception } from '../../utils/src/exception';
import { authTokenizer } from '../../auth/src/tokenizers';
import Authenticator from '../../middleware/src/authenticator';
import { addGoogleStrategy, addLocalStrategy } from '../../auth/src/config';
import Crypt from '../../utils/src/crypt'; 
import { Models } from '../../models/src';
import { config } from '../../utils/src/config';
import { IOrganization } from '../../models/src/organization';
import { loginAttempt } from './helper/activityLoggers';

const crypt = new Crypt();
const router = express.Router();
const clientUrl = process.env.CLIENT_URL;

// Utility function to get the partner organization
export async function getPartner(req: Request): Promise<IOrganization> {
  let partner = (req as any).partner;
  if (partner) {
    return partner as IOrganization;
  }
  
  // Fallback to default organization
  partner = await req.models.organization.findOne({ partnerId: 'solveit' });

  if (!partner) {
    throw new Exception('Cannot determine associated or default partner organization');
  }
  return partner;
}

const checkUser = async (req: Request, username: string, password: string) => {

  const User = req.models.user;
  const organization = await getPartner(req);
  
  if (!User) {
    throw new Error('User model is not available.');
  }
  const user = await User.findOne({
    id: username,
    authType: 'local',
    orgId: organization._id.toString()
  }).select('+local');
  
  const local = user?.local;
  const isMatch = local && password && await crypt.compare(password, local.password);
  return isMatch ? (user && typeof user.toObject === 'function' ? user.toObject() : user) : null;
};

addLocalStrategy(checkUser);

// Local and Google Authentication Route /auth
router.post('/', async (req: Request, res: Response, next) => {
  const { authType, username, password, authToken } = req.body;
  const organization = await getPartner(req);
  
  try {
    switch (authType) {
      case 'local':
        passport.authenticate('local', { session: false }, async (err, user, info) => {

          if (err) {
            await loginAttempt(req, username, false, 'local', organization._id.toString(), 'Authentication error');
            return next(err);
          }
          if (!user) {
            await loginAttempt(req, username, false, 'local', organization._id.toString(), 'Incorrect credentials');
            return res.status(401).json({ message: info?.message || 'Authentication failed' });
          }

          await loginAttempt(req, user.id, true, 'local', organization._id.toString());

          // Generate an authToken (short-lived)
          const authToken = authTokenizer.generate({ userId: user.id, authType: user.authType, orgId: organization._id.toString() });

          // Return the authToken and user info (safely convert MongoDB document to plain object)
          res.json({ authToken, user: user && typeof user.toObject === 'function' ? user.toObject() : user });
        })(req, res, next);
        break;

      case 'google': {
        // Verify the provided authToken
        const authPayload = authTokenizer.verify(authToken);
      
        // Extract the userId from authPayload
        const userId = authPayload.userId;

        // Get the SolveIt user from the database
        const User = req.models.user; // Assuming req.models.user is set up
        const user = await User.findOne({ id: userId, authType: 'google', orgId: organization._id });
        
        if (!user) {
          await loginAttempt(req, userId, false, 'google', organization._id.toString(), 'User not found');
          return res.status(401).json({ message: 'User not found' });
        }

        await loginAttempt(req, user.id, true, 'google', organization._id.toString());
        // Generate a new authToken for the SolveIt user
        const newAuthToken = authTokenizer.generate({ userId: user.id, authType: user.authType, orgId: organization._id.toString(), });
        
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

//Sending the auth token and the user object to the client side where we use the /session route to ask for the access token

// Define callback URLs
const googleCallbackUrl = `${config("BASE_URL")}/api/v1/auth/google/callback`;
const googleSignupCallbackUrl = `${config("BASE_URL")}/api/v1/auth/google/signup/callback`;

// Register strategies
addGoogleStrategy('google', googleCallbackUrl);
addGoogleStrategy('googlesignup', googleSignupCallbackUrl);

//Google Login Routes
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${clientUrl}/home/login` }),
  async (req: Request, res: Response) => {
    const organization = await getPartner(req);
    const User = req.models.user;
    
    try {
      const { user, authToken } = req.user as any;

      if (!user.email) {
        await loginAttempt(req, user.userId, false, 'google', organization._id.toString(), 'Email missing in user profile');
        return res.reroute('/home/login');
      }

      let existingUser = await User.findOne({ id: user.userId });

      if (!existingUser) {
        await loginAttempt(req, user.userId, false, 'google', organization._id.toString(), 'User does not exist');
        return res.reroute('/home/login');
      }

      await loginAttempt(req, user.userId, true, 'google');

      // Use the generated authToken from the strategy
      res.reroute(`/auth/google/callback?authToken=${authToken}`);
    } catch (err) {
      console.error(err);
      res.reroute('/home/login');
    }
  }
);


// Google Sign-Up Routes
router.get('/google/signup', passport.authenticate('googlesignup', { scope: ['profile', 'email'] }));

router.get('/google/signup/callback',
  passport.authenticate('googlesignup', { session: false, failureRedirect: `${clientUrl}/home/signup` }),
  (req: Request, res: Response) => {

    if (!req.user) {
      return res.reroute('/home/login');
    }

    // Extract user and authToken1 from req.user
    const { user, authToken } = req.user as any;

    // Redirect to client with the profile and authToken1
    res.reroute(`/auth/google/signup/callback?authToken=${authToken}&profile=${encodeURIComponent(JSON.stringify(user))}`);
  }
);

// This route will be used to retrieve the user information
router.get('/', Authenticator, (req: Request, res: Response) => {
  try {
    // Return the user object
    return res.json({ user: req.user });
  } catch (err:any) {
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
});

export { router };