import express, { Request, Response } from 'express';
import { authTokenizer, accessTokenizer } from '../../auth/src/tokenizers';
import { json } from '../../middleware/src/middlewareFactory';
import { Exception } from "../../utils/src/exception";
import jwt from 'jsonwebtoken';
import { getAccessPayload } from '../../middleware/src/subscription/accessPayload'
import { logLoginActivity } from './helper/activityLoggers';
import { generateLoginAwards } from './awards';
import { 
  addSession, 
  removeSession, 
  getSessions,
  checkSessionConflicts,
  removeAllUserSessions
} from '../../auth/src/sessionManager';
import { AccessProfile, AccessPayload } from '../../auth/src/session';
import logger from '../../utils/src/logger';
import Authenticator from '../../middleware/src/authenticator';
import { calculateAttendanceUpdate } from '../../utils/src/attendanceUtils';

const router = express.Router();

// Handler function for login with authToken
const login = async (req: Request) => {
  const { authToken, force } = req.body;

  try {
    // Verify the authToken
    const authPayload = authTokenizer.verify(authToken);

    // Find the user based on the userId and authType from the authToken
    const user = await req.models.user.findOne({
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
    
    // Fetch offering IDs for the user
    const accessData = await getAccessPayload(req.models, user._id);
    if (accessData.offeringIds && accessData.offeringIds.length > 0) {
      accessProfile.offeringIds = accessData.offeringIds;
    }
    
    // Explicitly check for conflicting sessions before adding session
    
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

    // Create the activity log
    const activityLog = await logLoginActivity(
      user,
      req.models
    );

    // Mark attendance for the user using the new user-based system
    try {
      // Calculate new attendance values
      const attendanceUpdate = calculateAttendanceUpdate(user);
      
      // Update user with new attendance data
      await req.models.user.findByIdAndUpdate(
        user._id,
        { $set: attendanceUpdate },
        { new: true }
      );
      
      logger.info(`Attendance updated for user ${user._id} - Total Days: ${attendanceUpdate.totalAttendanceDays}`);
    } catch (error) {
      logger.error(`Error marking attendance for user ${user._id}:`, error);
      // Don't fail the login if attendance marking fails
    }

    const awards = await generateLoginAwards(user, req.models, activityLog);

    logger.info(`Login successful for user ${user._id}`);
    return { 
      token: accessToken, 
      user, 
      awards
    };
  } catch (err) {
    logger.warn('Login process: Error during login', err.message);
    if (err instanceof jwt.TokenExpiredError) {
      throw new Error('authToken has expired');
    } 
    else if (err instanceof Exception && err.type === Exception.Type.SessionConflict) {
      // Specifically propagate the session conflict error
      throw err;
    }
    else {
      throw new Error('Failed to authenticate token');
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
