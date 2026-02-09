// API Base URL configuration
// Can be overridden via environment variable
const getApiBaseUrl = (): string => {
    // Check for environment variable (for web builds)
    console.log("VITE_API_BASE_URL", import.meta.env.VITE_API_BASE_URL);

    if (import.meta.env.VITE_API_BASE_URL) {
        console.log("VITE_API_BASE_URL", import.meta.env.VITE_API_BASE_URL);
        return import.meta.env.VITE_API_BASE_URL;
    }

    // Default to local development
    return "https://api.adipelli.com/api/v1/";
};

export const apiBaseUrl = getApiBaseUrl();
