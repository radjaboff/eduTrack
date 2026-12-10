import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import {
  getAccessToken,
  getRefreshToken,
  notifySessionExpired,
  saveTokenPair,
} from './tokenStore';
import type { ApiError, ApiResponse, RefreshRequest, TokenResponse } from './types';

// API asosiy manzili (.env dan olinadi)
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

// Qayta urinilgan so'rovni belgilash uchun kengaytirilgan konfiguratsiya
interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Ilovaning umumiy Axios instansiyasi
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Bir vaqtda bir nechta 401 TOKEN_EXPIRED bo'lganda bitta refresh chaqirish uchun umumiy promise
let refreshPromise: Promise<string> | null = null;

// Refresh token orqali yangi token juftligini oladi (parallel chaqiruvlarda bitta so'rov yuboradi)
export async function performTokenRefresh(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    notifySessionExpired();
    return Promise.reject(new Error('Refresh token mavjud emas'));
  }

  refreshPromise = axios
    .post<ApiResponse<TokenResponse>>(
      `${API_BASE_URL}/auth/refresh`,
      { refreshToken } satisfies RefreshRequest,
      { headers: { 'Content-Type': 'application/json' } },
    )
    .then((response) => {
      const data = response.data.data;
      // Refresh token bir martalik: javobdagi yangi juftlik darhol saqlanadi
      saveTokenPair(data.accessToken, data.refreshToken);
      return data.accessToken;
    })
    .catch((err) => {
      notifySessionExpired();
      return Promise.reject(err);
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

// Har bir chiqadigan so'rovga xotiradagi access tokenni qo'shadi
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Javoblardagi 401 TOKEN_EXPIRED xatosini ushlab, tokenni yangilab so'rovni takrorlaydi
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const originalRequest = error.config as RetryableConfig | undefined;
    const status = error.response?.status;
    const code = error.response?.data?.code;
    const requestUrl = originalRequest?.url ?? '';

    // Login va refresh so'rovlaridagi 401 refresh zanjirini ishga tushirmaydi (TZ 3.3)
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/refresh');

    if (
      status === 401 &&
      code === 'TOKEN_EXPIRED' &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;
      const newAccessToken = await performTokenRefresh();
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return apiClient(originalRequest);
    }

    // Oddiy UNAUTHORIZED (auth endpointdan tashqari) bo'lsa ham sessiya tozalanadi
    if (status === 401 && !isAuthEndpoint && code !== 'TOKEN_EXPIRED') {
      notifySessionExpired();
    }

    return Promise.reject(error);
  },
);
