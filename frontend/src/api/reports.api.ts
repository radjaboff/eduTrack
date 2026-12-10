import { apiClient } from './client';
import type { ApiResponse, ISODate } from './types';
import type {
  AttendanceReport,
  Dashboard,
  GroupStatistics,
  RevenueReport,
} from './types.planned';

// Kirgan rolga qarab bosh sahifa (dashboard) ma'lumotini oladi
export async function getDashboardApi(): Promise<Dashboard> {
  const { data } = await apiClient.get<ApiResponse<Dashboard>>('/dashboard');
  return data.data;
}

// Guruh bo'yicha o'rtacha davomat, baho va o'quvchilar statistikasini oladi
export async function getGroupStatisticsApi(groupId: number): Promise<GroupStatistics> {
  const { data } = await apiClient.get<ApiResponse<GroupStatistics>>(
    `/reports/groups/${groupId}/statistics`,
  );
  return data.data;
}

// Markaz davomat hisobotini oladi (ADMIN, REPORTS_ADVANCED)
export async function getAttendanceReportApi(params: {
  from: ISODate;
  to: ISODate;
  groupId?: number;
}): Promise<AttendanceReport> {
  const { data } = await apiClient.get<ApiResponse<AttendanceReport>>('/reports/attendance', {
    params: {
      from: params.from,
      to: params.to,
      groupId: params.groupId || undefined,
    },
  });
  return data.data;
}

// Markaz tushum hisobotini oladi (ADMIN, REPORTS_ADVANCED)
export async function getRevenueReportApi(params: {
  from: ISODate;
  to: ISODate;
  groupBy: 'day' | 'month';
}): Promise<RevenueReport> {
  const { data } = await apiClient.get<ApiResponse<RevenueReport>>('/reports/revenue', {
    params,
  });
  return data.data;
}
