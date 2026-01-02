// Simple logging utility for cart-sync app
// In production, logs can be sent to a logging service
// Errors are logged without triggering React Native's error overlay

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const isDevelopment = __DEV__ || process.env.EXPO_PUBLIC_ENV === 'development';

class Logger {
  private shouldLog(level: LogLevel): boolean {
    if (isDevelopment) {
      return true; // Log everything in development
    }
    // In production, only log warnings and errors
    return level === 'warn' || level === 'error';
  }

  private formatMessage(level: LogLevel, message: string, ...args: any[]): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

    switch (level) {
      case 'debug':
        console.debug(prefix, message, ...args);
        break;
      case 'info':
        console.info(prefix, message, ...args);
        break;
      case 'warn':
        console.warn(prefix, message, ...args);
        break;
      case 'error':
        // Use console.warn for errors to avoid React Native's error overlay
        // This prevents errors from showing as red bars at the bottom of the screen
        // The error will still be logged but won't trigger the UI overlay
        if (isDevelopment) {
          // In development, use console.warn to avoid error overlay
          // but still make it visible in console
          console.warn(prefix, message, ...args);
        } else {
          // In production, use console.error but format it to avoid overlay
          // by ensuring it's not a string that starts with error patterns
          const errorMessage = typeof message === 'string' 
            ? `[LOGGED ERROR] ${message}` 
            : message;
          console.warn(prefix, errorMessage, ...args);
        }
        break;
    }
  }

  debug(message: string, ...args: any[]): void {
    this.formatMessage('debug', message, ...args);
  }

  info(message: string, ...args: any[]): void {
    this.formatMessage('info', message, ...args);
  }

  warn(message: string, ...args: any[]): void {
    this.formatMessage('warn', message, ...args);
  }

  error(message: string, ...args: any[]): void {
    this.formatMessage('error', message, ...args);
  }
}

export const logger = new Logger();

