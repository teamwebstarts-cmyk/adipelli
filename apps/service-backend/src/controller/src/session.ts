import express, { Request, Response } from 'express';
import mongoose from 'mongoose';
import { authTokenizer, accessTokenizer } from '../../auth/src/tokenizers';
import { json } from '../../middleware/src/middlewareFactory';
import { Exception } from "../../utils/src/exception";
import { 
  addSession, 
  removeSession, 
  removeAllUserSessions,
  getSessions,
} from '../../auth/src/sessionManager';
import { AccessProfile, AccessPayload } from '../../auth/src/session';
import logger from '../../utils/src/logger';
import Authenticator from '../../middleware/src/authenticator';

const router = express.Router();

// Helper to convert string to ObjectId safely
function toObjectId(id: string): mongoose.Types.ObjectId | string {
  try {
    return new mongoose.Types.ObjectId(id);
  } catch (e) {
    return id;
  }
}

// Helper function to persist session to MongoDB
async function persistSession(req: Request, sessionId: string, userId: string) {
  try {
    const Session = (req as any).models.session;
    if (!Session) return;

    const deviceIdHeader = req.headers['device-id'];
    const deviceId = typeof deviceIdHeader === 'string' 
      ? deviceIdHeader 
      : Array.isArray(deviceIdHeader) ? deviceIdHeader[0] : undefined;

    // Get device info from custom headers
    const getHeader = (name: string): string | undefined => {
      const value = req.headers[name];
      return typeof value === 'string' ? value : Array.isArray(value) ? value[0] : undefined;
    };

    // Convert userId to ObjectId for proper storage
    const objectIdUserId = toObjectId(userId);

    // Create or update session in MongoDB
    await Session.findOneAndUpdate(
      { jwtId: sessionId },
      {
        userId: objectIdUserId,
        deviceId: deviceId || getHeader('x-device-name'),
        jwtId: sessionId,
        lastSeenAt: new Date(),
      },
      { upsert: true, new: true }
    );
    
    logger.info(`[Session] Persisted session to MongoDB for user ${userId}`);
  } catch (error) {
    logger.warn('Failed to persist session to MongoDB', error);
  }
}

// Helper function to remove session from MongoDB
async function removePersistedSession(req: Request, sessionId: string) {
  try {
    const Session = (req as any).models.session;
    if (!Session) return;

    await Session.findOneAndDelete({ jwtId: sessionId });
  } catch (error) {
    logger.warn('Failed to remove persisted session from MongoDB', error);
  }
}

