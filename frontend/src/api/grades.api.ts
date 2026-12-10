import { apiClient } from './client';
import type { ApiResponse, ExamGradesRequest, Grade, GradeRequest, StudentGrades } from './types';

// O'quvchining baholari va vaznli o'rtacha bahosini oladi
export async function getStudentGradesApi(
  studentId: number,
  groupId?: number,
): Promise<StudentGrades> {
  const { data } = await apiClient.get<ApiResponse<StudentGrades>>(
    `/students/${studentId}/grades`,
    {
      params: {
        groupId: groupId || undefined,
      },
    },
  );
  return data.data;
}

// Topshirishga baho qo'yadi yoki yangilaydi (TEACHER)
export async function gradeSubmissionApi(
  submissionId: number,
  payload: GradeRequest,
): Promise<Grade> {
  const { data } = await apiClient.put<ApiResponse<Grade>>(
    `/submissions/${submissionId}/grade`,
    payload,
  );
  return data.data;
}

// Imtihon baholarini guruh bo'yicha ommaviy qo'yadi (TEACHER)
export async function gradeExamApi(
  groupId: number,
  payload: ExamGradesRequest,
): Promise<Grade[]> {
  const { data } = await apiClient.post<ApiResponse<Grade[]>>(
    `/groups/${groupId}/exams/grades`,
    payload,
  );
  return data.data;
}
