import axios, { type AxiosInstance, type AxiosError, type AxiosResponse } from "axios";
import { session } from "./sessionManager";
import { getApiBaseUrl } from "./config";

import toast from "react-hot-toast";

let isClearingSessionOn401 = false;
let lastToastMessage: string | null = null;
let lastToastAt = 0;

// Simple toast/alert placeholder - replace with actual UI library later
function showErrorToast(
    errorCode: "403" | "404" | "422" | "500",
    type: "subscription" | "generic",
    errorMsg?: string
) {
    let message = errorMsg || "An unexpected error occurred.";
    if (errorCode === "403") {
        message =
            type === "subscription"
                ? errorMsg || "Access denied. Check your subscription."
                : errorMsg || "You don't have permission to access this resource.";
    } else if (errorCode === "404") {
        message = errorMsg || "We couldn't find what you're looking for.";
    } else if (errorCode === "422") {
        message = errorMsg || "We couldn't process that request. Check your details.";
    } else if (errorCode === "500") {
        message = errorMsg || "Server is currently unavailable. Try again later.";
    }
    const now = Date.now();
    if (message === lastToastMessage && now - lastToastAt < 3000) return;
    lastToastMessage = message;
    lastToastAt = now;
    console.error("[API ERROR]", { errorCode, type, message });
    toast.error(message);
}

export function makeApi(
    withAuth: boolean = true,
    options: { baseUrl?: string; contentType?: string } = {}
): AxiosInstance {
    const { baseUrl, contentType = "application/json" } = options;
    const resolvedBaseUrl = baseUrl ?? getApiBaseUrl();
    console.debug("[makeApi] Creating API instance", { withAuth, baseUrl: resolvedBaseUrl });

    const api = axios.create({
        baseURL: resolvedBaseUrl,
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
                    return Promise.reject(new Error("No auth token — request aborted"));
                }

                if (!config.headers) config.headers = {};
                config.headers['Authorization'] = `Bearer ${token}`;
                config.baseURL = config.baseURL ?? getApiBaseUrl();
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
                        if (isClearingSessionOn401 || !session.active) {
                            return Promise.reject(error);
                        }
                        isClearingSessionOn401 = true;
                        console.warn("[API Response] Session expired (401). clearing session.");
                        try {
                            await session.clearSession();
                        } finally {
                            isClearingSessionOn401 = false;
                        }
                    } else if (status === 403) {
                        showErrorToast("403", "generic", errorMessage);
                    } else if (status === 404) {
                        showErrorToast("404", "generic", errorMessage);
                    } else if (status === 422) {
                        showErrorToast("422", "generic", errorMessage);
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

// Export session for use in other modules
export { session, getApiBaseUrl };
