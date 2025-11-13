import { Request, Response, NextFunction } from 'express';
import logger from '../../utils/src/logger';

/**
 * Simple function to check if a session is valid
 * Currently a placeholder that always returns true
 */
export function isSessionValid(sessionId: string): boolean {
  return true;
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
  const userRole = (req.user as any).role || 'student';

  // Skip validation if sessionId is missing (shouldn't happen with proper authentication)
  if (!sessionId) {
    return next();
  }
  
  // Check if the session is still valid (non-async method for backward compatibility)
  const isValid = isSessionValid(sessionId);
  
  if (!isValid) {
    // Return 409 error code for invalidated sessions
    logger.warn(`Session validation: Invalid session detected for user ${userId}`);
    
    return res.status(409).json({
      error: true,
      code: 'SESSION_CONFLICT',
      message: 'Your session is no longer valid. Please log in again.'
    });
  }

  // Session is valid, continue
  next();
}

export default sessionValidator; 