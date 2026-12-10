import { apiClient } from './client';
import type {
  ApiResponse,
  CreateGroupRequest,
  Group,
  GroupStatus,
  PageResponse,
  UpdateGroupRequest,
} from './types';

// Guruhlar ro'yxati filtrlari
export interface ListGroupsParams {
  courseId?: number;
  teacherId?: number;
  status?: GroupStatus;
  page?: number;
  size?: number;
  sort?: string;
}

// Guruhlar ro'yxatini oladi (ADMIN barchasini, TEACHER faqat o'z guruhlarini)
export async function listGroupsApi(params: ListGroupsParams): Promise<PageResponse<Group>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<Group>>>('/groups', {
    params: {
      courseId: params.courseId || undefined,
      teacherId: params.teacherId || undefined,
      status: params.status || undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
      sort: params.sort ?? 'createdAt,desc',
    },
  });
  return data.data;
}

// Yangi guruh yaratadi (ADMIN)
export async function createGroupApi(payload: CreateGroupRequest): Promise<Group> {
  const { data } = await apiClient.post<ApiResponse<Group>>('/groups', payload);
  return data.data;
}

// Bitta guruhni id bo'yicha oladi
export async function getGroupByIdApi(id: number): Promise<Group> {
  const { data } = await apiClient.get<ApiResponse<Group>>(`/groups/${id}`);
  return data.data;
}

// Guruh ma'lumotlarini va jadvalini yangilaydi (ADMIN)
export async function updateGroupApi(id: number, payload: UpdateGroupRequest): Promise<Group> {
  const { data } = await apiClient.put<ApiResponse<Group>>(`/groups/${id}`, payload);
  return data.data;
}
