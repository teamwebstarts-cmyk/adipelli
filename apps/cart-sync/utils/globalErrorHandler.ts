// Global error handler to intercept errors and show toast messages
// This prevents errors from showing as system error overlays

import { ErrorUtils } from 'react-native';
import { getUserFriendlyErrorMessage } from './errorHandler';

// Store reference to feedback system
let feedbackSystem: any = null;

/**
 * Initialize global error handler with feedback system
 */
export function initGlobalErrorHandler(feedback: any) {
  feedbackSystem = feedback;

  // Override React Native's error handler
  const originalHandler = ErrorUtils.getGlobalHandler();
  
  ErrorUtils.setGlobalHandler((error: Error, isFatal?: boolean) => {
    // Get user-friendly error message
    const userMessage = getUserFriendlyErrorMessage(error);
    
    // Log error for debugging (use console.warn to avoid error overlay)
    if (__DEV__) {
      console.warn('[Global Error Handler]', {
        message: error.message,
        stack: error.stack,
        isFatal,
      });
    }
    
    // Show toast message if feedback system is available
    if (feedbackSystem) {
      try {
        feedbackSystem.error(userMessage);
      } catch (e) {
        // Silently fail if feedback system has issues
      }
    }
    
    // Call original handler for critical errors (but don't show overlay)
    // In production, we still want to log fatal errors but not show UI overlay
    if (isFatal) {
      // Log fatal errors but prevent UI overlay
      if (__DEV__) {
        originalHandler(error, false); // Pass false to prevent overlay
      } else {
        // In production, just log to console
        console.warn('[Fatal Error]', error.message, error.stack);
      }
    }
  });
}

/**
 * Intercept console.error to prevent error overlay
 * Note: This is a best-effort approach. React Native's error overlay
 * is triggered by certain patterns, so we try to avoid them.
 */
export function interceptConsoleErrors() {
  // Only intercept in non-production to avoid breaking production error tracking
  if (!__DEV__) {
    return;
  }

  const originalConsoleError = console.error;
  
  console.error = (...args: any[]) => {
    // Log to console using warn to avoid triggering error overlay
    // This prevents the red error bar from appearing at the bottom
    console.warn('[Error Logged]', ...args);
    
    // Still call original for compatibility with debugging tools
    // but wrap in try-catch to prevent any issues
    try {
      // Use a different format to avoid triggering overlay
      if (args.length > 0 && typeof args[0] === 'string') {
        originalConsoleError('[LOGGED]', ...args);
      } else {
        originalConsoleError(...args);
      }
    } catch (e) {
      // Silently fail if there's an issue
    }
  };
}

