import { apiClient } from './client';
import type { ApiResponse, Course, CourseRequest, CourseStatus, PageResponse } from './types';

// Kurslar ro'yxati filtrlari
export interface ListCoursesParams {
  search?: string;
  status?: CourseStatus;
  page?: number;
  size?: number;
  sort?: string;
}

// Markaz kurslari ro'yxatini oladi
export async function listCoursesApi(params: ListCoursesParams): Promise<PageResponse<Course>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<Course>>>('/courses', {
    params: {
      search: params.search || undefined,
      status: params.status || undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
      sort: params.sort ?? 'createdAt,desc',
    },
  });
  return data.data;
}

// Yangi kurs yaratadi (ADMIN)
export async function createCourseApi(payload: CourseRequest): Promise<Course> {
  const { data } = await apiClient.post<ApiResponse<Course>>('/courses', payload);
  return data.data;
}

// Bitta kurs ma'lumotini oladi
export async function getCourseByIdApi(id: number): Promise<Course> {
  const { data } = await apiClient.get<ApiResponse<Course>>(`/courses/${id}`);
  return data.data;
}

// Kurs ma'lumotlarini yangilaydi (ADMIN)
export async function updateCourseApi(id: number, payload: CourseRequest): Promise<Course> {
  const { data } = await apiClient.put<ApiResponse<Course>>(`/courses/${id}`, payload);
  return data.data;
}

// Kursni arxivlaydi (ADMIN)
export async function archiveCourseApi(id: number): Promise<void> {
  await apiClient.delete(`/courses/${id}`);
}
