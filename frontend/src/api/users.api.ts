import { apiClient } from './client';
import type {
  ApiResponse,
  CreateUserRequest,
  PageResponse,
  Role,
  UpdateUserRequest,
  User,
  UserStatus,
} from './types';

// Foydalanuvchilar ro'yxati filtrlari
export interface ListUsersParams {
  search?: string;
  role?: Role;
  status?: UserStatus;
  page?: number;
  size?: number;
  sort?: string;
}

// Markaz foydalanuvchilari ro'yxatini oladi (ADMIN)
export async function listUsersApi(params: ListUsersParams): Promise<PageResponse<User>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<User>>>('/users', {
    params: {
      search: params.search || undefined,
      role: params.role || undefined,
      status: params.status || undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
      sort: params.sort ?? 'createdAt,desc',
    },
  });
  return data.data;
}

// Yangi foydalanuvchi yaratadi (TEACHER, STUDENT yoki PARENT)
export async function createUserApi(payload: CreateUserRequest): Promise<User> {
  const { data } = await apiClient.post<ApiResponse<User>>('/users', payload);
  return data.data;
}

// Bitta foydalanuvchini id bo'yicha oladi
export async function getUserByIdApi(id: number): Promise<User> {
  const { data } = await apiClient.get<ApiResponse<User>>(`/users/${id}`);
  return data.data;
}

// Foydalanuvchi ismi, familiyasi va telefonini yangilaydi
export async function updateUserApi(id: number, payload: UpdateUserRequest): Promise<User> {
  const { data } = await apiClient.put<ApiResponse<User>>(`/users/${id}`, payload);
  return data.data;
}

// Foydalanuvchini faollashtiradi yoki bloklaydi
export async function updateUserStatusApi(id: number, status: UserStatus): Promise<User> {
  const { data } = await apiClient.patch<ApiResponse<User>>(`/users/${id}/status`, { status });
  return data.data;
}

// Admin tomonidan foydalanuvchi parolini tiklaydi
export async function resetUserPasswordApi(id: number, newPassword: string): Promise<void> {
  await apiClient.put<ApiResponse<void>>(`/users/${id}/password`, { newPassword });
}

// Foydalanuvchini o'chiradi (soft delete)
export async function deleteUserApi(id: number): Promise<void> {
  await apiClient.delete(`/users/${id}`);
}

// O'quvchiga bog'langan ota-onalar ro'yxatini oladi
export async function listStudentParentsApi(studentId: number): Promise<User[]> {
  const { data } = await apiClient.get<ApiResponse<User[]>>(`/students/${studentId}/parents`);
  return data.data;
}

// Ota-onani o'quvchiga bog'laydi
export async function linkStudentParentApi(studentId: number, parentId: number): Promise<void> {
  await apiClient.post(`/students/${studentId}/parents/${parentId}`);
}

// O'quvchi va ota-ona bog'lanishini uzadi
export async function unlinkStudentParentApi(studentId: number, parentId: number): Promise<void> {
  await apiClient.delete(`/students/${studentId}/parents/${parentId}`);
}

// Kirgan ota-onaga bog'langan farzandlar ro'yxatini oladi (PARENT)
export async function listMyChildrenApi(): Promise<User[]> {
  const { data } = await apiClient.get<ApiResponse<User[]>>('/parents/me/children');
  return data.data;
}
