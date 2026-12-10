import { apiClient } from './client';
import type {
  ApiResponse,
  AttendanceMatrixResponse,
  ISODate,
  LessonAttendanceItem,
  MarkAttendanceRequest,
  StudentAttendance,
} from './types';

// Guruhning modul bo'yicha matrix davomat jadvalini oladi (ADMIN, TEACHER)
export async function getGroupAttendanceMatrixApi(
  groupId: number,
  moduleNumber?: number,
): Promise<AttendanceMatrixResponse> {
  const { data } = await apiClient.get<ApiResponse<AttendanceMatrixResponse>>(
    `/groups/${groupId}/attendance/matrix`,
    {
      params: {
        moduleNumber: moduleNumber || undefined,
      },
    },
  );
  return data.data;
}

// Darsning davomat ro'yxatini oladi
export async function getLessonAttendanceApi(lessonId: number): Promise<LessonAttendanceItem[]> {
  const { data } = await apiClient.get<ApiResponse<LessonAttendanceItem[]>>(
    `/lessons/${lessonId}/attendance`,
  );
  return data.data;
}

// Darsga ommaviy davomat belgilaydi (TEACHER)
export async function markLessonAttendanceApi(
  lessonId: number,
  payload: MarkAttendanceRequest,
): Promise<LessonAttendanceItem[]> {
  const { data } = await apiClient.post<ApiResponse<LessonAttendanceItem[]>>(
    `/lessons/${lessonId}/attendance`,
    payload,
  );
  return data.data;
}

// O'quvchining davomat hisoboti va foizini oladi
export async function getStudentAttendanceApi(
  studentId: number,
  params: { groupId?: number; from?: ISODate; to?: ISODate } = {},
): Promise<StudentAttendance> {
  const { data } = await apiClient.get<ApiResponse<StudentAttendance>>(
    `/students/${studentId}/attendance`,
    {
      params: {
        groupId: params.groupId || undefined,
        from: params.from || undefined,
        to: params.to || undefined,
      },
    },
  );
  return data.data;
}
