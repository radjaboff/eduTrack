import { apiClient } from './client';
import type {
  ApiResponse,
  Center,
  CenterHoliday,
  CenterSettings,
  CenterStatus,
  CreateCenterRequest,
  CreateHolidayRequest,
  FeatureState,
  PageResponse,
  UpdateCenterRequest,
  UpdateFeaturesRequest,
} from './types';

// Markazlar ro'yxatini olish parametrlari
export interface ListCentersParams {
  search?: string;
  status?: CenterStatus;
  page?: number;
  size?: number;
  sort?: string;
}

// Joriy foydalanuvchi markazida yoqilgan modullar (feature flag) ro'yxatini oladi
export async function getCurrentCenterFeaturesApi(): Promise<FeatureState[]> {
  const { data } = await apiClient.get<ApiResponse<FeatureState[]>>('/centers/current/features');
  return data.data;
}

// Joriy foydalanuvchining markaz ma'lumotini oladi (topbar sarlavhasi uchun)
export async function getCurrentCenterApi(): Promise<Center> {
  const { data } = await apiClient.get<ApiResponse<Center>>('/centers/current');
  return data.data;
}

// Barcha markazlar ro'yxatini qidiruv, filtr va sahifalash bilan oladi (SUPER_ADMIN)
export async function listCentersApi(params: ListCentersParams): Promise<PageResponse<Center>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<Center>>>('/centers', {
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

// Yangi markaz va uning birinchi administratorini yaratadi (SUPER_ADMIN)
export async function createCenterApi(payload: CreateCenterRequest): Promise<Center> {
  const { data } = await apiClient.post<ApiResponse<Center>>('/centers', payload);
  return data.data;
}

// Bitta markaz ma'lumotini id bo'yicha oladi (SUPER_ADMIN)
export async function getCenterByIdApi(id: number): Promise<Center> {
  const { data } = await apiClient.get<ApiResponse<Center>>(`/centers/${id}`);
  return data.data;
}

// Markaz nomi, manzili va telefonini yangilaydi (SUPER_ADMIN)
export async function updateCenterApi(id: number, payload: UpdateCenterRequest): Promise<Center> {
  const { data } = await apiClient.put<ApiResponse<Center>>(`/centers/${id}`, payload);
  return data.data;
}

// Markaz holatini (ACTIVE / SUSPENDED) o'zgartiradi (SUPER_ADMIN)
export async function updateCenterStatusApi(id: number, status: CenterStatus): Promise<Center> {
  const { data } = await apiClient.patch<ApiResponse<Center>>(`/centers/${id}/status`, { status });
  return data.data;
}

// Markaz modullari (feature flag) holatini oladi (SUPER_ADMIN)
export async function getCenterFeaturesApi(id: number): Promise<FeatureState[]> {
  const { data } = await apiClient.get<ApiResponse<FeatureState[]>>(`/centers/${id}/features`);
  return data.data;
}

// Markaz modullarini yoqadi yoki o'chiradi (SUPER_ADMIN)
export async function updateCenterFeaturesApi(
  id: number,
  payload: UpdateFeaturesRequest,
): Promise<FeatureState[]> {
  const { data } = await apiClient.put<ApiResponse<FeatureState[]>>(
    `/centers/${id}/features`,
    payload,
  );
  return data.data;
}

// Joriy markaz sozlamalarini oladi (ADMIN)
export async function getCurrentCenterSettingsApi(): Promise<CenterSettings> {
  const { data } = await apiClient.get<ApiResponse<CenterSettings>>('/centers/current/settings');
  return data.data;
}

// Joriy markaz sozlamalarini yangilaydi (ADMIN)
export async function updateCurrentCenterSettingsApi(
  payload: CenterSettings,
): Promise<CenterSettings> {
  const { data } = await apiClient.put<ApiResponse<CenterSettings>>(
    '/centers/current/settings',
    payload,
  );
  return data.data;
}

// Markazning bayram va dam olish kunlarini oladi (ADMIN, TEACHER)
export async function listCurrentCenterHolidaysApi(): Promise<CenterHoliday[]> {
  const { data } = await apiClient.get<ApiResponse<CenterHoliday[]>>('/centers/current/holidays');
  return data.data;
}

// Markazga yangi bayram / dam olish kuni qo'shadi (ADMIN)
export async function addCurrentCenterHolidayApi(
  payload: CreateHolidayRequest,
): Promise<CenterHoliday> {
  const { data } = await apiClient.post<ApiResponse<CenterHoliday>>(
    '/centers/current/holidays',
    payload,
  );
  return data.data;
}

// Markaz bayram kunini o'chiradi (ADMIN)
export async function deleteCurrentCenterHolidayApi(holidayId: number): Promise<void> {
  await apiClient.delete(`/centers/current/holidays/${holidayId}`);
}
