import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { handleFormApiError, parseApiError } from '@/api/errors';
import type { ApiError } from '@/api/types';

// Soxta AxiosError yasovchi test yordamchisi
function makeAxiosError(status: number, body: Partial<ApiError>) {
  const headers = new AxiosHeaders();
  return new AxiosError(
    body.message ?? 'Error',
    'ERR_BAD_REQUEST',
    { headers },
    undefined,
    {
      status,
      statusText: 'Error',
      headers,
      config: { headers },
      data: body,
    },
  );
}

// Xato kodlarini o'qish va maydon xatolarini formaga bog'lash testlari (TZ 3.2, 15.6)
describe('parseApiError va handleFormApiError', () => {
  it('maxsus backend xato kodlarini (GROUP_CAPACITY_EXCEEDED, FEATURE_DISABLED) aniq ajratadi', () => {
    const capacityErr = makeAxiosError(409, {
      success: false,
      code: 'GROUP_CAPACITY_EXCEEDED',
      message: "Guruh to'lgan",
    });
    expect(parseApiError(capacityErr)).toMatchObject({
      httpStatus: 409,
      code: 'GROUP_CAPACITY_EXCEEDED',
      message: "Guruh to'lgan",
    });

    const featureErr = makeAxiosError(403, {
      success: false,
      code: 'FEATURE_DISABLED',
    });
    expect(parseApiError(featureErr)).toMatchObject({
      httpStatus: 403,
      code: 'FEATURE_DISABLED',
      message: 'Bu modul markazingiz uchun yoqilmagan',
    });
  });

  it('VALIDATION_ERROR ichidagi errors[] ni forma maydonlariga bog‘laydi', () => {
    const validationErr = makeAxiosError(400, {
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Validatsiya xatosi',
      errors: [
        { field: 'adminPhone', message: 'Telefon formati noto‘g‘ri' },
        { field: 'name', message: 'Markaz nomi majburiy' },
      ],
    });

    const setError = vi.fn();
    handleFormApiError(validationErr, setError, false);

    expect(setError).toHaveBeenCalledTimes(2);
    expect(setError).toHaveBeenCalledWith('adminPhone', {
      type: 'server',
      message: 'Telefon formati noto‘g‘ri',
    });
    expect(setError).toHaveBeenCalledWith('name', {
      type: 'server',
      message: 'Markaz nomi majburiy',
    });
  });
});
