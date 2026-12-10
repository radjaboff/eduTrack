import axios from 'axios';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { toast } from 'sonner';
import type { ApiError, ErrorCode, FieldError } from './types';

// UI da ishlatish uchun normalizatsiya qilingan API xatosi
export interface ParsedApiError {
  httpStatus?: number;
  code: ErrorCode;
  message: string;
  errors?: FieldError[];
}

// Xato kodlari uchun standart o'zbekcha xabarlar (TZ 3.2)
const DEFAULT_ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: "Kiritilgan ma'lumotlarni tekshiring",
  UNAUTHORIZED: "Telefon yoki parol noto'g'ri",
  TOKEN_EXPIRED: 'Sessiya muddati tugadi',
  ACCESS_DENIED: "Bu amal uchun ruxsat yo'q",
  FEATURE_DISABLED: 'Bu modul markazingiz uchun yoqilmagan',
  NOT_FOUND: "So'ralgan ma'lumot topilmadi",
  METHOD_NOT_ALLOWED: 'Bu HTTP usuli qo‘llab-quvvatlanmaydi',
  CONFLICT: "Ma'lumotlar ziddiyati yuz berdi",
  GROUP_CAPACITY_EXCEEDED: "Guruh to'lgan",
  ALREADY_ENROLLED: "O'quvchi bu guruhga allaqachon yozilgan",
  DEADLINE_PASSED: "Muddat o'tgan",
  FILE_TOO_LARGE: 'Fayl hajmi ruxsat etilganidan katta',
  INTERNAL_ERROR: "Kutilmagan xato, keyinroq urinib ko'ring",
};

// Noma'lum xatoni ParsedApiError shakliga keltiradi
export function parseApiError(error: unknown): ParsedApiError {
  if (axios.isAxiosError(error)) {
    const httpStatus = error.response?.status;
    const data = error.response?.data as Partial<ApiError> | undefined;

    if (data && data.code) {
      return {
        httpStatus,
        code: data.code,
        message: data.message || DEFAULT_ERROR_MESSAGES[data.code] || DEFAULT_ERROR_MESSAGES.INTERNAL_ERROR,
        errors: data.errors,
      };
    }

    if (httpStatus === 401) {
      return { httpStatus, code: 'UNAUTHORIZED', message: DEFAULT_ERROR_MESSAGES.UNAUTHORIZED };
    }
    if (httpStatus === 403) {
      return { httpStatus, code: 'ACCESS_DENIED', message: DEFAULT_ERROR_MESSAGES.ACCESS_DENIED };
    }
    if (httpStatus === 404) {
      return { httpStatus, code: 'NOT_FOUND', message: DEFAULT_ERROR_MESSAGES.NOT_FOUND };
    }
    if (httpStatus === 413) {
      return { httpStatus, code: 'FILE_TOO_LARGE', message: DEFAULT_ERROR_MESSAGES.FILE_TOO_LARGE };
    }
    if (!error.response) {
      return {
        code: 'INTERNAL_ERROR',
        message: "Server bilan bog'lanib bo'lmadi. Internet yoki backend ishlayotganini tekshiring.",
      };
    }
  }

  if (error instanceof Error && error.message) {
    return { code: 'INTERNAL_ERROR', message: error.message };
  }

  return {
    code: 'INTERNAL_ERROR',
    message: DEFAULT_ERROR_MESSAGES.INTERNAL_ERROR,
  };
}

// VALIDATION_ERROR maydon xatolarini React Hook Form maydonlariga bog'laydi, aks holda toast chiqaradi
export function handleFormApiError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fallbackToToast = true,
): ParsedApiError {
  const parsed = parseApiError(error);
  if (parsed.code === 'VALIDATION_ERROR' && parsed.errors && parsed.errors.length > 0) {
    parsed.errors.forEach((detail) => {
      setError(detail.field as Path<T>, {
        type: 'server',
        message: detail.message,
      });
    });
    return parsed;
  }

  if (fallbackToToast) {
    toast.error(parsed.message);
  }
  return parsed;
}
