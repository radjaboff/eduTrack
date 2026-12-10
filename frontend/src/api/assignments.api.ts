import { apiClient } from './client';
import type {
  ApiResponse,
  Assignment,
  CreateAssignmentRequest,
  PageResponse,
  Submission,
} from './types';
import type { StudentAssignmentItem, StudentAssignmentStatus } from './types.planned';

// Guruh vazifalari ro'yxatini oladi
export async function listGroupAssignmentsApi(
  groupId: number,
  params: { page?: number; size?: number; sort?: string } = {},
): Promise<PageResponse<Assignment>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<Assignment>>>(
    `/groups/${groupId}/assignments`,
    {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
        sort: params.sort ?? 'deadline,desc',
      },
    },
  );
  return data.data;
}

// Guruhga yangi vazifa qo'shadi (TEACHER)
export async function createAssignmentApi(
  groupId: number,
  payload: CreateAssignmentRequest,
): Promise<Assignment> {
  const { data } = await apiClient.post<ApiResponse<Assignment>>(
    `/groups/${groupId}/assignments`,
    payload,
  );
  return data.data;
}

// Bitta vazifa tafsilotlarini oladi
export async function getAssignmentByIdApi(id: number): Promise<Assignment> {
  const { data } = await apiClient.get<ApiResponse<Assignment>>(`/assignments/${id}`);
  return data.data;
}

// Vazifaga yuborilgan topshirishlar ro'yxatini oladi (ADMIN, TEACHER)
export async function listAssignmentSubmissionsApi(
  assignmentId: number,
  params: { page?: number; size?: number; sort?: string } = {},
): Promise<PageResponse<Submission>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<Submission>>>(
    `/assignments/${assignmentId}/submissions`,
    {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
        sort: params.sort ?? 'submittedAt,desc',
      },
    },
  );
  return data.data;
}

// O'quvchining berilgan vazifaga yuborgan o'z topshirishini oladi (topshirilmagan bo'lsa 404)
export async function getMySubmissionApi(assignmentId: number): Promise<Submission | null> {
  try {
    const { data } = await apiClient.get<ApiResponse<Submission>>(
      `/assignments/${assignmentId}/submissions/me`,
    );
    return data.data;
  } catch (err) {
    // TZ St-05: topshirilmagan bo'lsa 404 qaytadi, bu xato emas
    if (
      typeof err === 'object' &&
      err !== null &&
      'response' in err &&
      (err as { response?: { status?: number } }).response?.status === 404
    ) {
      return null;
    }
    throw err;
  }
}

// O'quvchi vazifaga matn va/yoki fayl topshiradi (multipart/form-data)
export async function submitAssignmentApi(
  assignmentId: number,
  payload: { text?: string; file?: File | null; onProgress?: (percent: number) => void },
): Promise<Submission> {
  const formData = new FormData();
  if (payload.text && payload.text.trim()) {
    formData.append('text', payload.text.trim());
  }
  if (payload.file) {
    formData.append('file', payload.file);
  }

  const { data } = await apiClient.post<ApiResponse<Submission>>(
    `/assignments/${assignmentId}/submissions`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (payload.onProgress && evt.total) {
          payload.onProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    },
  );
  return data.data;
}

// O'quvchining barcha vazifalarini holat va guruh filtri bilan oladi
export async function listStudentAssignmentsApi(
  studentId: number,
  params: {
    groupId?: number;
    status?: StudentAssignmentStatus;
    page?: number;
    size?: number;
    sort?: string;
  } = {},
): Promise<PageResponse<StudentAssignmentItem>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<StudentAssignmentItem>>>(
    `/students/${studentId}/assignments`,
    {
      params: {
        groupId: params.groupId || undefined,
        status: params.status || undefined,
        page: params.page ?? 0,
        size: params.size ?? 20,
        sort: params.sort ?? 'deadline,asc',
      },
    },
  );
  return data.data;
}
