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
    return "http://192.168.1.5:8000/api/v1/"
};

export const apiBaseUrl = getApiBaseUrl();
