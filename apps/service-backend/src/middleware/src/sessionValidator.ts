import { Request, Response, NextFunction } from 'express';
import logger from '../../utils/src/logger';
import { getSession } from '../../auth/src/sessionManager';

/** Returns false when the session id is missing, expired, or revoked from the store. */
export async function isSessionValid(sessionId: string): Promise<boolean> {
  if (!sessionId) return false;
  const session = await getSession(sessionId);
  return session !== null;
}

/**
 * Middleware to validate user sessions
 * This middleware checks if the current session is still valid
 * If the session is invalid, it will return a 409 error for session conflicts
 */
export function sessionValidator(req: Request, res: Response, next: NextFunction) {
  // Skip session validation if no user is authenticated
  if (!req.user) {
    return next();
  }

  const userId = (req.user as any)._id.toString();
  const sessionId = (req.user as any).sessionId;

  // Skip validation if sessionId is missing (shouldn't happen with proper authentication)
  if (!sessionId) {
    return next();
  }
  
  isSessionValid(sessionId)
    .then((isValid) => {
      if (!isValid) {
        logger.warn(`Session validation: Invalid session detected for user ${userId}`);
        return res.status(409).json({
          error: true,
          code: 'SESSION_CONFLICT',
          message: 'Your session is no longer valid. Please log in again.',
        });
      }
      next();
    })
    .catch(next);
}

export default sessionValidator; 