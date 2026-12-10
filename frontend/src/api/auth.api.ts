import { apiClient } from './client';
import type { ApiResponse, LoginRequest, RefreshRequest, TokenResponse, UserInfo } from './types';
import type { PasswordChange } from './types.planned';

// Tizimga telefon va parol bilan kirish so'rovini yuboradi
export async function loginApi(payload: LoginRequest): Promise<TokenResponse> {
  const { data } = await apiClient.post<ApiResponse<TokenResponse>>('/auth/login', payload);
  return data.data;
}

// Refresh tokenni bekor qilib tizimdan chiqadi
export async function logoutApi(payload: RefreshRequest): Promise<void> {
  await apiClient.post<ApiResponse<void>>('/auth/logout', payload);
}

// Joriy kirgan foydalanuvchi ma'lumotini oladi
export async function getMeApi(): Promise<UserInfo> {
  const { data } = await apiClient.get<ApiResponse<UserInfo>>('/auth/me');
  return data.data;
}

// Joriy foydalanuvchining parolini o'zgartiradi (rejalashtirilgan API)
export async function changePasswordApi(payload: PasswordChange): Promise<void> {
  await apiClient.put<ApiResponse<void>>('/auth/password', payload);
}
