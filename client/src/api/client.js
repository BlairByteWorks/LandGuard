import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

const IDLE_TIMEOUT_MS = 5 * 60 * 1000;
const LAST_ACTIVITY_KEY = 'lg_last_activity_at';

const api = axios.create({
    baseURL: `${API_BASE_URL}/api`,
    timeout: 15000
});

let onUnauthorizedCallback = null;

export const setUnauthorizedHandler = (handler) => {
    onUnauthorizedCallback = handler;
};

api.interceptors.request.use((config) => {
    const requestUrl = config.url || '';
    const isPublicAuthRequest =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/register') ||
        requestUrl.includes('/auth/forgot-password') ||
        requestUrl.includes('/auth/reset-password');

    const token = localStorage.getItem('token');
    if (token) {
        if (!isPublicAuthRequest) {
            const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
            if (!lastActivity || Date.now() - lastActivity >= IDLE_TIMEOUT_MS) {
                if (onUnauthorizedCallback) {
                    onUnauthorizedCallback();
                }
                return Promise.reject(new axios.CanceledError('Session locked due to inactivity'));
            }
        }
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && onUnauthorizedCallback) {
            const requestUrl = error.config?.url || '';
            if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
                onUnauthorizedCallback();
            }
        }
        return Promise.reject(error);
    }
);

export default api;
