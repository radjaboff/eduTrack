import { apiClient } from './client';
import type { ApiResponse, Enrollment } from './types';
import type { StudentGroupItem } from './types.planned';

// O'quvchini guruhga yozadi (ADMIN)
export async function enrollStudentApi(studentId: number, groupId: number): Promise<Enrollment> {
  const { data } = await apiClient.post<ApiResponse<Enrollment>>('/enrollments', {
    studentId,
    groupId,
  });
  return data.data;
}

// O'quvchini guruhdan chiqaradi (ADMIN)
export async function leaveEnrollmentApi(enrollmentId: number): Promise<void> {
  await apiClient.delete(`/enrollments/${enrollmentId}`);
}

// O'quvchini boshqa faol guruhga ko'chiradi (ADMIN)
export async function transferEnrollmentApi(
  enrollmentId: number,
  targetGroupId: number,
): Promise<Enrollment> {
  const { data } = await apiClient.patch<ApiResponse<Enrollment>>(
    `/enrollments/${enrollmentId}/transfer`,
    { targetGroupId },
  );
  return data.data;
}

// Guruhdagi faol o'quvchilar ro'yxatini oladi
export async function listGroupStudentsApi(groupId: number): Promise<Enrollment[]> {
  const { data } = await apiClient.get<ApiResponse<Enrollment[]>>(`/groups/${groupId}/students`);
  return data.data;
}

// O'quvchining faol guruhlarini oladi (rejalashtirilgan kabinet yordamchi API)
export async function listStudentGroupsApi(studentId: number): Promise<StudentGroupItem[]> {
  const { data } = await apiClient.get<ApiResponse<StudentGroupItem[]>>(
    `/students/${studentId}/groups`,
  );
  return data.data;
}
