import axios, { type AxiosInstance, type AxiosError, type AxiosResponse } from "axios";
import { session } from "./sessionManager";
import { apiBaseUrl } from "./config";

import toast from "react-hot-toast";

// Simple toast/alert placeholder - replace with actual UI library later
function showErrorToast(
    errorCode: "403" | "500",
    type: "subscription" | "generic",
    errorMsg?: string
) {
    let message = errorMsg || "An unexpected error occurred.";
    if (errorCode === "403") {
        message =
            type === "subscription"
                ? errorMsg || "Access denied. Check your subscription."
                : errorMsg || "You don't have permission to access this resource.";
    } else if (errorCode === "500") {
        message = errorMsg || "Server is currently unavailable. Try again later.";
    }
    console.error("[API ERROR]", { errorCode, type, message });
    toast.error(message);
}

export function makeApi(
    withAuth: boolean = true,
    options: { baseUrl?: string; contentType?: string } = {}
): AxiosInstance {
    const { baseUrl = apiBaseUrl, contentType = "application/json" } = options;
    console.debug("[makeApi] Creating API instance", { withAuth, baseUrl });

    const api = axios.create({
        baseURL: baseUrl,
        headers: { "Content-Type": contentType },
        // withCredentials: withAuth, // Careful with this for CORS if domains differ
        timeout: 30000, // 30 seconds timeout
    });

    if (withAuth) {
        console.debug("[makeApi] Adding auth interceptors");

        // Request interceptor
        api.interceptors.request.use(
            (config: any) => {
                const token = session.getToken();

                if (!token) {
                    // Should we throw or just let it fail? 
                    // Often better to let it fail so backend decides 401, but we can fail early.
                    console.warn('No token found in session, request might fail 401');
                }

                if (!config.headers) config.headers = {};
                if (token) {
                    config.headers['Authorization'] = `Bearer ${token}`;
                }
                return config;
            },
            (error: AxiosError) => Promise.reject(error)
        );


        // Response interceptor
        api.interceptors.response.use(
            (response: AxiosResponse) => {
                return response.data;
            },
            async (error: AxiosError) => {
                console.error("[API Response] Error intercepted", {
                    status: error?.response?.status,
                    url: error?.config?.url
                });

                if (error.response) {
                    const status = error.response.status;
                    const data: any = error.response.data;
                    const errorMessage = data?.message || "Unexpected error";
                    // const isSessionEndpoint = error.config?.url?.includes("/session");

                    if (status === 401) {
                        console.warn("[API Response] Session expired (401). clearing session.");
                        await session.clearSession();
                        // Optionally redirect here or rely on the UI to react to session.active change
                        window.location.href = '/login'; // Simple redirect for now
                    } else if (status === 403) {
                        showErrorToast("403", "subscription", errorMessage);
                    } else if (status >= 500) {
                        showErrorToast("500", "generic", errorMessage);
                    }
                }

                return Promise.reject(error);
            }
        );
    } else {
        // No auth interceptors
        api.interceptors.response.use(
            (response: AxiosResponse) => {
                return response.data;
            },
            (error: AxiosError) => {
                return Promise.reject(error);
            }
        );
    }

    return api;
}

// Pre-made instances
export const apiWithAuth = makeApi(true);
export const apiWithoutAuth = makeApi(false);

// Export session and apiBaseUrl for use in other modules
export { session, apiBaseUrl };
