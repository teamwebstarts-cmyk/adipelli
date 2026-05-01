// Error handling utility for user-friendly error messages
import { logger } from './logger';

/**
 * Converts technical error messages to user-friendly messages
 */
export function getUserFriendlyErrorMessage(error: any): string {
  // If it's already a user-friendly string, return it
  if (typeof error === 'string') {
    return error;
  }

  // Handle Axios errors
  if (error?.response) {
    const status = error.response.status;
    const data = error.response.data;
    const serverCode = typeof data?.code === 'string' ? data.code : '';
    const validationMessages =
      Array.isArray(data?.errors) && data.errors.length > 0
        ? data.errors
            .map((e: { message?: string }) => (typeof e?.message === 'string' ? e.message : ''))
            .filter(Boolean)
            .join(' ')
        : '';

    const CODE_FALLBACKS: Record<string, string> = {
      TOKEN_EXPIRED: 'Your session has expired. Please log in again.',
      UNAUTHORIZED: 'Please log in to continue.',
      SESSION_CONFLICT: "You're already signed in on another device.",
      FORBIDDEN: "You don't have permission to do that.",
      NOT_FOUND: "We couldn't find that.",
      DUPLICATE_KEY: 'That value is already in use.',
      VALIDATION_FAILED: 'Please check your input and try again.',
      INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
    };

    const serverMessage =
      validationMessages ||
      (typeof data?.message === 'string' ? data.message : '') ||
      (typeof data?.description === 'string' ? data.description : '') ||
      (typeof data?.error === 'string' ? data.error : '') ||
      (serverCode && CODE_FALLBACKS[serverCode] ? CODE_FALLBACKS[serverCode] : '');
    const url = error?.config?.url || '';
    const isPublicAuthRequest =
      url.includes('auth') ||
      url.includes('password-reset') ||
      url.includes('send-verification-code') ||
      url.includes('verify-email') ||
      url.includes('verify-phone');

    // Map HTTP status codes to user-friendly messages
    switch (status) {
      case 400:
        return serverMessage || 'Invalid request. Please check your input and try again.';
      case 401:
        if (isPublicAuthRequest && serverMessage) {
          return serverMessage;
        }
        return 'Your session has expired. Please log in again.';
      case 403:
        return serverMessage || 'You don\'t have permission to perform this action.';
      case 404:
        return serverMessage || 'The requested resource was not found.';
      case 409:
        return serverMessage || 'This action conflicts with the current state. Please refresh and try again.';
      case 422:
        return serverMessage || 'Invalid data provided. Please check your input.';
      case 429:
        return 'Too many requests. Please wait a moment and try again.';
      case 500:
        return 'Server error. Our team has been notified. Please try again later.';
      case 502:
      case 503:
      case 504:
        return 'Service temporarily unavailable. Please try again in a few moments.';
      default:
        return serverMessage || 'An unexpected error occurred. Please try again.';
    }
  }

  // Handle network errors
  if (error?.message) {
    const message = error.message.toLowerCase();
    
    if (message.includes('network') || message.includes('timeout') || message.includes('econnrefused')) {
      return 'Unable to connect to the server. Please check your internet connection and try again.';
    }
    
    if (message.includes('cancel')) {
      return 'Request was cancelled.';
    }
  }

  // Handle specific error codes
  if (error?.code) {
    switch (error.code) {
      case 'ECONNREFUSED':
        return 'Unable to connect to the server. Please check your internet connection.';
      case 'ETIMEDOUT':
        return 'Request timed out. Please check your internet connection and try again.';
      case 'ENOTFOUND':
        return 'Unable to reach the server. Please check your internet connection.';
    }
  }

  // Default fallback
  return 'Something went wrong. Please try again.';
}

/**
 * Extracts error details for logging (technical information)
 */
export function getErrorDetails(error: any): any {
  if (error?.response) {
    return {
      status: error.response.status,
      statusText: error.response.statusText,
      url: error.config?.url,
      method: error.config?.method,
      data: error.response.data,
    };
  }
  
  return {
    message: error?.message,
    code: error?.code,
    stack: error?.stack,
  };
}

/**
 * Logs error for debugging while returning user-friendly message
 */
export function handleError(error: any, context?: string): string {
  const userMessage = getUserFriendlyErrorMessage(error);
  const errorDetails = getErrorDetails(error);
  
  // Log technical details for debugging (only in development or for monitoring)
  if (__DEV__) {
    logger.error(`[${context || 'Error'}]`, errorDetails);
  } else {
    // In production, log minimal info for monitoring
    logger.error(`[${context || 'Error'}]`, {
      message: userMessage,
      status: error?.response?.status,
    });
  }
  
  return userMessage;
}

