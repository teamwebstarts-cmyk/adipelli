import express, { Request, Response } from 'express';
import { authTokenizer, accessTokenizer } from '../../auth/src/tokenizers';
import { json } from '../../middleware/src/middlewareFactory';
import { Exception } from "../../utils/src/exception";
import { 
  addSession, 
  removeSession, 
  checkSessionConflicts,
} from '../../auth/src/sessionManager';
import { AccessProfile, AccessPayload } from '../../auth/src/session';
import logger from '../../utils/src/logger';
import Authenticator from '../../middleware/src/authenticator';

const router = express.Router();

// Handler function for login with authToken
const login = async (req: Request) => {
  const { authToken, force } = req.body;

  try {
    // Verify the authToken
    const authPayload = authTokenizer.verify(authToken);

    // Find the user based on the userId and authType from the authToken
    const user = await (req as any).models.user.findOne({
      id: authPayload.userId,
      authType: authPayload.authType,
      orgId: authPayload.orgId
    }).populate('orgId');

    if (!user) {
      throw new Exception("No user with matching credentials");
    }

    // Get the user's role - defaults to student if not set
    const userRole = user.role || 'student';
    
    // Create access profile for the user
    const accessProfile: AccessProfile = {
      role: userRole
    };
      
    // Disable for load testing 
    await checkSessionConflicts(user._id.toString(), req, userRole, !!force);
    
    // Add a session for the user - use force flag if provided (async)
    // Safely convert MongoDB document to plain JavaScript object
    const plainUser = user && typeof user.toObject === 'function' ? user.toObject() : user;
    const session = await addSession(req, user._id.toString(), accessProfile, plainUser, !!force);
    
    // Create the access payload with just the sessionId
    const accessPayload: AccessPayload = {
      sessionId: session.sessionId
    };

    // Generate accessToken with just the sessionId
    const accessToken = accessTokenizer.generate(accessPayload);

    logger.info(`Login successful for user ${user._id}`);
    return { 
      token: accessToken, 
      user, 
    };
  } catch (err) {
    logger.warn('Login process: Error during login', err);
    if (err instanceof Exception && err.type === Exception.Type.InvalidData) {
      throw new Error('authToken has expired');
    } 
    else {
      throw new Exception('Failed to authenticate token', Exception.Type.InternalError);
    }
  }
};

// Handler function for logout
const logout = async (req: Request) => {
  if (!req.user) {
    return { message: 'No active session' };
  }

  const sessionId = (req.user as any).sessionId;
  if (!sessionId) {
    return { message: 'No active session' };
  }

  const success = await removeSession(sessionId);
  
  if (success) {
    logger.info(`Logout successful for session ${sessionId}`);
    return { message: 'Logout successful' };
  } else {
    logger.warn(`Failed to remove session ${sessionId}`);
    return { message: 'Session not found' };
  }
};

// Applying the json middleware to the routes
router.post('/', json(login));
// DELETE route for logout (protected - authentication required to identify which session to remove)
router.delete('/', Authenticator, json(logout));

export { router };
