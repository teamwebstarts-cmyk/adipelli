import express, { Request, Response } from 'express';
import passport from 'passport';
import { Exception } from '../../utils/src/exception';
import Authenticator from '../../middleware/src/authenticator';
import { addGoogleStrategy, addLocalStrategy } from '../../auth/src/config';
import Crypt from '../../utils/src/crypt'; 
import { config } from '../../utils/src/config';
import { IOrganization } from '@adipeli/shared-types/src/organization';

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
    id: username,
    authType: 'local',
  }).select('+local');
  
  const local = user?.local;
  const isMatch = local && password && await crypt.compare(password, local.password);
  return isMatch ? (user && typeof user.toObject === 'function' ? user.toObject() : user) : null;
};

addLocalStrategy(checkUser);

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