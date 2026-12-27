import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../stores/authStore';
import { useBranchStore } from '../stores/branchStore';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8081/api';

const axiosClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 10000,
});

// Flag and queue for managing concurrent requests during token refresh
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request Interceptor: Attach Multi-Tenant X-Branch-Id & rely on HttpOnly Cookie
axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 1. Inject Multi-Tenant / Branch Context header
    const branchId =
      useBranchStore.getState().currentBranchId ||
      localStorage.getItem('rest_branch_id') ||
      '1';
    if (config.headers) {
      config.headers['X-Branch-Id'] = String(branchId);
    }

    // 2. JWT token is automatically transported via HttpOnly Cookie.
    // If memory token is present (e.g. non-browser fallback), attach it:
    const inMemoryToken = useAuthStore.getState().token;
    if (inMemoryToken && config.headers && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${inMemoryToken}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Data unwrap & safe 401 handling without unexpected logouts
axiosClient.interceptors.response.use(
  (response) => {
    return response.data;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Check if error is 401 Unauthorized and not already retried
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      // Don't retry refresh token or login endpoints to avoid infinite loops
      if (
        originalRequest.url?.includes('/auth/refresh') ||
        originalRequest.url?.includes('/auth/login') ||
        originalRequest.url?.includes('/login')
      ) {
        return Promise.reject(error);
      }

      const refreshToken =
        useAuthStore.getState().refreshToken || localStorage.getItem('rest_refresh_token');

      // If no valid refreshToken, reject request gracefully without kicking out the user
      if (!refreshToken) {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // If already refreshing, wait for new token and then retry request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers && token) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return axiosClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Attempt silent refresh token API call
        const refreshResponse = await axios.post(
          `${BASE_URL}/auth/refresh`,
          { refreshToken },
          {
            headers: {
              'Content-Type': 'application/json',
              'X-Branch-Id':
                useBranchStore.getState().currentBranchId ||
                localStorage.getItem('rest_branch_id') ||
                '1',
            },
            timeout: 5000,
          }
        );

        const resData = refreshResponse.data?.data || refreshResponse.data;
        const newToken = resData?.token || resData?.accessToken;
        const newRefreshToken = resData?.refreshToken;

        if (newToken) {
          useAuthStore.getState().updateTokens(newToken, newRefreshToken);

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
          }

          processQueue(null, newToken);
          return axiosClient(originalRequest);
        } else {
          throw new Error('Refresh token returned invalid payload');
        }
      } catch (refreshErr) {
        // Reject all queued requests without force logout during navigation
        processQueue(refreshErr, null);
        console.warn('[Auth] Token refresh failed silently, maintaining local session:', refreshErr);
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
