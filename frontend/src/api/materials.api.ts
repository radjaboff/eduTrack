import { apiClient } from './client';
import type { ApiResponse, PageResponse } from './types';
import type { Material } from './types.planned';

// Guruh dars materiallari ro'yxatini oladi
export async function listGroupMaterialsApi(
  groupId: number,
  params: { page?: number; size?: number; sort?: string } = {},
): Promise<PageResponse<Material>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<Material>>>(
    `/groups/${groupId}/materials`,
    {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
        sort: params.sort ?? 'createdAt,desc',
      },
    },
  );
  return data.data;
}

// Guruhga yangi o'quv materiali (20 MB gacha) yuklaydi (TEACHER)
export async function uploadGroupMaterialApi(
  groupId: number,
  payload: {
    title: string;
    description?: string;
    file: File;
    onProgress?: (percent: number) => void;
  },
): Promise<Material> {
  const formData = new FormData();
  formData.append('title', payload.title.trim());
  if (payload.description?.trim()) {
    formData.append('description', payload.description.trim());
  }
  formData.append('file', payload.file);

  const { data } = await apiClient.post<ApiResponse<Material>>(
    `/groups/${groupId}/materials`,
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

// Dars materialini o'chiradi (yuklagan TEACHER yoki ADMIN)
export async function deleteMaterialApi(materialId: number): Promise<void> {
  await apiClient.delete(`/materials/${materialId}`);
}
