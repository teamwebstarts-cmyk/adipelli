// Centralized API error handler that shows toast messages for all errors
// This ensures all API errors (401, 403, 500, etc.) are shown as toast messages

import { getUserFriendlyErrorMessage } from './errorHandler';
import { logger } from './logger';

// Store reference to feedback system that can be accessed from API interceptors
let feedbackSystem: any = null;

/**
 * Initialize API error handler with feedback system
 * This allows API interceptors to show toast messages
 */
export function initApiErrorHandler(feedback: any) {
  feedbackSystem = feedback;
}

/**
 * Handle API errors and show toast messages
 * This is called from API interceptors for all error responses
 */
export function handleApiError(error: any, showToast: boolean = true): string {
  const userMessage = getUserFriendlyErrorMessage(error);
  
  // Only log errors in debug mode (no console.error to UI)
  const status = error?.response?.status;
  logger.debug("[API Error Handler]", {
    status,
    url: error?.config?.url,
    message: userMessage,
  });
  
  // Show toast message if feedback system is available and showToast is true
  if (showToast && feedbackSystem) {
    try {
      feedbackSystem.error(userMessage);
    } catch (e) {
      // Silently fail if feedback system has issues
      logger.warn("[API Error Handler] Failed to show toast", e);
    }
  }
  
  return userMessage;
}

/**
 * Check if feedback system is initialized
 */
export function isFeedbackSystemReady(): boolean {
  return feedbackSystem !== null;
}

