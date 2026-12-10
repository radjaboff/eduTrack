import { apiClient } from './client';
import type { ApiResponse, ISODate, PageResponse, PaymentMethod } from './types';
import type {
  CreatePaymentRequest,
  Debt,
  Debtor,
  Payment,
  StudentPayments,
} from './types.planned';

// To'lovlar ro'yxati filtrlari
export interface ListPaymentsParams {
  studentId?: number;
  groupId?: number;
  method?: PaymentMethod;
  from?: ISODate;
  to?: ISODate;
  page?: number;
  size?: number;
  sort?: string;
}

// Yangi to'lov qabul qiladi (ADMIN)
export async function createPaymentApi(payload: CreatePaymentRequest): Promise<Payment> {
  const { data } = await apiClient.post<ApiResponse<Payment>>('/payments', payload);
  return data.data;
}

// Markaz to'lovlari ro'yxatini filtrlar bilan oladi (ADMIN)
export async function listPaymentsApi(
  params: ListPaymentsParams = {},
): Promise<PageResponse<Payment>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<Payment>>>('/payments', {
    params: {
      studentId: params.studentId || undefined,
      groupId: params.groupId || undefined,
      method: params.method || undefined,
      from: params.from || undefined,
      to: params.to || undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
      sort: params.sort ?? 'paidAt,desc',
    },
  });
  return data.data;
}

// To'lovni bekor qiladi (soft delete, ADMIN)
export async function cancelPaymentApi(paymentId: number): Promise<void> {
  await apiClient.delete(`/payments/${paymentId}`);
}

// Qarzi 0 dan katta o'quvchi-guruh juftliklarini oladi (ADMIN)
export async function listDebtorsApi(
  params: { groupId?: number; page?: number; size?: number; sort?: string } = {},
): Promise<PageResponse<Debtor>> {
  const { data } = await apiClient.get<ApiResponse<PageResponse<Debtor>>>('/payments/debtors', {
    params: {
      groupId: params.groupId || undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
      sort: params.sort ?? 'debt,desc',
    },
  });
  return data.data;
}

// O'quvchining to'lovlar tarixini oladi
export async function getStudentPaymentsApi(studentId: number): Promise<StudentPayments> {
  const { data } = await apiClient.get<ApiResponse<StudentPayments>>(
    `/students/${studentId}/payments`,
  );
  return data.data;
}

// O'quvchining kutilayotgan, to'langan va qarz summasini oladi
export async function getStudentDebtApi(studentId: number, groupId?: number): Promise<Debt> {
  const { data } = await apiClient.get<ApiResponse<Debt>>(`/students/${studentId}/debt`, {
    params: { groupId: groupId || undefined },
  });
  return data.data;
}
