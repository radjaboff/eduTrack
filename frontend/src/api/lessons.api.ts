import { apiClient } from './client';
import type {
  ApiResponse,
  CreateLessonRequest,
  GenerateLessonsRequest,
  GenerateModuleRequest,
  ISODate,
  Lesson,
  PageResponse,
  RescheduleLessonRequest,
  UpdateLessonRequest,
} from './types';

// Guruh darslari ro'yxati filtrlari
export interface ListLessonsParams {
  from?: ISODate;
  to?: ISODate;
  page?: number;
  size?: number;
  sort?: string;
}

// Guruh darslari ro'yxatini oladi
export async function listGroupLessonsApi(
  groupId: number,
  params: ListLessonsParams = {},
): Promise<PageResponse<Lesson>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<Lesson>>>(
    `/groups/${groupId}/lessons`,
    {
      params: {
        from: params.from || undefined,
        to: params.to || undefined,
        page: params.page ?? 0,
        size: params.size ?? 20,
        sort: params.sort ?? 'lessonDate,desc',
      },
    },
  );
  return data.data;
}

// Guruhga bitta yangi dars qo'shadi
export async function createLessonApi(
  groupId: number,
  payload: CreateLessonRequest,
): Promise<Lesson> {
  const { data } = await apiClient.post<ApiResponse<Lesson>>(
    `/groups/${groupId}/lessons`,
    payload,
  );
  return data.data;
}

// Guruh jadvali asosida berilgan sanalar oralig'ida darslarni avtomatik yaratadi (ADMIN)
export async function generateLessonsApi(
  groupId: number,
  payload: GenerateLessonsRequest,
): Promise<Lesson[]> {
  const { data } = await apiClient.post<ApiResponse<Lesson[]>>(
    `/groups/${groupId}/lessons/generate`,
    payload,
  );
  return data.data;
}

// Modul asosida N ta darsni (yakshanba va bayramlarni tashlab) avtomatik yaratadi (ADMIN)
export async function generateModuleLessonsApi(
  groupId: number,
  payload: GenerateModuleRequest = {},
): Promise<Lesson[]> {
  const { data } = await apiClient.post<ApiResponse<Lesson[]>>(
    `/groups/${groupId}/modules/generate`,
    payload,
  );
  return data.data;
}

// Darsni ko'chirish, keyingi darslarni surish (SHIFT) yoki bekor qilish (ADMIN)
export async function rescheduleLessonApi(
  lessonId: number,
  payload: RescheduleLessonRequest,
): Promise<Lesson[]> {
  const { data } = await apiClient.post<ApiResponse<Lesson[]>>(
    `/lessons/${lessonId}/reschedule`,
    payload,
  );
  return data.data;
}

// Darsni yakunlangan holatga o'tkazadi (TEACHER, ADMIN)
export async function completeLessonApi(lessonId: number): Promise<Lesson> {
  const { data } = await apiClient.patch<ApiResponse<Lesson>>(`/lessons/${lessonId}/complete`);
  return data.data;
}

// Dars mavzusini yangilaydi (TEACHER, ADMIN)
export async function updateLessonTopicApi(
  lessonId: number,
  payload: UpdateLessonRequest,
): Promise<Lesson> {
  const { data } = await apiClient.patch<ApiResponse<Lesson>>(`/lessons/${lessonId}`, payload);
  return data.data;
}
