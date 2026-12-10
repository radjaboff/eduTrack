import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { apiClient, API_BASE_URL } from '@/api/client';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  registerSessionExpiredHandler,
  saveTokenPair,
} from '@/api/tokenStore';

// Auth interceptor (parallel refresh navbati va muvaffaqiyatsiz refresh) testlari (TZ 15.5, 15.9)
let refreshCallCount = 0;
let failRefresh = false;

const server = setupServer(
  http.post(`${API_BASE_URL}/auth/refresh`, async () => {
    refreshCallCount += 1;
    if (failRefresh) {
      return HttpResponse.json(
        {
          success: false,
          code: 'UNAUTHORIZED',
          message: 'Refresh token eskirgan',
          timestamp: new Date().toISOString(),
          path: '/api/v1/auth/refresh',
        },
        { status: 401 },
      );
    }
    return HttpResponse.json({
      success: true,
      message: 'OK',
      data: {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
        tokenType: 'Bearer',
        expiresInSeconds: 900,
        user: {
          id: 1,
          centerId: null,
          firstName: 'Akmal',
          lastName: 'Rajabov',
          phone: '+998900000000',
          role: 'SUPER_ADMIN',
        },
      },
      timestamp: new Date().toISOString(),
    });
  }),
  http.get(`${API_BASE_URL}/protected-resource`, ({ request }) => {
    const auth = request.headers.get('Authorization');
    if (auth !== 'Bearer new-access-token') {
      return HttpResponse.json(
        {
          success: false,
          code: 'TOKEN_EXPIRED',
          message: 'Token muddati tugagan',
          timestamp: new Date().toISOString(),
          path: '/api/v1/protected-resource',
        },
        { status: 401 },
      );
    }
    return HttpResponse.json({
      success: true,
      message: 'OK',
      data: { ok: true },
      timestamp: new Date().toISOString(),
    });
  }),
);

beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  clearTokens();
  refreshCallCount = 0;
  failRefresh = false;
});
afterAll(() => server.close());

describe('auth interceptor refresh navbati', () => {
  it('bir vaqtda bir nechta TOKEN_EXPIRED bo‘lganda faqat bitta refresh chaqiradi', async () => {
    saveTokenPair('expired-access', 'old-refresh');

    const [res1, res2, res3] = await Promise.all([
      apiClient.get('/protected-resource'),
      apiClient.get('/protected-resource'),
      apiClient.get('/protected-resource'),
    ]);

    expect(refreshCallCount).toBe(1);
    expect(getAccessToken()).toBe('new-access-token');
    expect(getRefreshToken()).toBe('new-refresh-token');
    expect(res1.data.data.ok).toBe(true);
    expect(res2.data.data.ok).toBe(true);
    expect(res3.data.data.ok).toBe(true);
  });

  it('refresh muvaffaqiyatsiz bo‘lsa tokenlarni tozalaydi va sessiya tugashi handlerini chaqiradi', async () => {
    failRefresh = true;
    const onExpired = vi.fn();
    registerSessionExpiredHandler(onExpired);
    saveTokenPair('expired-access', 'bad-refresh');

    await expect(apiClient.get('/protected-resource')).rejects.toThrow();

    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });
});
