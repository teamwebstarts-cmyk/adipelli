import axios from 'axios';
import { backendUrl } from './config';
import { session } from './sessionManager';

export const apiWithoutAuth = axios.create({
    baseURL: backendUrl,
});

export const apiWithAuth = axios.create({
    baseURL: backendUrl,
});

apiWithAuth.interceptors.request.use(async (config) => {
    const token = session.getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

apiWithAuth.interceptors.response.use(
    (response) => response.data,
    async (error) => {
        if (error.response?.status === 401) {
            await session.clearSession();
        }
        return Promise.reject(error);
    }
);

apiWithoutAuth.interceptors.response.use(
    (response) => response.data,
    (error) => Promise.reject(error)
);
