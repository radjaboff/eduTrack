import { http, HttpResponse } from 'msw';
import type {
  ApiError,
  ApiResponse,
  Assignment,
  AttendanceMatrixResponse,
  Center,
  CenterHoliday,
  CenterSettings,
  CenterStatus,
  Course,
  CourseRequest,
  CourseStatus,
  CreateAssignmentRequest,
  CreateCenterRequest,
  CreateGroupRequest,
  CreateHolidayRequest,
  CreateLessonRequest,
  CreateUserRequest,
  DayOfWeek,
  Enrollment,
  ExamGradesRequest,
  Feature,
  GenerateLessonsRequest,
  GenerateModuleRequest,
  Grade,
  GradeRequest,
  Group,
  GroupStatus,
  Lesson,
  LoginRequest,
  MarkAttendanceRequest,
  PageResponse,
  RefreshRequest,
  RescheduleLessonRequest,
  Role,
  StudentAttendance,
  StudentGrades,
  TokenResponse,
  UpdateCenterRequest,
  UpdateFeaturesRequest,
  UpdateGroupRequest,
  UpdateLessonRequest,
  UpdateUserRequest,
  User,
  UserStatus,
} from '@/api/types';
import type { StudentGroupItem } from '@/api/types.planned';
import { pickNextValidLessonDates } from '@/utils/schedule';
import {
  DEFAULT_CENTER_FEATURES,
  MOCK_ACCOUNTS,
  MOCK_ASSIGNMENTS,
  MOCK_ATTENDANCE,
  MOCK_CENTERS,
  MOCK_CENTER_FEATURES_BY_ID,
  MOCK_CENTER_HOLIDAYS_BY_ID,
  MOCK_CENTER_SETTINGS_BY_ID,
  MOCK_COURSES,
  MOCK_ENROLLMENTS,
  MOCK_GRADES,
  MOCK_GROUPS,
  MOCK_LESSONS,
  MOCK_PARENT_LINKS,
  MOCK_SUBMISSIONS,
  MOCK_USERS,
} from './data';
import { createPlannedHandlers } from './plannedHandlers';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

// Mock rejimda faol access va refresh tokenlarni xotirada saqlash
const activeAccessTokens = new Map<string, number>();
const activeRefreshTokens = new Map<string, number>();

// Muvaffaqiyatli ApiResponse konvertini yasaydi
function okResponse<T>(data: T, message = 'OK', status = 200) {
  const body: ApiResponse<T> = {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };
  return HttpResponse.json(body, { status });
}

// Xato ApiError konvertini yasaydi
function errorResponse(
  status: number,
  code: ApiError['code'],
  message: string,
  path: string,
) {
  const body: ApiError = {
    success: false,
    code,
    message,
    timestamp: new Date().toISOString(),
    path,
  };
  return HttpResponse.json(body, { status });
}

// Foydalanuvchi uchun yangi mock token juftligini yaratadi
function issueTokensForUser(userId: number): TokenResponse {
  const account = MOCK_ACCOUNTS.find((a) => a.user.id === userId)!;
  const suffix = Math.random().toString(36).slice(2, 10);
  const accessToken = `mock-access-${userId}-${suffix}`;
  const refreshToken = `mock-refresh-${userId}-${suffix}`;
  activeAccessTokens.set(accessToken, userId);
  activeRefreshTokens.set(refreshToken, userId);
  return {
    accessToken,
    refreshToken,
    tokenType: 'Bearer',
    expiresInSeconds: 900,
    user: account.user,
  };
}

// Authorization sarlavhasidan mock foydalanuvchini aniqlaydi
function resolveUserFromHeader(request: Request) {
  const auth = request.headers.get('Authorization');
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7);
  const userId = activeAccessTokens.get(token);
  if (userId) {
    return MOCK_ACCOUNTS.find((a) => a.user.id === userId)?.user ?? null;
  }
  const match = token.match(/^mock-access-(\d+)-/);
  if (match) {
    const id = Number(match[1]);
    return MOCK_ACCOUNTS.find((a) => a.user.id === id)?.user ?? null;
  }
  return null;
}

// Ro'yxatni sahifalash helper'i
function paginate<T>(items: T[], page: number, size: number): PageResponse<T> {
  const safeSize = Math.min(Math.max(size, 1), 100);
  const safePage = Math.max(page, 0);
  const start = safePage * safeSize;
  const content = items.slice(start, start + safeSize);
  const totalPages = Math.ceil(items.length / safeSize);
  return {
    content,
    page: safePage,
    size: safeSize,
    totalElements: items.length,
    totalPages: items.length === 0 ? 0 : totalPages,
  };
}

// Guruhdagi faol o'quvchilar sonini qayta hisoblaydi
function syncGroupCounts(groupId: number) {
  const group = MOCK_GROUPS.find((g) => g.id === groupId);
  if (!group) return;
  const activeCount = MOCK_ENROLLMENTS.filter(
    (e) => e.groupId === groupId && e.status === 'ACTIVE',
  ).length;
  group.enrolledCount = activeCount;
  group.availableSeats = Math.max(0, group.maxStudents - activeCount);
}

