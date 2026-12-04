import axios from 'axios';

const instance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || import.meta.env.REACT_APP_API_BASE_URL || 'http://localhost:3000/api',
    withCredentials: true,
});

const AUTH_SKIP_URLS = [
    '/user/login',
    '/user/register',
    '/user/refresh-token',
    '/user/user-profile',
];

instance.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;
        const url = originalRequest?.url || '';

        if (
            status === 401 &&
            !originalRequest?._retry &&
            !AUTH_SKIP_URLS.some((skip) => url.includes(skip))
        ) {
            originalRequest._retry = true;
            try {
                await instance.post('/user/refresh-token');
                return instance(originalRequest);
            } catch {
                return Promise.reject(error);
            }
        }

        return Promise.reject(error);
    }
);

export default instance;