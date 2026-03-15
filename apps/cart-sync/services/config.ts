// API Base URL configuration
// Can be overridden via environment variable or app.json
const getApiBaseUrl = (): string => {
  // Check for environment variable (for web builds)
  if (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }
  
  // Default to local development
  // In production, this should be set via environment variable
  return "http:///10.69.135.172:8000/api/v1/";
};

export const apiBaseUrl = getApiBaseUrl();