// Java DayOfWeek qiymatiga JS getDay() raqamini moslashtiradi
const JS_DAY_TO_ENUM: DayOfWeek[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

// Auth, Markazlar va F2 (ADMIN) bosqichlari uchun MSW handler'lari
export const handlers = [
  // ---- AUTH ----
  http.post(`${API_BASE}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as LoginRequest;
    const account = MOCK_ACCOUNTS.find(
      (a) => a.user.phone === body.phone && a.password === body.password,
    );
    if (!account) {
      return errorResponse(401, 'UNAUTHORIZED', "Telefon yoki parol noto'g'ri", '/api/v1/auth/login');
    }
    if (account.blocked) {
      return errorResponse(
        403,
        'ACCESS_DENIED',
        "Akkaunt bloklangan yoki markaz to'xtatilgan",
        '/api/v1/auth/login',
      );
    }
    if (account.user.centerId !== null) {
      const userCenter = MOCK_CENTERS.find((c) => c.id === account.user.centerId);
      if (userCenter?.status === 'SUSPENDED') {
        return errorResponse(
          403,
          'ACCESS_DENIED',
          "Akkaunt bloklangan yoki markaz to'xtatilgan",
          '/api/v1/auth/login',
        );
      }
    }
    return okResponse(issueTokensForUser(account.user.id), 'Xush kelibsiz');
  }),

  http.post(`${API_BASE}/auth/refresh`, async ({ request }) => {
    const body = (await request.json()) as RefreshRequest;
    let userId = activeRefreshTokens.get(body.refreshToken);
    if (!userId) {
      const match = body.refreshToken?.match(/^mock-refresh-(\d+)-/);
      if (match) userId = Number(match[1]);
    }
    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'Refresh token yaroqsiz', '/api/v1/auth/refresh');
    }
    activeRefreshTokens.delete(body.refreshToken);
    return okResponse(issueTokensForUser(userId));
  }),

  http.post(`${API_BASE}/auth/logout`, async ({ request }) => {
    const body = (await request.json()) as RefreshRequest;
    if (body?.refreshToken) activeRefreshTokens.delete(body.refreshToken);
    return okResponse(null, 'Tizimdan chiqildi');
  }),

  http.get(`${API_BASE}/auth/me`, ({ request }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/auth/me');
    return okResponse(user);
  }),

  // ---- CURRENT CENTER & SETTINGS ----
  http.get(`${API_BASE}/centers/current`, ({ request }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'UNAUTHORIZED', 'Avtorizatsiya talab qilinadi', '/api/v1/centers/current');
    if (user.role === 'SUPER_ADMIN' || user.centerId === null) {
      return errorResponse(403, 'ACCESS_DENIED', 'Super admin markazga biriktirilmagan', '/api/v1/centers/current');
    }
    const center = MOCK_CENTERS.find((c) => c.id === user.centerId) ?? MOCK_CENTERS[0];
    return okResponse(center);
  }),

  http.get(`${API_BASE}/centers/current/features`, ({ request }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'UNAUTHORIZED', 'Avtorizatsiya talab qilinadi', '/api/v1/centers/current/features');
    const list =
      user.centerId !== null
        ? MOCK_CENTER_FEATURES_BY_ID[user.centerId] ?? DEFAULT_CENTER_FEATURES
        : DEFAULT_CENTER_FEATURES;
    return okResponse(list);
  }),

  http.get(`${API_BASE}/centers/current/settings`, ({ request }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers/current/settings');
    if (user.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers/current/settings');
    const settings = MOCK_CENTER_SETTINGS_BY_ID[user.centerId ?? 1] ?? MOCK_CENTER_SETTINGS_BY_ID[1];
    return okResponse(settings);
  }),

  http.put(`${API_BASE}/centers/current/settings`, async ({ request }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers/current/settings');
    if (user.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers/current/settings');
    const body = (await request.json()) as CenterSettings;
    MOCK_CENTER_SETTINGS_BY_ID[user.centerId ?? 1] = body;
    return okResponse(body, 'Sozlamalar saqlandi');
  }),

  // ---- CENTER HOLIDAYS ----
  http.get(`${API_BASE}/centers/current/holidays`, ({ request }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers/current/holidays');
    if (user.role !== 'ADMIN' && user.role !== 'TEACHER') {
      return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers/current/holidays');
    }
    const list = [...(MOCK_CENTER_HOLIDAYS_BY_ID[user.centerId ?? 1] ?? [])].sort((a, b) =>
      a.holidayDate.localeCompare(b.holidayDate),
    );
    return okResponse(list);
  }),

  http.post(`${API_BASE}/centers/current/holidays`, async ({ request }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers/current/holidays');
    if (user.role !== 'ADMIN') {
      return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers/current/holidays');
    }
    const centerId = user.centerId ?? 1;
    const body = (await request.json()) as CreateHolidayRequest;
    const list = (MOCK_CENTER_HOLIDAYS_BY_ID[centerId] ??= []);
    if (list.some((h) => h.holidayDate === body.holidayDate)) {
      return errorResponse(409, 'CONFLICT', `Bu sanada bayram kuni allaqachon kiritilgan: ${body.holidayDate}`, '/api/v1/centers/current/holidays');
    }
    const nextId = Math.max(0, ...list.map((h) => h.id)) + 1;
    const created: CenterHoliday = {
      id: nextId,
      holidayDate: body.holidayDate,
      name: body.name.trim(),
      createdAt: new Date().toISOString(),
    };
    list.push(created);
    return okResponse(created, "Bayram kuni qo'shildi", 201);
  }),

  http.delete(`${API_BASE}/centers/current/holidays/:holidayId`, ({ request, params }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers/current/holidays');
    if (user.role !== 'ADMIN') {
      return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers/current/holidays');
    }
    const centerId = user.centerId ?? 1;
    const holidayId = Number(params.holidayId);
    const list = MOCK_CENTER_HOLIDAYS_BY_ID[centerId] ?? [];
    const idx = list.findIndex((h) => h.id === holidayId);
    if (idx === -1) {
      return errorResponse(404, 'NOT_FOUND', 'Bayram kuni topilmadi', `/api/v1/centers/current/holidays/${holidayId}`);
    }
    list.splice(idx, 1);
    return okResponse(null, "Bayram kuni o'chirildi");
  }),

  // ---- SUPER_ADMIN CENTERS ----
  http.get(`${API_BASE}/centers`, ({ request }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers');
    if (user.role !== 'SUPER_ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers');

    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const status = url.searchParams.get('status') as CenterStatus | null;
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 20);
    const [sortField, sortDir] = (url.searchParams.get('sort') ?? 'createdAt,desc').split(',');

    const filtered = MOCK_CENTERS.filter((c) => {
      if (status && c.status !== status) return false;
      if (search && !`${c.name} ${c.address ?? ''} ${c.phone ?? ''}`.toLowerCase().includes(search)) return false;
      return true;
    }).sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortField === 'id') return (a.id - b.id) * dir;
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
    });

    return okResponse(paginate(filtered, page, size));
  }),

  http.post(`${API_BASE}/centers`, async ({ request }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers');
    if (user.role !== 'SUPER_ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers');

    const body = (await request.json()) as CreateCenterRequest;
    if (MOCK_ACCOUNTS.some((a) => a.user.phone === body.adminPhone)) {
      return errorResponse(409, 'CONFLICT', "Bu telefon raqam allaqachon ro'yxatdan o'tgan", '/api/v1/centers');
    }

    const nextId = Math.max(0, ...MOCK_CENTERS.map((c) => c.id)) + 1;
    const created: Center = {
      id: nextId,
      name: body.name.trim(),
      address: body.address?.trim() || null,
      phone: body.phone?.trim() || null,
      logoUrl: null,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    MOCK_CENTERS.unshift(created);
    MOCK_CENTER_FEATURES_BY_ID[nextId] = DEFAULT_CENTER_FEATURES.map((f) => ({ ...f }));
    const nextUserId = Math.max(0, ...MOCK_ACCOUNTS.map((a) => a.user.id)) + 1;
    MOCK_ACCOUNTS.push({
      user: {
        id: nextUserId,
        centerId: nextId,
        firstName: body.adminFirstName.trim(),
        lastName: body.adminLastName.trim(),
        phone: body.adminPhone.trim(),
        role: 'ADMIN',
      },
      password: body.adminPassword,
    });

    return okResponse(created, 'Markaz yaratildi', 201);
  }),

  http.get(`${API_BASE}/centers/:id`, ({ request, params }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers');
    if (user.role !== 'SUPER_ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers');
    const center = MOCK_CENTERS.find((c) => c.id === Number(params.id));
    if (!center) return errorResponse(404, 'NOT_FOUND', 'Markaz topilmadi', `/api/v1/centers/${params.id}`);
    return okResponse(center);
  }),

  http.put(`${API_BASE}/centers/:id`, async ({ request, params }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers');
    if (user.role !== 'SUPER_ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers');
    const center = MOCK_CENTERS.find((c) => c.id === Number(params.id));
    if (!center) return errorResponse(404, 'NOT_FOUND', 'Markaz topilmadi', `/api/v1/centers/${params.id}`);
    const body = (await request.json()) as UpdateCenterRequest;
    center.name = body.name.trim();
    center.address = body.address?.trim() || null;
    center.phone = body.phone?.trim() || null;
    return okResponse(center);
  }),

  http.patch(`${API_BASE}/centers/:id/status`, async ({ request, params }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers');
    if (user.role !== 'SUPER_ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers');
    const center = MOCK_CENTERS.find((c) => c.id === Number(params.id));
    if (!center) return errorResponse(404, 'NOT_FOUND', 'Markaz topilmadi', `/api/v1/centers/${params.id}`);
    const body = (await request.json()) as { status: CenterStatus };
    center.status = body.status;
    return okResponse(center);
  }),

  http.get(`${API_BASE}/centers/:id/features`, ({ request, params }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers');
    if (user.role !== 'SUPER_ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers');
    const id = Number(params.id);
    if (!MOCK_CENTERS.some((c) => c.id === id)) return errorResponse(404, 'NOT_FOUND', 'Markaz topilmadi', `/api/v1/centers/${id}`);
    return okResponse(MOCK_CENTER_FEATURES_BY_ID[id] ?? DEFAULT_CENTER_FEATURES);
  }),

  http.put(`${API_BASE}/centers/:id/features`, async ({ request, params }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/centers');
    if (user.role !== 'SUPER_ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/centers');
    const id = Number(params.id);
    if (!MOCK_CENTERS.some((c) => c.id === id)) return errorResponse(404, 'NOT_FOUND', 'Markaz topilmadi', `/api/v1/centers/${id}`);
    const body = (await request.json()) as UpdateFeaturesRequest;
    const current = MOCK_CENTER_FEATURES_BY_ID[id] ?? DEFAULT_CENTER_FEATURES.map((f) => ({ ...f }));
    const updated = current.map((item) => {
      const override = body.features[item.feature as Feature];
      return override === undefined ? item : { ...item, enabled: override };
    });
    MOCK_CENTER_FEATURES_BY_ID[id] = updated;
    return okResponse(updated);
  }),

  // ---- USERS (ADMIN) ----
  http.get(`${API_BASE}/users`, ({ request }) => {
    const user = resolveUserFromHeader(request);
    if (!user) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/users');
    if (user.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/users');

    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const role = url.searchParams.get('role') as Role | null;
    const status = url.searchParams.get('status') as UserStatus | null;
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 20);
    const [sortField, sortDir] = (url.searchParams.get('sort') ?? 'createdAt,desc').split(',');

    const filtered = MOCK_USERS.filter((u) => {
      if (role && u.role !== role) return false;
      if (status && u.status !== status) return false;
      if (search && !`${u.firstName} ${u.lastName} ${u.phone}`.toLowerCase().includes(search)) return false;
      return true;
    }).sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'firstName') return a.firstName.localeCompare(b.firstName) * dir;
      if (sortField === 'lastName') return a.lastName.localeCompare(b.lastName) * dir;
      if (sortField === 'phone') return a.phone.localeCompare(b.phone) * dir;
      if (sortField === 'role') return a.role.localeCompare(b.role) * dir;
      if (sortField === 'status') return a.status.localeCompare(b.status) * dir;
      if (sortField === 'id') return (a.id - b.id) * dir;
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
    });

    return okResponse(paginate(filtered, page, size));
  }),

  http.post(`${API_BASE}/users`, async ({ request }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/users');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/users');

    const body = (await request.json()) as CreateUserRequest;
    if (MOCK_USERS.some((u) => u.phone === body.phone) || MOCK_ACCOUNTS.some((a) => a.user.phone === body.phone)) {
      return errorResponse(409, 'CONFLICT', "Bu telefon raqam tizimda allaqachon mavjud", '/api/v1/users');
    }

    const nextId = Math.max(0, ...MOCK_USERS.map((u) => u.id), ...MOCK_ACCOUNTS.map((a) => a.user.id)) + 1;
    const created: User = {
      id: nextId,
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      phone: body.phone.trim(),
      role: body.role,
      status: 'ACTIVE',
      avatarUrl: null,
      createdAt: new Date().toISOString(),
    };
    MOCK_USERS.unshift(created);
    MOCK_ACCOUNTS.push({
      user: {
        id: nextId,
        centerId: authUser.centerId,
        firstName: created.firstName,
        lastName: created.lastName,
        phone: created.phone,
        role: created.role,
      },
      password: body.password,
    });
    return okResponse(created, 'Foydalanuvchi yaratildi', 201);
  }),

  http.get(`${API_BASE}/users/:id`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/users');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/users');
    const found = MOCK_USERS.find((u) => u.id === Number(params.id));
    if (!found) return errorResponse(404, 'NOT_FOUND', 'Foydalanuvchi topilmadi', `/api/v1/users/${params.id}`);
    return okResponse(found);
  }),

  http.put(`${API_BASE}/users/:id`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/users');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/users');
    const id = Number(params.id);
    const found = MOCK_USERS.find((u) => u.id === id);
    if (!found) return errorResponse(404, 'NOT_FOUND', 'Foydalanuvchi topilmadi', `/api/v1/users/${id}`);
    const body = (await request.json()) as UpdateUserRequest;
    if (MOCK_USERS.some((u) => u.id !== id && u.phone === body.phone)) {
      return errorResponse(409, 'CONFLICT', "Bu telefon raqam tizimda allaqachon mavjud", `/api/v1/users/${id}`);
    }
    found.firstName = body.firstName.trim();
    found.lastName = body.lastName.trim();
    found.phone = body.phone.trim();
    return okResponse(found);
  }),

  http.patch(`${API_BASE}/users/:id/status`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/users');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/users');
    const id = Number(params.id);
    if (id === authUser.id) {
      return errorResponse(409, 'CONFLICT', "Admin o'zini bloklay olmaydi", `/api/v1/users/${id}/status`);
    }
    const found = MOCK_USERS.find((u) => u.id === id);
    if (!found) return errorResponse(404, 'NOT_FOUND', 'Foydalanuvchi topilmadi', `/api/v1/users/${id}/status`);
    const body = (await request.json()) as { status: UserStatus };
    found.status = body.status;
    return okResponse(found);
  }),

  http.put(`${API_BASE}/users/:id/password`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/users');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/users');
    const id = Number(params.id);
    const body = (await request.json()) as { newPassword: string };
    const acc = MOCK_ACCOUNTS.find((a) => a.user.id === id);
    if (!acc) return errorResponse(404, 'NOT_FOUND', 'Foydalanuvchi topilmadi', `/api/v1/users/${id}/password`);
    acc.password = body.newPassword;
    return okResponse(null, 'Parol yangilandi');
  }),

  http.delete(`${API_BASE}/users/:id`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/users');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/users');
    const id = Number(params.id);
    if (id === authUser.id) {
      return errorResponse(409, 'CONFLICT', "Admin o'zini o'chira olmaydi", `/api/v1/users/${id}`);
    }
    const index = MOCK_USERS.findIndex((u) => u.id === id);
    if (index === -1) return errorResponse(404, 'NOT_FOUND', 'Foydalanuvchi topilmadi', `/api/v1/users/${id}`);
    MOCK_USERS.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- PARENT <-> STUDENT LINKS ----
  http.get(`${API_BASE}/students/:studentId/parents`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/students');
    const studentId = Number(params.studentId);
    const parentIds = MOCK_PARENT_LINKS[studentId] ?? [];
    const parents = MOCK_USERS.filter((u) => parentIds.includes(u.id));
    return okResponse(parents);
  }),

  http.post(`${API_BASE}/students/:studentId/parents/:parentId`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/students');
    const studentId = Number(params.studentId);
    const parentId = Number(params.parentId);
    const current = MOCK_PARENT_LINKS[studentId] ?? [];
    if (!current.includes(parentId)) {
      MOCK_PARENT_LINKS[studentId] = [...current, parentId];
    }
    return okResponse(null, "Bog'landi", 201);
  }),

  http.delete(`${API_BASE}/students/:studentId/parents/:parentId`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/students');
    const studentId = Number(params.studentId);
    const parentId = Number(params.parentId);
    MOCK_PARENT_LINKS[studentId] = (MOCK_PARENT_LINKS[studentId] ?? []).filter((id) => id !== parentId);
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- COURSES ----
  http.get(`${API_BASE}/courses`, ({ request }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/courses');
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const status = (url.searchParams.get('status') as CourseStatus | null) ?? 'ACTIVE';
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 20);
    const [sortField, sortDir] = (url.searchParams.get('sort') ?? 'createdAt,desc').split(',');

    const filtered = MOCK_COURSES.filter((c) => {
      if (status && c.status !== status) return false;
      if (search && !`${c.name} ${c.description ?? ''}`.toLowerCase().includes(search)) return false;
      return true;
    }).sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortField === 'price') return (a.price - b.price) * dir;
      if (sortField === 'durationMonths') return (a.durationMonths - b.durationMonths) * dir;
      if (sortField === 'id') return (a.id - b.id) * dir;
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
    });

    return okResponse(paginate(filtered, page, size));
  }),

  http.post(`${API_BASE}/courses`, async ({ request }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/courses');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/courses');
    const body = (await request.json()) as CourseRequest;
    const nextId = Math.max(0, ...MOCK_COURSES.map((c) => c.id)) + 1;
    const created: Course = {
      id: nextId,
      name: body.name.trim(),
      description: body.description?.trim() || null,
      price: body.price,
      durationMonths: body.durationMonths,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    MOCK_COURSES.unshift(created);
    return okResponse(created, 'Kurs yaratildi', 201);
  }),

  http.put(`${API_BASE}/courses/:id`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/courses');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/courses');
    const course = MOCK_COURSES.find((c) => c.id === Number(params.id));
    if (!course) return errorResponse(404, 'NOT_FOUND', 'Kurs topilmadi', `/api/v1/courses/${params.id}`);
    const body = (await request.json()) as CourseRequest;
    course.name = body.name.trim();
    course.description = body.description?.trim() || null;
    course.price = body.price;
    course.durationMonths = body.durationMonths;
    return okResponse(course);
  }),

  http.delete(`${API_BASE}/courses/:id`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/courses');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/courses');
    const course = MOCK_COURSES.find((c) => c.id === Number(params.id));
    if (!course) return errorResponse(404, 'NOT_FOUND', 'Kurs topilmadi', `/api/v1/courses/${params.id}`);
    course.status = 'ARCHIVED';
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- GROUPS ----
  http.get(`${API_BASE}/groups`, ({ request }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    const url = new URL(request.url);
    const courseId = url.searchParams.get('courseId') ? Number(url.searchParams.get('courseId')) : null;
    const teacherId = url.searchParams.get('teacherId') ? Number(url.searchParams.get('teacherId')) : null;
    const status = url.searchParams.get('status') as GroupStatus | null;
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 20);
    const [sortField, sortDir] = (url.searchParams.get('sort') ?? 'createdAt,desc').split(',');

    const filtered = MOCK_GROUPS.filter((g) => {
      if (authUser.role === 'TEACHER' && g.teacher.id !== authUser.id) return false;
      if (courseId && g.course.id !== courseId) return false;
      if (teacherId && g.teacher.id !== teacherId) return false;
      if (status && g.status !== status) return false;
      return true;
    }).sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortField === 'startDate') return a.startDate.localeCompare(b.startDate) * dir;
      if (sortField === 'maxStudents') return (a.maxStudents - b.maxStudents) * dir;
      if (sortField === 'status') return a.status.localeCompare(b.status) * dir;
      return (a.id - b.id) * dir;
    });

    return okResponse(paginate(filtered, page, size));
  }),

  http.post(`${API_BASE}/groups`, async ({ request }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/groups');

    const body = (await request.json()) as CreateGroupRequest;
    const course = MOCK_COURSES.find((c) => c.id === body.courseId && c.status === 'ACTIVE');
    const teacher = MOCK_USERS.find((u) => u.id === body.teacherId && u.role === 'TEACHER');
    if (!course || !teacher) {
      return errorResponse(400, 'VALIDATION_ERROR', "Faol kurs yoki o'qituvchi topilmadi", '/api/v1/groups');
    }

    const nextId = Math.max(0, ...MOCK_GROUPS.map((g) => g.id)) + 1;
    const created: Group = {
      id: nextId,
      name: body.name.trim(),
      course: { id: course.id, name: course.name },
      teacher: { id: teacher.id, fullName: `${teacher.firstName} ${teacher.lastName}` },
      startDate: body.startDate,
      endDate: body.endDate || null,
      maxStudents: body.maxStudents,
      lessonsPerModule: body.lessonsPerModule ?? 12,
      enrolledCount: 0,
      availableSeats: body.maxStudents,
      status: 'ACTIVE',
      schedule: body.schedule,
    };
    MOCK_GROUPS.unshift(created);
    return okResponse(created, 'Guruh yaratildi', 201);
  }),

  http.get(`${API_BASE}/groups/:id`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    const group = MOCK_GROUPS.find((g) => g.id === Number(params.id));
    if (!group) return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/groups/${params.id}`);
    if (authUser.role === 'TEACHER' && group.teacher.id !== authUser.id) {
      return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/groups/${params.id}`);
    }
    return okResponse(group);
  }),

  http.put(`${API_BASE}/groups/:id`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/groups');

    const group = MOCK_GROUPS.find((g) => g.id === Number(params.id));
    if (!group) return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/groups/${params.id}`);

    const body = (await request.json()) as UpdateGroupRequest;
    if (body.maxStudents < group.enrolledCount) {
      return errorResponse(
        409,
        'CONFLICT',
        `Sig'im hozirgi o'quvchilar sonidan (${group.enrolledCount}) kam bo'lishi mumkin emas`,
        `/api/v1/groups/${group.id}`,
      );
    }

    const teacher = MOCK_USERS.find((u) => u.id === body.teacherId && u.role === 'TEACHER');
    if (teacher) {
      group.teacher = { id: teacher.id, fullName: `${teacher.firstName} ${teacher.lastName}` };
    }
    group.name = body.name.trim();
    group.startDate = body.startDate;
    group.endDate = body.endDate || null;
    group.maxStudents = body.maxStudents;
    if (body.lessonsPerModule) {
      group.lessonsPerModule = body.lessonsPerModule;
    }
    group.status = body.status;
    group.schedule = body.schedule;
    syncGroupCounts(group.id);
    return okResponse(group);
  }),

  // ---- ENROLLMENTS & STUDENT GROUPS ----
  http.get(`${API_BASE}/groups/:groupId/students`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    const groupId = Number(params.groupId);
    const items = MOCK_ENROLLMENTS.filter((e) => e.groupId === groupId && e.status === 'ACTIVE');
    return okResponse(items);
  }),

  http.get(`${API_BASE}/students/:studentId/groups`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/students');
    const studentId = Number(params.studentId);
    const items: StudentGroupItem[] = MOCK_ENROLLMENTS.filter(
      (e) => e.student.id === studentId && e.status === 'ACTIVE',
    )
      .map((e) => {
        const g = MOCK_GROUPS.find((grp) => grp.id === e.groupId);
        if (!g) return null;
        return {
          enrollmentId: e.id,
          enrolledAt: e.enrolledAt,
          group: {
            id: g.id,
            name: g.name,
            courseName: g.course.name,
            teacher: g.teacher,
            schedule: g.schedule,
            startDate: g.startDate,
            endDate: g.endDate,
            status: g.status,
          },
        } satisfies StudentGroupItem;
      })
      .filter((x): x is StudentGroupItem => x !== null);
    return okResponse(items);
  }),

  http.post(`${API_BASE}/enrollments`, async ({ request }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/enrollments');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/enrollments');

    const body = (await request.json()) as { studentId: number; groupId: number };
    const group = MOCK_GROUPS.find((g) => g.id === body.groupId);
    const student = MOCK_USERS.find((u) => u.id === body.studentId && u.role === 'STUDENT');
    if (!group || !student) {
      return errorResponse(404, 'NOT_FOUND', "Guruh yoki o'quvchi topilmadi", '/api/v1/enrollments');
    }

    const already = MOCK_ENROLLMENTS.some(
      (e) => e.groupId === group.id && e.student.id === student.id && e.status === 'ACTIVE',
    );
    if (already) {
      return errorResponse(409, 'ALREADY_ENROLLED', "O'quvchi bu guruhga allaqachon yozilgan", '/api/v1/enrollments');
    }

    if (group.enrolledCount >= group.maxStudents) {
      return errorResponse(409, 'GROUP_CAPACITY_EXCEEDED', "Guruh to'lgan", '/api/v1/enrollments');
    }

    const nextId = Math.max(0, ...MOCK_ENROLLMENTS.map((e) => e.id)) + 1;
    const created: Enrollment = {
      id: nextId,
      groupId: group.id,
      student: {
        id: student.id,
        fullName: `${student.firstName} ${student.lastName}`,
        phone: student.phone,
      },
      status: 'ACTIVE',
      enrolledAt: new Date().toISOString(),
      leftAt: null,
    };
    MOCK_ENROLLMENTS.unshift(created);
    syncGroupCounts(group.id);
    return okResponse(created, "O'quvchi guruhga yozildi", 201);
  }),

  http.delete(`${API_BASE}/enrollments/:id`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/enrollments');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/enrollments');
    const enrollment = MOCK_ENROLLMENTS.find((e) => e.id === Number(params.id));
    if (!enrollment) return errorResponse(404, 'NOT_FOUND', 'Yozilish topilmadi', `/api/v1/enrollments/${params.id}`);
    enrollment.status = 'LEFT';
    enrollment.leftAt = new Date().toISOString();
    syncGroupCounts(enrollment.groupId);
    return new HttpResponse(null, { status: 204 });
  }),

  http.patch(`${API_BASE}/enrollments/:id/transfer`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/enrollments');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/enrollments');

    const enrollment = MOCK_ENROLLMENTS.find((e) => e.id === Number(params.id));
    if (!enrollment) return errorResponse(404, 'NOT_FOUND', 'Yozilish topilmadi', `/api/v1/enrollments/${params.id}`);

    const body = (await request.json()) as { targetGroupId: number };
    const target = MOCK_GROUPS.find((g) => g.id === body.targetGroupId);
    if (!target) return errorResponse(404, 'NOT_FOUND', 'Yangi guruh topilmadi', `/api/v1/enrollments/${params.id}/transfer`);

    if (
      MOCK_ENROLLMENTS.some(
        (e) => e.groupId === target.id && e.student.id === enrollment.student.id && e.status === 'ACTIVE',
      )
    ) {
      return errorResponse(409, 'ALREADY_ENROLLED', "O'quvchi bu guruhga allaqachon yozilgan", `/api/v1/enrollments/${params.id}/transfer`);
    }
    if (target.enrolledCount >= target.maxStudents) {
      return errorResponse(409, 'GROUP_CAPACITY_EXCEEDED', "Guruh to'lgan", `/api/v1/enrollments/${params.id}/transfer`);
    }

    const oldGroupId = enrollment.groupId;
    enrollment.status = 'LEFT';
    enrollment.leftAt = new Date().toISOString();

    const nextId = Math.max(0, ...MOCK_ENROLLMENTS.map((e) => e.id)) + 1;
    const created: Enrollment = {
      id: nextId,
      groupId: target.id,
      student: enrollment.student,
      status: 'ACTIVE',
      enrolledAt: new Date().toISOString(),
      leftAt: null,
    };
    MOCK_ENROLLMENTS.unshift(created);
    syncGroupCounts(oldGroupId);
    syncGroupCounts(target.id);
    return okResponse(created, "O'quvchi ko'chirildi");
  }),

  // ---- LESSONS ----
  http.get(`${API_BASE}/groups/:groupId/lessons`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    const groupId = Number(params.groupId);
    const url = new URL(request.url);
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 20);
    const [, sortDir] = (url.searchParams.get('sort') ?? 'lessonDate,desc').split(',');

    const filtered = MOCK_LESSONS.filter((l) => {
      if (l.groupId !== groupId) return false;
      if (from && l.lessonDate < from) return false;
      if (to && l.lessonDate > to) return false;
      return true;
    }).sort((a, b) =>
      sortDir === 'asc'
        ? a.lessonDate.localeCompare(b.lessonDate)
        : b.lessonDate.localeCompare(a.lessonDate),
    );

    return okResponse(paginate(filtered, page, size));
  }),

  http.post(`${API_BASE}/groups/:groupId/lessons`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    const groupId = Number(params.groupId);
    const group = MOCK_GROUPS.find((g) => g.id === groupId);
    if (!group) return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/groups/${groupId}/lessons`);

    const body = (await request.json()) as CreateLessonRequest;
    if (body.lessonDate < group.startDate || (group.endDate && body.lessonDate > group.endDate)) {
      return errorResponse(400, 'VALIDATION_ERROR', "Dars sanasi guruh boshlanish va tugash sanalari oralig'ida bo'lishi kerak", `/api/v1/groups/${groupId}/lessons`);
    }
    if (MOCK_LESSONS.some((l) => l.groupId === groupId && l.lessonDate === body.lessonDate)) {
      return errorResponse(409, 'CONFLICT', 'Bu sanaga dars allaqachon yaratilgan', `/api/v1/groups/${groupId}/lessons`);
    }

    const nextId = Math.max(0, ...MOCK_LESSONS.map((l) => l.id)) + 1;
    const moduleLessons = MOCK_LESSONS.filter((l) => l.groupId === groupId && l.moduleNumber === 1);
    const created: Lesson = {
      id: nextId,
      groupId,
      lessonDate: body.lessonDate,
      topic: body.topic?.trim() || null,
      moduleNumber: 1,
      lessonOrder: moduleLessons.length + 1,
      status: 'SCHEDULED',
      createdAt: new Date().toISOString(),
    };
    MOCK_LESSONS.unshift(created);
    return okResponse(created, 'Dars yaratildi', 201);
  }),

  http.post(`${API_BASE}/groups/:groupId/lessons/generate`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/groups');
    const groupId = Number(params.groupId);
    const group = MOCK_GROUPS.find((g) => g.id === groupId);
    if (!group) return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/groups/${groupId}/lessons/generate`);

    const body = (await request.json()) as GenerateLessonsRequest;
    const start = new Date(`${body.from}T00:00:00Z`);
    const end = new Date(`${body.to}T00:00:00Z`);
    const createdList: Lesson[] = [];
    const scheduledDays = new Set(group.schedule.map((s) => s.dayOfWeek));
    const holidays = new Set((MOCK_CENTER_HOLIDAYS_BY_ID[authUser.centerId ?? 1] ?? []).map((h) => h.holidayDate));

    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
      const iso = d.toISOString().slice(0, 10);
      const dayEnum = JS_DAY_TO_ENUM[d.getUTCDay()];
      if (!scheduledDays.has(dayEnum)) continue;
      if (holidays.has(iso)) continue;
      if (iso < group.startDate || (group.endDate && iso > group.endDate)) continue;
      if (MOCK_LESSONS.some((l) => l.groupId === groupId && l.lessonDate === iso)) continue;

      const nextId = Math.max(0, ...MOCK_LESSONS.map((l) => l.id)) + 1;
      const lesson: Lesson = {
        id: nextId,
        groupId,
        lessonDate: iso,
        topic: null,
        moduleNumber: 1,
        lessonOrder: MOCK_LESSONS.filter((l) => l.groupId === groupId && l.moduleNumber === 1).length + 1,
        status: 'SCHEDULED',
        createdAt: new Date().toISOString(),
      };
      MOCK_LESSONS.push(lesson);
      createdList.push(lesson);
    }

    return okResponse(createdList, `${createdList.length} ta dars yaratildi`, 201);
  }),

  // ---- MODULLAR VA DARS SURISH ----
  http.post(`${API_BASE}/groups/:groupId/modules/generate`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/groups');
    const groupId = Number(params.groupId);
    const group = MOCK_GROUPS.find((g) => g.id === groupId);
    if (!group) return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/groups/${groupId}/modules/generate`);

    const body = ((await request.json().catch(() => ({}))) ?? {}) as GenerateModuleRequest;
    const groupLessons = MOCK_LESSONS.filter((l) => l.groupId === groupId);
    const maxModule = groupLessons.reduce((acc, l) => Math.max(acc, l.moduleNumber), 0);
    const moduleNumber = body.moduleNumber ?? maxModule + 1;
    const count = body.lessonsCount ?? group.lessonsPerModule ?? 12;

    if (groupLessons.some((l) => l.moduleNumber === moduleNumber)) {
      return errorResponse(409, 'CONFLICT', `${moduleNumber}-modul uchun darslar allaqachon yaratilgan`, `/api/v1/groups/${groupId}/modules/generate`);
    }

    const lastDate = groupLessons.map((l) => l.lessonDate).sort().at(-1);
    let defaultStart = group.startDate;
    if (lastDate) {
      const d = new Date(`${lastDate}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + 1);
      defaultStart = d.toISOString().slice(0, 10);
    }
    const startDate = body.startDate && body.startDate >= group.startDate ? body.startDate : defaultStart;
    const holidays = (MOCK_CENTER_HOLIDAYS_BY_ID[authUser.centerId ?? 1] ?? []).map((h) => h.holidayDate);
    const occupied = groupLessons.map((l) => l.lessonDate);
    const dates = pickNextValidLessonDates({
      startDate,
      endDate: group.endDate,
      scheduleDays: group.schedule.map((s) => s.dayOfWeek),
      holidayDates: holidays,
      occupiedDates: occupied,
      count,
    });

    const created: Lesson[] = dates.map((iso, idx) => {
      const nextId = Math.max(0, ...MOCK_LESSONS.map((l) => l.id)) + 1;
      const lesson: Lesson = {
        id: nextId,
        groupId,
        lessonDate: iso,
        topic: `${moduleNumber}-modul, ${idx + 1}-dars`,
        moduleNumber,
        lessonOrder: idx + 1,
        status: 'SCHEDULED',
        createdAt: new Date().toISOString(),
      };
      MOCK_LESSONS.push(lesson);
      return lesson;
    });

    return okResponse(created, `${created.length} ta darsdan iborat modul yaratildi`, 201);
  }),

  http.post(`${API_BASE}/lessons/:lessonId/reschedule`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/lessons');
    if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/lessons');
    const lessonId = Number(params.lessonId);
    const target = MOCK_LESSONS.find((l) => l.id === lessonId);
    if (!target) return errorResponse(404, 'NOT_FOUND', 'Dars topilmadi', `/api/v1/lessons/${lessonId}/reschedule`);
    if (target.status === 'COMPLETED') {
      return errorResponse(409, 'CONFLICT', "Yakunlangan darsni ko'chirib yoki bekor qilib bo'lmaydi", `/api/v1/lessons/${lessonId}/reschedule`);
    }

    const group = MOCK_GROUPS.find((g) => g.id === target.groupId)!;
    const body = (await request.json()) as RescheduleLessonRequest;
    const getModuleLessons = () =>
      MOCK_LESSONS.filter((l) => l.groupId === group.id && l.moduleNumber === target.moduleNumber).sort(
        (a, b) => (a.lessonOrder ?? 0) - (b.lessonOrder ?? 0) || a.lessonDate.localeCompare(b.lessonDate),
      );

    if (body.mode === 'CANCEL') {
      target.status = 'CANCELLED';
      return okResponse(getModuleLessons(), 'Dars bekor qilindi');
    }

    if (body.mode === 'MOVE_DATE') {
      if (!body.newDate) {
        return errorResponse(400, 'VALIDATION_ERROR', "Yangi sana ko'rsatilishi shart", `/api/v1/lessons/${lessonId}/reschedule`);
      }
      if (
        body.newDate !== target.lessonDate &&
        MOCK_LESSONS.some((l) => l.groupId === group.id && l.lessonDate === body.newDate)
      ) {
        return errorResponse(409, 'CONFLICT', 'Bu sanada guruhda boshqa dars mavjud', `/api/v1/lessons/${lessonId}/reschedule`);
      }
      target.lessonDate = body.newDate;
      target.status = 'SCHEDULED';
      return okResponse(getModuleLessons(), "Dars sanasi ko'chirildi");
    }

    // SHIFT rejimi: shu dars va moduldagi keyingi SCHEDULED darslarni keyingi valid kunga surish
    const toShift = getModuleLessons().filter(
      (l) => l.id === target.id || (l.lessonDate >= target.lessonDate && l.status === 'SCHEDULED'),
    );
    const shiftIds = new Set(toShift.map((l) => l.id));
    const occupied = MOCK_LESSONS.filter((l) => l.groupId === group.id && !shiftIds.has(l.id)).map(
      (l) => l.lessonDate,
    );
    const nextDay = new Date(`${target.lessonDate}T00:00:00Z`);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    const holidays = (MOCK_CENTER_HOLIDAYS_BY_ID[authUser.centerId ?? 1] ?? []).map((h) => h.holidayDate);
    const newDates = pickNextValidLessonDates({
      startDate: nextDay.toISOString().slice(0, 10),
      endDate: group.endDate,
      scheduleDays: group.schedule.map((s) => s.dayOfWeek),
      holidayDates: holidays,
      occupiedDates: occupied,
      count: toShift.length,
    });
    if (newDates.length < toShift.length) {
      return errorResponse(409, 'CONFLICT', "Guruh tugash sanasigacha bo'sh jadval kuni yetarli emas", `/api/v1/lessons/${lessonId}/reschedule`);
    }
    toShift.forEach((l, idx) => {
      l.lessonDate = newDates[idx];
      l.status = 'SCHEDULED';
    });
    return okResponse(getModuleLessons(), 'Dars va keyingi darslar jadvali surildi');
  }),

  http.patch(`${API_BASE}/lessons/:lessonId/complete`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/lessons');
    const lesson = MOCK_LESSONS.find((l) => l.id === Number(params.lessonId));
    if (!lesson) return errorResponse(404, 'NOT_FOUND', 'Dars topilmadi', `/api/v1/lessons/${params.lessonId}/complete`);
    if (lesson.status === 'CANCELLED') {
      return errorResponse(409, 'CONFLICT', "Bekor qilingan darsni yakunlab bo'lmaydi", `/api/v1/lessons/${params.lessonId}/complete`);
    }
    lesson.status = 'COMPLETED';
    return okResponse(lesson, 'Dars yakunlandi');
  }),

  http.patch(`${API_BASE}/lessons/:lessonId`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/lessons');
    const lesson = MOCK_LESSONS.find((l) => l.id === Number(params.lessonId));
    if (!lesson) return errorResponse(404, 'NOT_FOUND', 'Dars topilmadi', `/api/v1/lessons/${params.lessonId}`);
    const body = (await request.json()) as UpdateLessonRequest;
    lesson.topic = body.topic?.trim() || null;
    return okResponse(lesson, 'Dars mavzusi yangilandi');
  }),

  // ---- ATTENDANCE MATRIX ----
  http.get(`${API_BASE}/groups/:groupId/attendance/matrix`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    if (authUser.role !== 'ADMIN' && authUser.role !== 'TEACHER') {
      return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/groups');
    }
    const groupId = Number(params.groupId);
    const group = MOCK_GROUPS.find((g) => g.id === groupId);
    if (!group) return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/groups/${groupId}/attendance/matrix`);
    if (authUser.role === 'TEACHER' && group.teacher.id !== authUser.id) {
      return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/groups/${groupId}/attendance/matrix`);
    }

    const url = new URL(request.url);
    const requestedModule = url.searchParams.get('moduleNumber') ? Number(url.searchParams.get('moduleNumber')) : null;
    const allLessons = MOCK_LESSONS.filter((l) => l.groupId === groupId).sort(
      (a, b) => a.moduleNumber - b.moduleNumber || (a.lessonOrder ?? 0) - (b.lessonOrder ?? 0) || a.lessonDate.localeCompare(b.lessonDate),
    );
    const availableModules = Array.from(new Set(allLessons.map((l) => l.moduleNumber))).sort((a, b) => a - b);
    if (availableModules.length === 0) availableModules.push(1);

    const currentModuleNumber =
      requestedModule ??
      allLessons.find((l) => l.status === 'SCHEDULED')?.moduleNumber ??
      availableModules[availableModules.length - 1];

    const moduleLessons = allLessons.filter((l) => l.moduleNumber === currentModuleNumber);
    const slotByDay = new Map(group.schedule.map((s) => [s.dayOfWeek, s]));
    const lessons = moduleLessons.map((l, idx) => {
      const dayEnum = JS_DAY_TO_ENUM[new Date(`${l.lessonDate}T00:00:00Z`).getUTCDay()];
      const slot = slotByDay.get(dayEnum);
      return {
        id: l.id,
        moduleNumber: l.moduleNumber,
        lessonOrder: l.lessonOrder ?? idx + 1,
        lessonDate: l.lessonDate,
        topic: l.topic,
        status: l.status,
        startTime: slot?.startTime ?? null,
        endTime: slot?.endTime ?? null,
      };
    });

    const moduleLessonIds = new Set(moduleLessons.map((l) => l.id));
    const activeEnrollments = MOCK_ENROLLMENTS.filter((e) => e.groupId === groupId && e.status === 'ACTIVE');
    const lateWeight = MOCK_CENTER_SETTINGS_BY_ID[authUser.centerId ?? 1]?.lateWeight ?? 0.5;
    let totalP = 0;
    let totalL = 0;
    let totalA = 0;

    const students = activeEnrollments
      .map((enr) => {
        const records: AttendanceMatrixResponse['students'][number]['records'] = {};
        let presentCount = 0;
        let lateCount = 0;
        let absentCount = 0;
        for (const rec of MOCK_ATTENDANCE) {
          if (rec.studentId === enr.student.id && moduleLessonIds.has(rec.lessonId)) {
            records[String(rec.lessonId)] = { status: rec.status, note: rec.note };
            if (rec.status === 'PRESENT') presentCount++;
            else if (rec.status === 'LATE') lateCount++;
            else if (rec.status === 'ABSENT') absentCount++;
          }
        }
        totalP += presentCount;
        totalL += lateCount;
        totalA += absentCount;
        const marked = presentCount + lateCount + absentCount;
        const attendancePercent =
          marked === 0 ? 0 : Math.round(((presentCount + lateCount * lateWeight) / marked) * 100);
        return {
          studentId: enr.student.id,
          fullName: enr.student.fullName,
          phone: enr.student.phone,
          attendancePercent,
          presentCount,
          lateCount,
          absentCount,
          records,
        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));

    const totalMarked = totalP + totalL + totalA;
    const overallAttendancePercent =
      totalMarked === 0 ? 0 : Math.round(((totalP + totalL * lateWeight) / totalMarked) * 100);

    const payload: AttendanceMatrixResponse = {
      groupId: group.id,
      groupName: group.name,
      courseName: group.course.name,
      teacherName: group.teacher.fullName,
      lessonsPerModule: group.lessonsPerModule,
      availableModules,
      currentModuleNumber,
      overallAttendancePercent,
      lessons,
      students,
    };
    return okResponse(payload);
  }),

  // ---- ATTENDANCE ----
  http.get(`${API_BASE}/lessons/:lessonId/attendance`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/lessons');
    const lessonId = Number(params.lessonId);
    const lesson = MOCK_LESSONS.find((l) => l.id === lessonId);
    if (!lesson) return errorResponse(404, 'NOT_FOUND', 'Dars topilmadi', `/api/v1/lessons/${lessonId}/attendance`);

    const activeEnrollments = MOCK_ENROLLMENTS.filter(
      (e) => e.groupId === lesson.groupId && e.status === 'ACTIVE',
    );
    const items = activeEnrollments.map((enr) => {
      const rec = MOCK_ATTENDANCE.find(
        (a) => a.lessonId === lessonId && a.studentId === enr.student.id,
      );
      return {
        studentId: enr.student.id,
        fullName: enr.student.fullName,
        status: rec?.status ?? null,
        note: rec?.note ?? null,
      };
    });

    return okResponse(items);
  }),

  http.get(`${API_BASE}/students/:studentId/attendance`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/students');
    const studentId = Number(params.studentId);
    const student = MOCK_USERS.find((u) => u.id === studentId);
    if (!student) return errorResponse(404, 'NOT_FOUND', "O'quvchi topilmadi", `/api/v1/students/${studentId}/attendance`);

    const url = new URL(request.url);
    const groupId = url.searchParams.get('groupId') ? Number(url.searchParams.get('groupId')) : null;
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');

    const records = MOCK_ATTENDANCE.filter((a) => a.studentId === studentId)
      .map((a) => {
        const lesson = MOCK_LESSONS.find((l) => l.id === a.lessonId);
        const group = lesson ? MOCK_GROUPS.find((g) => g.id === lesson.groupId) : null;
        if (!lesson || !group) return null;
        if (groupId && group.id !== groupId) return null;
        if (from && lesson.lessonDate < from) return null;
        if (to && lesson.lessonDate > to) return null;
        return {
          lessonId: lesson.id,
          lessonDate: lesson.lessonDate,
          groupId: group.id,
          groupName: group.name,
          status: a.status,
          note: a.note,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.lessonDate.localeCompare(a.lessonDate));

    const presentCount = records.filter((r) => r.status === 'PRESENT').length;
    const lateCount = records.filter((r) => r.status === 'LATE').length;
    const absentCount = records.filter((r) => r.status === 'ABSENT').length;
    const markedLessons = records.length;
    const lateWeight = MOCK_CENTER_SETTINGS_BY_ID[1].lateWeight;
    const percent =
      markedLessons === 0
        ? 0
        : Math.round(((presentCount + lateCount * lateWeight) / markedLessons) * 1000) / 10;

    const payload: StudentAttendance = {
      student: { id: student.id, fullName: `${student.firstName} ${student.lastName}` },
      presentCount,
      lateCount,
      absentCount,
      markedLessons,
      percent,
      lateWeight,
      records,
    };

    return okResponse(payload);
  }),

  // ---- ASSIGNMENTS & GRADES ----
  http.get(`${API_BASE}/groups/:groupId/assignments`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    const groupId = Number(params.groupId);
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 20);
    const items = MOCK_ASSIGNMENTS.filter((a) => a.groupId === groupId).sort((a, b) =>
      b.deadline.localeCompare(a.deadline),
    );
    return okResponse(paginate(items, page, size));
  }),

  http.post(`${API_BASE}/groups/:groupId/assignments`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    if (authUser.role !== 'TEACHER') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/groups');
    const groupId = Number(params.groupId);
    const group = MOCK_GROUPS.find((g) => g.id === groupId && g.teacher.id === authUser.id);
    if (!group) return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/groups/${groupId}/assignments`);

    const body = (await request.json()) as CreateAssignmentRequest;
    const nextId = Math.max(0, ...MOCK_ASSIGNMENTS.map((a) => a.id)) + 1;
    const created: Assignment = {
      id: nextId,
      groupId,
      title: body.title.trim(),
      description: body.description?.trim() || null,
      deadline: body.deadline,
      deadlinePassed: new Date(body.deadline).getTime() < Date.now(),
      maxScore: body.maxScore,
      weight: body.weight ?? 1,
      createdAt: new Date().toISOString(),
    };
    MOCK_ASSIGNMENTS.unshift(created);
    return okResponse(created, 'Vazifa yaratildi', 201);
  }),

  http.get(`${API_BASE}/assignments/:id`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/assignments');
    const assignment = MOCK_ASSIGNMENTS.find((a) => a.id === Number(params.id));
    if (!assignment) return errorResponse(404, 'NOT_FOUND', 'Vazifa topilmadi', `/api/v1/assignments/${params.id}`);
    return okResponse(assignment);
  }),

  http.get(`${API_BASE}/assignments/:id/submissions/me`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/assignments');
    const assignmentId = Number(params.id);
    const mine = MOCK_SUBMISSIONS.find(
      (s) => s.assignmentId === assignmentId && s.student.id === authUser.id,
    );
    if (!mine) {
      return errorResponse(404, 'NOT_FOUND', 'Topshirish topilmadi', `/api/v1/assignments/${assignmentId}/submissions/me`);
    }
    return okResponse(mine);
  }),

  http.post(`${API_BASE}/assignments/:id/submissions`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/assignments');
    if (authUser.role !== 'STUDENT') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/assignments');

    const assignmentId = Number(params.id);
    const assignment = MOCK_ASSIGNMENTS.find((a) => a.id === assignmentId);
    if (!assignment) return errorResponse(404, 'NOT_FOUND', 'Vazifa topilmadi', `/api/v1/assignments/${assignmentId}/submissions`);

    const formData = await request.formData();
    const textVal = formData.get('text');
    const fileVal = formData.get('file');
    const textAnswer = typeof textVal === 'string' && textVal.trim() ? textVal.trim() : null;
    const uploadedFile = fileVal instanceof File ? fileVal : null;

    if (!textAnswer && !uploadedFile) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Matn yoki fayl yuborilishi shart', `/api/v1/assignments/${assignmentId}/submissions`);
    }
    if (uploadedFile && uploadedFile.size > 10 * 1024 * 1024) {
      return errorResponse(413, 'FILE_TOO_LARGE', 'Fayl hajmi 10 MB dan oshmasligi kerak', `/api/v1/assignments/${assignmentId}/submissions`);
    }

    const isDeadlinePassed = new Date(assignment.deadline).getTime() < Date.now();
    const existing = MOCK_SUBMISSIONS.find(
      (s) => s.assignmentId === assignmentId && s.student.id === authUser.id,
    );

    if (existing) {
      if (isDeadlinePassed || existing.graded) {
        return errorResponse(409, 'DEADLINE_PASSED', "Muddat o'tgan yoki baholangan vazifani qayta topshirib bo'lmaydi", `/api/v1/assignments/${assignmentId}/submissions`);
      }
      existing.textAnswer = textAnswer;
      existing.hasFile = Boolean(uploadedFile);
      existing.fileName = uploadedFile ? uploadedFile.name : null;
      existing.fileSize = uploadedFile ? uploadedFile.size : null;
      existing.submittedAt = new Date().toISOString();
      return okResponse(existing, 'Javob yangilandi', 201);
    }

    const nextId = Math.max(0, ...MOCK_SUBMISSIONS.map((s) => s.id)) + 1;
    const created = {
      id: nextId,
      assignmentId,
      student: { id: authUser.id, fullName: `${authUser.firstName} ${authUser.lastName}` },
      textAnswer,
      hasFile: Boolean(uploadedFile),
      fileName: uploadedFile ? uploadedFile.name : null,
      fileSize: uploadedFile ? uploadedFile.size : null,
      late: isDeadlinePassed,
      graded: false,
      submittedAt: new Date().toISOString(),
      score: null,
      maxScore: assignment.maxScore,
      gradeComment: null,
    };
    MOCK_SUBMISSIONS.unshift(created);
    return okResponse(created, 'Javob qabul qilindi', 201);
  }),

  http.get(`${API_BASE}/assignments/:id/submissions`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/assignments');
    const assignmentId = Number(params.id);
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 20);
    const items = MOCK_SUBMISSIONS.filter((s) => s.assignmentId === assignmentId);
    return okResponse(paginate(items, page, size));
  }),

  http.get(`${API_BASE}/submissions/:submissionId/file`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/submissions');
    const sub = MOCK_SUBMISSIONS.find((s) => s.id === Number(params.submissionId));
    if (!sub || !sub.hasFile) {
      return errorResponse(404, 'NOT_FOUND', 'Fayl topilmadi', `/api/v1/submissions/${params.submissionId}/file`);
    }
    const content = `EduTrack demo fayl: ${sub.fileName ?? 'javob.txt'}\nO'quvchi: ${sub.student.fullName}`;
    return new HttpResponse(content, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${sub.fileName ?? 'javob.txt'}"`,
      },
    });
  }),

  http.put(`${API_BASE}/submissions/:submissionId/grade`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/submissions');
    if (authUser.role !== 'TEACHER') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/submissions');

    const sub = MOCK_SUBMISSIONS.find((s) => s.id === Number(params.submissionId));
    if (!sub) return errorResponse(404, 'NOT_FOUND', 'Topshirish topilmadi', `/api/v1/submissions/${params.submissionId}/grade`);
    const assignment = MOCK_ASSIGNMENTS.find((a) => a.id === sub.assignmentId)!;
    const group = MOCK_GROUPS.find((g) => g.id === assignment.groupId)!;

    const body = (await request.json()) as GradeRequest;
    if (body.score < 0 || body.score > assignment.maxScore) {
      return errorResponse(400, 'VALIDATION_ERROR', `Ball 0 dan ${assignment.maxScore} gacha bo'lishi kerak`, `/api/v1/submissions/${sub.id}/grade`);
    }

    sub.graded = true;
    sub.score = body.score;
    sub.maxScore = assignment.maxScore;
    sub.gradeComment = body.comment?.trim() || null;

    const percent = Math.round((body.score / assignment.maxScore) * 10000) / 100;
    const existingGrade = MOCK_GRADES.find(
      (g) => g.kind === 'ASSIGNMENT' && g.title === assignment.title && g.studentId === sub.student.id,
    );
    if (existingGrade) {
      existingGrade.score = body.score;
      existingGrade.percent = percent;
      existingGrade.comment = body.comment?.trim() || null;
      existingGrade.gradedAt = new Date().toISOString();
      return okResponse(existingGrade, 'Baho saqlandi');
    }

    const nextGradeId = Math.max(0, ...MOCK_GRADES.map((g) => g.id)) + 1;
    const created: Grade = {
      id: nextGradeId,
      kind: 'ASSIGNMENT',
      title: assignment.title,
      groupId: group.id,
      groupName: group.name,
      studentId: sub.student.id,
      studentName: sub.student.fullName,
      score: body.score,
      maxScore: assignment.maxScore,
      percent,
      weight: assignment.weight,
      comment: body.comment?.trim() || null,
      gradedAt: new Date().toISOString(),
    };
    MOCK_GRADES.unshift(created);
    return okResponse(created, 'Baho saqlandi');
  }),

  http.post(`${API_BASE}/groups/:groupId/exams/grades`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
    if (authUser.role !== 'TEACHER') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/groups');
    const groupId = Number(params.groupId);
    const group = MOCK_GROUPS.find((g) => g.id === groupId && g.teacher.id === authUser.id);
    if (!group) return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/groups/${groupId}/exams/grades`);

    const body = (await request.json()) as ExamGradesRequest;
    const title = body.title.trim();
    const weight = body.weight ?? 1;
    const saved: Grade[] = [];

    for (const rec of body.records) {
      if (rec.score < 0 || rec.score > body.maxScore) {
        return errorResponse(400, 'VALIDATION_ERROR', `Ball 0 dan ${body.maxScore} gacha bo'lishi kerak`, `/api/v1/groups/${groupId}/exams/grades`);
      }
      const student = MOCK_USERS.find((u) => u.id === rec.studentId);
      const studentName = student ? `${student.firstName} ${student.lastName}` : `O'quvchi #${rec.studentId}`;
      const percent = Math.round((rec.score / body.maxScore) * 10000) / 100;

      const existing = MOCK_GRADES.find(
        (g) => g.kind === 'EXAM' && g.groupId === groupId && g.title === title && g.studentId === rec.studentId,
      );
      if (existing) {
        existing.score = rec.score;
        existing.maxScore = body.maxScore;
        existing.percent = percent;
        existing.weight = weight;
        existing.comment = rec.comment?.trim() || null;
        existing.gradedAt = new Date().toISOString();
        saved.push(existing);
      } else {
        const nextId = Math.max(0, ...MOCK_GRADES.map((g) => g.id)) + 1;
        const created: Grade = {
          id: nextId,
          kind: 'EXAM',
          title,
          groupId,
          groupName: group.name,
          studentId: rec.studentId,
          studentName,
          score: rec.score,
          maxScore: body.maxScore,
          percent,
          weight,
          comment: rec.comment?.trim() || null,
          gradedAt: new Date().toISOString(),
        };
        MOCK_GRADES.unshift(created);
        saved.push(created);
      }
    }

    return okResponse(saved, 'Baholar saqlandi');
  }),

  http.post(`${API_BASE}/lessons/:lessonId/attendance`, async ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/lessons');
    if (authUser.role !== 'TEACHER') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/lessons');

    const lessonId = Number(params.lessonId);
    const lesson = MOCK_LESSONS.find((l) => l.id === lessonId);
    if (!lesson) return errorResponse(404, 'NOT_FOUND', 'Dars topilmadi', `/api/v1/lessons/${lessonId}/attendance`);

    const todayIso = new Date().toISOString().slice(0, 10);
    if (lesson.lessonDate > todayIso) {
      return errorResponse(409, 'CONFLICT', 'Kelajakdagi dars uchun davomat belgilab bo‘lmaydi', `/api/v1/lessons/${lessonId}/attendance`);
    }

    const body = (await request.json()) as MarkAttendanceRequest;
    for (const rec of body.records) {
      const existing = MOCK_ATTENDANCE.find(
        (a) => a.lessonId === lessonId && a.studentId === rec.studentId,
      );
      if (existing) {
        existing.status = rec.status;
        existing.note = rec.note?.trim() || null;
      } else {
        MOCK_ATTENDANCE.push({
          lessonId,
          studentId: rec.studentId,
          status: rec.status,
          note: rec.note?.trim() || null,
        });
      }
    }

    const activeEnrollments = MOCK_ENROLLMENTS.filter(
      (e) => e.groupId === lesson.groupId && e.status === 'ACTIVE',
    );
    const items = activeEnrollments.map((enr) => {
      const rec = MOCK_ATTENDANCE.find(
        (a) => a.lessonId === lessonId && a.studentId === enr.student.id,
      );
      return {
        studentId: enr.student.id,
        fullName: enr.student.fullName,
        status: rec?.status ?? null,
        note: rec?.note ?? null,
      };
    });

    return okResponse(items, 'Davomat saqlandi');
  }),

  http.get(`${API_BASE}/students/:studentId/grades`, ({ request, params }) => {
    const authUser = resolveUserFromHeader(request);
    if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/students');
    const studentId = Number(params.studentId);
    const student = MOCK_USERS.find((u) => u.id === studentId);
    if (!student) return errorResponse(404, 'NOT_FOUND', "O'quvchi topilmadi", `/api/v1/students/${studentId}/grades`);

    const url = new URL(request.url);
    const groupId = url.searchParams.get('groupId') ? Number(url.searchParams.get('groupId')) : null;
    const grades = MOCK_GRADES.filter(
      (g) => g.studentId === studentId && (!groupId || g.groupId === groupId),
    ).sort((a, b) => b.gradedAt.localeCompare(a.gradedAt));

    const totalWeight = grades.reduce((acc, g) => acc + g.weight, 0);
    const weightedSum = grades.reduce((acc, g) => acc + (g.score / g.maxScore) * g.weight, 0);
    const averagePercent =
      totalWeight === 0 ? 0 : Math.round((weightedSum / totalWeight) * 1000) / 10;

    const payload: StudentGrades = {
      student: { id: student.id, fullName: `${student.firstName} ${student.lastName}` },
      averagePercent,
      gradesCount: grades.length,
      grades,
    };
    return okResponse(payload);
  }),

  ...createPlannedHandlers(resolveUserFromHeader),
];
