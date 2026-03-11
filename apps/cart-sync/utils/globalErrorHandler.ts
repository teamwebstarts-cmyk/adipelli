// Global error handler to intercept errors and show toast messages
// This prevents errors from showing as system error overlays

import { ErrorUtils } from 'react-native';
import { getUserFriendlyErrorMessage } from './errorHandler';

// Store reference to feedback system
let feedbackSystem: any = null;

// Declare global for unhandled promise rejections
declare const global: typeof globalThis & { onunhandledrejection?: ((event: any) => void) | null };

/**
 * Initialize global error handler with feedback system
 */
export function initGlobalErrorHandler(feedback: any) {
  feedbackSystem = feedback;

  // Override React Native's error handler
  const originalHandler = ErrorUtils.getGlobalHandler();
  
  ErrorUtils.setGlobalHandler((error: Error, isFatal?: boolean) => {
    // Check if this is a navigation-related error - suppress these completely
    const errorMessage = error.message || error.toString() || '';
    const isNavigationError = 
      errorMessage.includes('NAVIGATE') ||
      errorMessage.includes('navigation') ||
      errorMessage.includes('payload') ||
      errorMessage.includes('No route found') ||
      errorMessage.includes('navigation state') ||
      error.name === 'NavigationError';
    
    const isMaxUpdateDepthError = errorMessage.includes('Maximum update depth exceeded');
    
    // If it's a navigation error or max update depth, silently ignore - don't show toast (avoids more updates)
    if (isNavigationError || isMaxUpdateDepthError) {
      if (__DEV__) {
        console.log('[Global Error Handler] Error suppressed:', errorMessage.substring(0, 80));
      }
      // Don't call original handler, don't show toast - just silently handle it
      return;
    }
    
    // Get user-friendly error message for non-navigation errors
    const userMessage = getUserFriendlyErrorMessage(error);
    
    // Log error for debugging (use console.warn to avoid error overlay)
    if (__DEV__) {
      console.warn('[Global Error Handler]', {
        message: error.message,
        stack: error.stack,
        isFatal,
      });
    }
    
    // Show toast message if feedback system is available (only for non-navigation, non-update-depth errors)
    if (feedbackSystem && !isNavigationError && !isMaxUpdateDepthError) {
      try {
        feedbackSystem.error(userMessage);
      } catch (e) {
        // Silently fail if feedback system has issues
      }
    }
    
    // Call original handler for critical errors (but don't show overlay)
    // In production, we still want to log fatal errors but not show UI overlay
    if (isFatal && !isNavigationError && !isMaxUpdateDepthError) {
      // Log fatal errors but prevent UI overlay
      if (__DEV__) {
        originalHandler(error, false); // Pass false to prevent overlay
      } else {
        // In production, just log to console
        console.warn('[Fatal Error]', error.message, error.stack);
      }
    }
  });

  // Also handle unhandled promise rejections (which can trigger error overlays)
  // React Native has a global object available
  if (typeof globalThis !== 'undefined' || (typeof global !== 'undefined')) {
    const globalObj = typeof globalThis !== 'undefined' ? globalThis : (global as any);
    const originalUnhandledRejection = globalObj.onunhandledrejection;
    
    globalObj.onunhandledrejection = (event: any) => {
      const reason = event?.reason || event;
      const errorMessage = reason?.message || reason?.toString() || '';
      
      // Check if this is a navigation-related rejection - suppress it
      const isNavigationRejection = 
        errorMessage.includes('NAVIGATE') ||
        errorMessage.includes('navigation') ||
        errorMessage.includes('payload') ||
        errorMessage.includes('No route found');
      
      if (isNavigationRejection) {
        if (__DEV__) {
          console.log('[Global Error Handler] Navigation rejection suppressed:', errorMessage);
        }
        // Prevent the default error overlay
        event?.preventDefault?.();
        return;
      }
      
      // For other rejections, call original handler or show toast
      if (originalUnhandledRejection) {
        originalUnhandledRejection(event);
      } else if (feedbackSystem) {
        try {
          feedbackSystem.error('An unexpected error occurred');
        } catch (e) {
          // Silently fail
        }
      }
    };
  }
}

/**
 * Intercept console.error to prevent error overlay
 * Note: This is a best-effort approach. React Native's error overlay
 * is triggered by certain patterns, so we try to avoid them.
 */
export function interceptConsoleErrors() {
  const originalConsoleError = console.error;
  
  console.error = (...args: any[]) => {
    // Check if this is a navigation-related error - suppress it completely
    const firstArg = args[0];
    const errorMessage = typeof firstArg === 'string' 
      ? firstArg 
      : firstArg?.message || firstArg?.toString() || '';
    
    const isNavigationError = 
      errorMessage.includes('NAVIGATE') ||
      errorMessage.includes('navigation') ||
      errorMessage.includes('payload') ||
      errorMessage.includes('No route found') ||
      errorMessage.includes('navigation state') ||
      errorMessage.includes('The action') ||
      errorMessage.includes('Maximum update depth exceeded');
    
    // If it's a navigation error, completely suppress it - don't log at all
    if (isNavigationError) {
      if (__DEV__) {
        // Only log in dev mode for debugging, but don't trigger error overlay
        console.log('[Console Error Interceptor] Navigation error suppressed:', errorMessage);
      }
      // Don't call original console.error - completely suppress it
      return;
    }
    
    // For non-navigation errors, log using warn to avoid triggering error overlay
    // This prevents the red error bar from appearing at the bottom
    console.warn('[Error Logged]', ...args);
    
    // Still call original for compatibility with debugging tools in dev mode
    // but wrap in try-catch to prevent any issues
    if (__DEV__) {
      try {
        // Use a different format to avoid triggering overlay
        if (typeof firstArg === 'string') {
          originalConsoleError('[LOGGED]', ...args);
        } else {
          originalConsoleError(...args);
        }
      } catch (e) {
        // Silently fail if there's an issue
      }
    }
  };
}