// Handler function for login with authToken
const login = async (req: Request) => {
  const { authToken, force } = req.body;

  try {
    // Verify the authToken
    const authPayload = authTokenizer.verify(authToken);

    // Find the user based on the userId from the authToken
    const user = await (req as any).models.user.findById(authPayload.userId);

    if (!user) {
      throw new Exception("No user with matching credentials", Exception.Type.NotFound);
    }

    // Get the user's role
    const userRole = user.role || 'customer';
    
    // Create access profile for the user
    const accessProfile: AccessProfile = {
      role: userRole
    };
      
    const userId = user._id.toString();
    const SessionModel = (req as any).models.session;
    
    // Check for existing sessions
    const existingSessions = await getSessions(userId);
    const now = new Date();
    const activeSessions = existingSessions.filter(s => s.expireAt > now);
    
    // Also check MongoDB for persisted sessions
    let mongoSessions: any[] = [];
    if (SessionModel) {
      // Query by ObjectId (primary) and string (fallback for legacy data)
      const objectIdUserId = toObjectId(userId);
      mongoSessions = await SessionModel.find({ 
        $or: [
          { userId: objectIdUserId },
          { userId: userId }
        ]
      }).lean();
      
      logger.info(`[Login] Found ${mongoSessions.length} MongoDB sessions for user ${userId}`);
    }
    
    const hasExistingSessions = activeSessions.length > 0 || mongoSessions.length > 0;
    
    // If there are existing sessions and force is not true, return session conflict
    if (hasExistingSessions && !force) {
      // Get device info for the existing session
      const existingSessionInfo = activeSessions[0] || null;
      const mongoSessionInfo = mongoSessions[0] || null;
      
      logger.info(`[Login] Session conflict detected for user ${userId}. Active sessions: ${activeSessions.length}, MongoDB sessions: ${mongoSessions.length}`);
      
      throw new Exception(
        'Another session is already active',
        Exception.Type.SessionConflict,
        {
          userId,
          existingSession: existingSessionInfo ? {
            device: existingSessionInfo.device,
            createdAt: existingSessionInfo.createdAt,
            expireAt: existingSessionInfo.expireAt
          } : mongoSessionInfo ? {
            deviceId: mongoSessionInfo.deviceId,
            lastSeenAt: mongoSessionInfo.lastSeenAt
          } : null,
          message: 'You are already logged in on another device. Choose an option to continue.'
        }
      );
    }
    
    // If force is true, clear all existing sessions first
    if (force) {
      try {
        // Remove all existing sessions from in-memory store
        await removeAllUserSessions(userId);
        
        // Also remove from MongoDB - ALWAYS do this on force login
        if (SessionModel) {
          const objectIdUserId = toObjectId(userId);
          const deleteResult = await SessionModel.deleteMany({ 
            $or: [
              { userId: objectIdUserId },
              { userId: userId }
            ]
          });
          logger.info(`[Login] Force login: Deleted ${deleteResult.deletedCount} MongoDB sessions for user ${userId}`);
        }
        logger.info(`[Login] Force login: Cleared all existing sessions for user ${userId}`);
      } catch (clearError) {
        // Log but don't fail login if session clearing fails
        logger.warn(`[Login] Error clearing existing sessions for user ${userId}:`, clearError);
      }
    }
    
    // Safely convert MongoDB document to plain JavaScript object
    const plainUser = user && typeof user.toObject === 'function' ? user.toObject() : user;
    const session = await addSession(req, userId, accessProfile, plainUser, force);
    
    // Persist session to MongoDB for management and analytics
    await persistSession(req, session.sessionId, user._id.toString());
    
    // Create the access payload with just the sessionId
    const accessPayload: AccessPayload = {
      sessionId: session.sessionId
    };

    // Generate accessToken with just the sessionId
    const accessToken = accessTokenizer.generate(accessPayload);

    logger.info(`Login successful for user ${user._id}`);
    return { 
      token: accessToken, 
      user: {
        _id: user._id,
        role: user.role,
        email: user.email,
        phone: user.phone,
        name: user.name
      }
    };
  } catch (err) {
    logger.warn('Login process: Error during login', err);
    if (err instanceof Exception && err.type === Exception.Type.InvalidData) {
      throw new Exception('authToken has expired', Exception.Type.InvalidData);
    } 
    else if (err instanceof Exception) {
      throw err;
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

  // Extract userId from req.user (could be _id or userId field)
  const userId = (req.user as any)._id?.toString() || 
                 (req.user as any).userId?.toString() || 
                 (req.user as any).id?.toString();
  
  let sessionId: string | null = null;
  
  // Extract sessionId from the JWT token (it's not on req.user)
  if (req.headers.authorization) {
    try {
      const token = req.headers.authorization.replace('Bearer ', '');
      const decryptedPayload = accessTokenizer.verify(token);
      sessionId = (decryptedPayload as AccessPayload).sessionId;
      logger.info(`[Logout] Extracted sessionId from token: ${sessionId}`);
    } catch (error) {
      logger.warn('[Logout] Could not extract sessionId from token:', error);
    }
  }

  let removedCount = 0;
  
  // If we have a specific sessionId, remove that one first
  if (sessionId) {
    const success = await removeSession(sessionId);
    if (success) {
      removedCount++;
      // Also remove from MongoDB
      await removePersistedSession(req, sessionId);
      logger.info(`[Logout] Removed session ${sessionId} from in-memory store and MongoDB`);
    } else {
      logger.warn(`[Logout] Session ${sessionId} not found in in-memory store (may have expired)`);
    }
  }
  
  // CRITICAL: Remove ALL sessions for this user to prevent conflicts on next login
  // This ensures that when they login again, there won't be any leftover sessions
  if (userId) {
    try {
      logger.info(`[Logout] Removing all sessions for user ${userId}`);
      
      // Remove all from in-memory store
      const allRemoved = await removeAllUserSessions(userId);
      logger.info(`[Logout] Removed all sessions from in-memory store for user ${userId}, result: ${allRemoved}`);
      
      // Also remove all from MongoDB
      const Session = (req as any).models.session;
      if (Session) {
        const objectIdUserId = toObjectId(userId);
        
        // First check how many sessions exist
        const existingCount = await Session.countDocuments({ 
          $or: [
            { userId: objectIdUserId },
            { userId: userId }
          ]
        });
        logger.info(`[Logout] Found ${existingCount} MongoDB sessions for user ${userId}`);
        
        const mongoResult = await Session.deleteMany({ 
          $or: [
            { userId: objectIdUserId },
            { userId: userId }
          ]
        });
        logger.info(`[Logout] Deleted ${mongoResult.deletedCount} sessions from MongoDB for user ${userId}`);
      }
    } catch (error) {
      logger.error('[Logout] Error removing all user sessions:', error);
    }
  } else {
    logger.warn('[Logout] Could not determine userId, cannot remove all user sessions');
  }
  
  // Always return success if we have a user (even if session wasn't found, we cleared everything)
  if (userId) {
    return { 
      message: 'Logout successful', 
      sessionsRemoved: removedCount,
      allSessionsCleared: true
    };
  } else {
    return { message: 'Logout completed (user info not available)' };
  }
};

// Get all sessions for a user (admin/user management)
const getUserSessions = async (req: Request) => {
  const { userId } = req.params;
  const Session = (req as any).models.session;

  if (!userId) {
    throw new Exception("User ID is required", Exception.Type.InvalidParam);
  }

  const sessions = await Session.find({ userId })
    .populate('userId', 'name email')
    .sort({ lastSeenAt: -1 });

  return sessions;
};

// Get session details by ID
const getSessionById = async (req: Request) => {
  const { id } = req.params;
  const Session = (req as any).models.session;

  const session = await Session.findById(id)
    .populate('userId', 'name email phone');

  if (!session) {
    throw new Exception("Session not found", Exception.Type.NotFound);
  }

  return session;
};

// Get all sessions (admin)
const getAllSessions = async (req: Request) => {
  const Session = (req as any).models.session;
  const { userId, deviceId, limit } = req.query;

  // Build filter object
  const filter: any = {};
  if (userId) filter.userId = userId;
  if (deviceId) filter.deviceId = deviceId;

  const queryLimit = limit ? parseInt(limit as string) : 50;

  const sessions = await Session.find(filter)
    .populate('userId', 'name email')
    .sort({ lastSeenAt: -1 })
    .limit(queryLimit);

  return sessions;
};

// Update session last seen
const updateSessionActivity = async (req: Request) => {
  const { id } = req.params;
  const Session = (req as any).models.session;

  const session = await Session.findById(id);
  if (!session) {
    throw new Exception("Session not found", Exception.Type.NotFound);
  }

  session.lastSeenAt = new Date();
  await session.save();

  return { message: "Session activity updated", lastSeenAt: session.lastSeenAt };
};

// Revoke a specific session (admin/user)
const revokeSession = async (req: Request) => {
  const { id } = req.params;
  const Session = (req as any).models.session;

  const session = await Session.findById(id);
  if (!session) {
    throw new Exception("Session not found", Exception.Type.NotFound);
  }

  // Remove from in-memory store if exists
  await removeSession(session.jwtId);

  // Remove from MongoDB
  await Session.findByIdAndDelete(id);

  return { message: "Session revoked successfully", _id: id };
};

// Revoke all sessions for a user (admin/user)
const revokeAllUserSessions = async (req: Request) => {
  const { userId } = req.params;
  const Session = (req as any).models.session;

  if (!userId) {
    throw new Exception("User ID is required", Exception.Type.InvalidParam);
  }

  // Get all sessions for this user
  const sessions = await Session.find({ userId });

  // Remove each from in-memory store
  for (const session of sessions) {
    await removeSession(session.jwtId);
  }

  // Remove all from MongoDB
  const result = await Session.deleteMany({ userId });

  return { 
    message: "All user sessions revoked successfully", 
    deletedCount: result.deletedCount 
  };
};

// Get session count by user
const getSessionCount = async (req: Request) => {
  const { userId } = req.params;
  const Session = (req as any).models.session;

  if (!userId) {
    throw new Exception("User ID is required", Exception.Type.InvalidParam);
  }

  const count = await Session.countDocuments({ userId });

  return { userId, sessionCount: count };
};

// Cleanup expired sessions (maintenance endpoint)
const cleanupExpiredSessions = async (req: Request) => {
  const Session = (req as any).models.session;

  // MongoDB TTL index handles this automatically, but we can manually trigger cleanup
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const result = await Session.deleteMany({
    lastSeenAt: { $lt: thirtyDaysAgo }
  });

  return { 
    message: "Expired sessions cleaned up", 
    deletedCount: result.deletedCount 
  };
};

// Auth routes (existing)
router.post('/', json(login));
router.delete('/', Authenticator, json(logout));

// Session management routes (new - all protected)
router.get('/list', Authenticator, json(getAllSessions));
router.get('/user/:userId', Authenticator, json(getUserSessions));
router.get('/user/:userId/count', Authenticator, json(getSessionCount));
router.get('/:id', Authenticator, json(getSessionById));
router.put('/:id/activity', Authenticator, json(updateSessionActivity));
router.delete('/:id/revoke', Authenticator, json(revokeSession));
router.delete('/user/:userId/revoke-all', Authenticator, json(revokeAllUserSessions));
router.post('/cleanup', Authenticator, json(cleanupExpiredSessions));

export { router };
