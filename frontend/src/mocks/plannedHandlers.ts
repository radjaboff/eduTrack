import { http, HttpResponse } from 'msw';
import type { ApiError, ApiResponse, PageResponse, PaymentMethod, UserInfo } from '@/api/types';
import type {
  AdminDashboard,
  AttendanceReport,
  CreatePaymentRequest,
  Debt,
  Debtor,
  GroupStatistics,
  Material,
  ParentDashboard,
  PasswordChange,
  Payment,
  RevenueReport,
  StudentAssignmentItem,
  StudentAssignmentStatus,
  StudentDashboard,
  SuperAdminDashboard,
  TeacherDashboard,
} from '@/api/types.planned';
import {
  MOCK_ACCOUNTS,
  MOCK_ASSIGNMENTS,
  MOCK_ATTENDANCE,
  MOCK_CENTERS,
  MOCK_CENTER_SETTINGS_BY_ID,
  MOCK_COURSES,
  MOCK_ENROLLMENTS,
  MOCK_GRADES,
  MOCK_GROUPS,
  MOCK_MATERIALS,
  MOCK_PARENT_LINKS,
  MOCK_PAYMENTS,
  MOCK_SUBMISSIONS,
  MOCK_USERS,
} from './data';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

// Muvaffaqiyatli ApiResponse yasaydi
function okResponse<T>(data: T, message = 'OK', status = 200) {
  const body: ApiResponse<T> = {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };
  return HttpResponse.json(body, { status });
}

// Xato ApiError yasaydi
function errorResponse(
  status: number,
  code: ApiError['code'],
  message: string,
  path: string,
  errors?: { field: string; message: string }[],
) {
  const body: ApiError = {
    success: false,
    code,
    message,
    errors,
    timestamp: new Date().toISOString(),
    path,
  };
  return HttpResponse.json(body, { status });
}

// Sahifalash yordamchisi
function paginate<T>(items: T[], page: number, size: number): PageResponse<T> {
  const safeSize = Math.min(Math.max(size, 1), 100);
  const safePage = Math.max(page, 0);
  const content = items.slice(safePage * safeSize, safePage * safeSize + safeSize);
  const totalPages = Math.ceil(items.length / safeSize);
  return {
    content,
    page: safePage,
    size: safeSize,
    totalElements: items.length,
    totalPages: items.length === 0 ? 0 : totalPages,
  };
}

// O'quvchining guruhlar kesimidagi qarzdorligini hisoblaydi
function computeStudentDebt(studentId: number, filterGroupId?: number | null): Debt {
  const student = MOCK_USERS.find((u) => u.id === studentId);
  const settings = MOCK_CENTER_SETTINGS_BY_ID[1];
  const activeEnrollments = MOCK_ENROLLMENTS.filter(
    (e) =>
      e.student.id === studentId &&
      e.status === 'ACTIVE' &&
      (!filterGroupId || e.groupId === filterGroupId),
  );

  const groups = activeEnrollments
    .map((enr) => {
      const group = MOCK_GROUPS.find((g) => g.id === enr.groupId);
      const course = group ? MOCK_COURSES.find((c) => c.id === group.course.id) : null;
      if (!group || !course) return null;

      const expected = course.price;
      const paid = MOCK_PAYMENTS.filter(
        (p) => p.student.id === studentId && p.group.id === group.id,
      ).reduce((sum, p) => sum + p.amount, 0);

      return {
        groupId: group.id,
        groupName: group.name,
        courseName: course.name,
        paymentModel: settings.paymentModel,
        expected,
        paid,
        debt: expected - paid,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const totalExpected = groups.reduce((s, g) => s + g.expected, 0);
  const totalPaid = groups.reduce((s, g) => s + g.paid, 0);

  return {
    student: {
      id: studentId,
      fullName: student ? `${student.firstName} ${student.lastName}` : `O'quvchi #${studentId}`,
    },
    currency: settings.currency,
    groups,
    totalExpected,
    totalPaid,
    totalDebt: totalExpected - totalPaid,
  };
}

// Barcha qarzdor o'quvchi-guruh juftliklarini hisoblaydi
function computeAllDebtors(filterGroupId?: number | null): Debtor[] {
  const debtors: Debtor[] = [];
  for (const enr of MOCK_ENROLLMENTS) {
    if (enr.status !== 'ACTIVE') continue;
    if (filterGroupId && enr.groupId !== filterGroupId) continue;
    const group = MOCK_GROUPS.find((g) => g.id === enr.groupId);
    const course = group ? MOCK_COURSES.find((c) => c.id === group.course.id) : null;
    if (!group || !course) continue;

    const payments = MOCK_PAYMENTS.filter(
      (p) => p.student.id === enr.student.id && p.group.id === group.id,
    ).sort((a, b) => b.paidAt.localeCompare(a.paidAt));
    const paid = payments.reduce((s, p) => s + p.amount, 0);
    const debt = course.price - paid;
    if (debt > 0) {
      debtors.push({
        student: enr.student,
        groupId: group.id,
        groupName: group.name,
        expected: course.price,
        paid,
        debt,
        lastPaymentAt: payments[0]?.paidAt ?? null,
      });
    }
  }
  return debtors;
}

// F5 bosqichi uchun rejalashtirilgan (⏳) endpointlarning MSW handler'larini yaratadi
export function createPlannedHandlers(resolveUser: (req: Request) => UserInfo | null) {
  return [
    // Parolni o'zgartirish
    http.put(`${API_BASE}/auth/password`, async ({ request }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/auth/password');
      const body = (await request.json()) as PasswordChange;
      const acc = MOCK_ACCOUNTS.find((a) => a.user.id === authUser.id);
      if (!acc || acc.password !== body.currentPassword) {
        return errorResponse(400, 'VALIDATION_ERROR', "Joriy parol noto'g'ri", '/api/v1/auth/password', [
          { field: 'currentPassword', message: "Joriy parol noto'g'ri" },
        ]);
      }
      acc.password = body.newPassword;
      return okResponse(null, 'Parol yangilandi');
    }),

    // Ota-onaga bog'langan farzandlar
    http.get(`${API_BASE}/parents/me/children`, ({ request }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/parents/me/children');
      const childIds = Object.entries(MOCK_PARENT_LINKS)
        .filter(([, parentIds]) => parentIds.includes(authUser.id))
        .map(([studentId]) => Number(studentId));
      const children = MOCK_USERS.filter((u) => childIds.includes(u.id));
      return okResponse(children);
    }),

    // O'quvchining vazifalari ro'yxati
    http.get(`${API_BASE}/students/:studentId/assignments`, ({ request, params }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/students');
      const studentId = Number(params.studentId);
      const url = new URL(request.url);
      const groupIdFilter = url.searchParams.get('groupId') ? Number(url.searchParams.get('groupId')) : null;
      const statusFilter = url.searchParams.get('status') as StudentAssignmentStatus | null;
      const page = Number(url.searchParams.get('page') ?? 0);
      const size = Number(url.searchParams.get('size') ?? 20);

      const enrolledGroupIds = new Set(
        MOCK_ENROLLMENTS.filter((e) => e.student.id === studentId && e.status === 'ACTIVE').map(
          (e) => e.groupId,
        ),
      );

      const items: StudentAssignmentItem[] = MOCK_ASSIGNMENTS.filter(
        (a) => enrolledGroupIds.has(a.groupId) && (!groupIdFilter || a.groupId === groupIdFilter),
      )
        .map((a) => {
          const group = MOCK_GROUPS.find((g) => g.id === a.groupId);
          const sub = MOCK_SUBMISSIONS.find(
            (s) => s.assignmentId === a.id && s.student.id === studentId,
          );
          const status: StudentAssignmentStatus = !sub
            ? 'PENDING'
            : sub.graded
              ? 'GRADED'
              : 'SUBMITTED';
          return {
            assignmentId: a.id,
            title: a.title,
            groupId: a.groupId,
            groupName: group?.name ?? `Guruh #${a.groupId}`,
            deadline: a.deadline,
            deadlinePassed: new Date(a.deadline).getTime() < Date.now(),
            maxScore: a.maxScore,
            weight: a.weight,
            status,
            submission: sub
              ? {
                  id: sub.id,
                  late: sub.late,
                  graded: sub.graded,
                  submittedAt: sub.submittedAt,
                  score: sub.score ?? null,
                }
              : null,
          } satisfies StudentAssignmentItem;
        })
        .filter((item) => !statusFilter || item.status === statusFilter)
        .sort((a, b) => a.deadline.localeCompare(b.deadline));

      return okResponse(paginate(items, page, size));
    }),

    // ---- MATERIALS ----
    http.get(`${API_BASE}/groups/:groupId/materials`, ({ request, params }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
      const groupId = Number(params.groupId);
      const url = new URL(request.url);
      const page = Number(url.searchParams.get('page') ?? 0);
      const size = Number(url.searchParams.get('size') ?? 20);
      const items = MOCK_MATERIALS.filter((m) => m.groupId === groupId).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      );
      return okResponse(paginate(items, page, size));
    }),

    http.post(`${API_BASE}/groups/:groupId/materials`, async ({ request, params }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/groups');
      if (authUser.role !== 'TEACHER') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/groups');
      const groupId = Number(params.groupId);
      const formData = await request.formData();
      const title = String(formData.get('title') ?? '').trim();
      const description = String(formData.get('description') ?? '').trim() || null;
      const file = formData.get('file');
      if (!title || !(file instanceof File)) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Sarlavha va fayl majburiy', `/api/v1/groups/${groupId}/materials`);
      }
      if (file.size > 20 * 1024 * 1024) {
        return errorResponse(413, 'FILE_TOO_LARGE', 'Fayl hajmi 20 MB dan oshmasligi kerak', `/api/v1/groups/${groupId}/materials`);
      }

      const nextId = Math.max(0, ...MOCK_MATERIALS.map((m) => m.id)) + 1;
      const created: Material = {
        id: nextId,
        groupId,
        title,
        description,
        fileName: file.name,
        fileSize: file.size,
        uploadedBy: { id: authUser.id, fullName: `${authUser.firstName} ${authUser.lastName}` },
        createdAt: new Date().toISOString(),
      };
      MOCK_MATERIALS.unshift(created);
      return okResponse(created, 'Material yuklandi', 201);
    }),

    http.get(`${API_BASE}/materials/:id/download`, ({ request, params }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/materials');
      const mat = MOCK_MATERIALS.find((m) => m.id === Number(params.id));
      if (!mat) return errorResponse(404, 'NOT_FOUND', 'Material topilmadi', `/api/v1/materials/${params.id}/download`);
      return new HttpResponse(`EduTrack material: ${mat.title}\nFayl: ${mat.fileName}`, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': `attachment; filename="${mat.fileName}"`,
        },
      });
    }),

    http.delete(`${API_BASE}/materials/:id`, ({ request, params }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/materials');
      const idx = MOCK_MATERIALS.findIndex((m) => m.id === Number(params.id));
      if (idx === -1) return errorResponse(404, 'NOT_FOUND', 'Material topilmadi', `/api/v1/materials/${params.id}`);
      MOCK_MATERIALS.splice(idx, 1);
      return new HttpResponse(null, { status: 204 });
    }),

    // ---- PAYMENTS & DEBTORS ----
    http.post(`${API_BASE}/payments`, async ({ request }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/payments');
      if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/payments');
      const body = (await request.json()) as CreatePaymentRequest;
      const student = MOCK_USERS.find((u) => u.id === body.studentId);
      const group = MOCK_GROUPS.find((g) => g.id === body.groupId);
      const enrolled = MOCK_ENROLLMENTS.some(
        (e) => e.student.id === body.studentId && e.groupId === body.groupId && e.status === 'ACTIVE',
      );
      if (!student || !group || !enrolled) {
        return errorResponse(409, 'CONFLICT', "O'quvchi ushbu guruhga yozilmagan", '/api/v1/payments');
      }

      const nextId = Math.max(0, ...MOCK_PAYMENTS.map((p) => p.id)) + 1;
      const created: Payment = {
        id: nextId,
        student: { id: student.id, fullName: `${student.firstName} ${student.lastName}` },
        group: { id: group.id, name: group.name },
        amount: body.amount,
        method: body.method,
        paidAt: body.paidAt ?? new Date().toISOString(),
        note: body.note?.trim() || null,
        createdAt: new Date().toISOString(),
      };
      MOCK_PAYMENTS.unshift(created);
      return okResponse(created, "To'lov qabul qilindi", 201);
    }),

    http.get(`${API_BASE}/payments`, ({ request }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/payments');
      if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/payments');

      const url = new URL(request.url);
      const studentId = url.searchParams.get('studentId') ? Number(url.searchParams.get('studentId')) : null;
      const groupId = url.searchParams.get('groupId') ? Number(url.searchParams.get('groupId')) : null;
      const method = url.searchParams.get('method') as PaymentMethod | null;
      const from = url.searchParams.get('from');
      const to = url.searchParams.get('to');
      const page = Number(url.searchParams.get('page') ?? 0);
      const size = Number(url.searchParams.get('size') ?? 20);
      const [sortField, sortDir] = (url.searchParams.get('sort') ?? 'paidAt,desc').split(',');

      const filtered = MOCK_PAYMENTS.filter((p) => {
        if (studentId && p.student.id !== studentId) return false;
        if (groupId && p.group.id !== groupId) return false;
        if (method && p.method !== method) return false;
        const pDate = p.paidAt.slice(0, 10);
        if (from && pDate < from) return false;
        if (to && pDate > to) return false;
        return true;
      }).sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortField === 'amount') return (a.amount - b.amount) * dir;
        if (sortField === 'id') return (a.id - b.id) * dir;
        return a.paidAt.localeCompare(b.paidAt) * dir;
      });

      return okResponse(paginate(filtered, page, size));
    }),

    http.delete(`${API_BASE}/payments/:id`, ({ request, params }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/payments');
      if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/payments');
      const idx = MOCK_PAYMENTS.findIndex((p) => p.id === Number(params.id));
      if (idx === -1) return errorResponse(404, 'NOT_FOUND', "To'lov topilmadi", `/api/v1/payments/${params.id}`);
      MOCK_PAYMENTS.splice(idx, 1);
      return new HttpResponse(null, { status: 204 });
    }),

    http.get(`${API_BASE}/payments/debtors`, ({ request }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/payments/debtors');
      if (authUser.role !== 'ADMIN') return errorResponse(403, 'ACCESS_DENIED', "Bu amal uchun ruxsat yo'q", '/api/v1/payments/debtors');

      const url = new URL(request.url);
      const groupId = url.searchParams.get('groupId') ? Number(url.searchParams.get('groupId')) : null;
      const page = Number(url.searchParams.get('page') ?? 0);
      const size = Number(url.searchParams.get('size') ?? 20);
      const [sortField, sortDir] = (url.searchParams.get('sort') ?? 'debt,desc').split(',');

      const items = computeAllDebtors(groupId).sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortField === 'lastPaymentAt') {
          return (a.lastPaymentAt ?? '').localeCompare(b.lastPaymentAt ?? '') * dir;
        }
        return (a.debt - b.debt) * dir;
      });
      return okResponse(paginate(items, page, size));
    }),

    http.get(`${API_BASE}/students/:id/payments`, ({ request, params }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/students');
      const studentId = Number(params.id);
      const student = MOCK_USERS.find((u) => u.id === studentId);
      const items = MOCK_PAYMENTS.filter((p) => p.student.id === studentId).sort((a, b) =>
        b.paidAt.localeCompare(a.paidAt),
      );
      return okResponse({
        student: {
          id: studentId,
          fullName: student ? `${student.firstName} ${student.lastName}` : `O'quvchi #${studentId}`,
        },
        totalPaid: items.reduce((s, p) => s + p.amount, 0),
        items,
      });
    }),

    http.get(`${API_BASE}/students/:id/debt`, ({ request, params }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/students');
      const studentId = Number(params.id);
      const url = new URL(request.url);
      const groupId = url.searchParams.get('groupId') ? Number(url.searchParams.get('groupId')) : null;
      return okResponse(computeStudentDebt(studentId, groupId));
    }),

    // ---- DASHBOARD ----
    http.get(`${API_BASE}/dashboard`, ({ request }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/dashboard');

      if (authUser.role === 'SUPER_ADMIN') {
        const payload: SuperAdminDashboard = {
          role: 'SUPER_ADMIN',
          centersCount: MOCK_CENTERS.length,
          activeCentersCount: MOCK_CENTERS.filter((c) => c.status === 'ACTIVE').length,
          suspendedCentersCount: MOCK_CENTERS.filter((c) => c.status === 'SUSPENDED').length,
          usersCount: MOCK_USERS.length,
          groupsCount: MOCK_GROUPS.length,
        };
        return okResponse(payload);
      }

      if (authUser.role === 'ADMIN') {
        const debtors = computeAllDebtors();
        const totalRevenueThisMonth = MOCK_PAYMENTS.reduce((s, p) => s + p.amount, 0);
        const payload: AdminDashboard = {
          role: 'ADMIN',
          studentsCount: MOCK_USERS.filter((u) => u.role === 'STUDENT').length,
          teachersCount: MOCK_USERS.filter((u) => u.role === 'TEACHER').length,
          activeGroupsCount: MOCK_GROUPS.filter((g) => g.status === 'ACTIVE').length,
          monthRevenue: totalRevenueThisMonth,
          currency: MOCK_CENTER_SETTINGS_BY_ID[1].currency,
          debtorsCount: debtors.length,
          totalDebt: debtors.reduce((s, d) => s + d.debt, 0),
          averageAttendancePercent: 86.5,
          revenueByMonth: [
            { month: '2026-07', amount: 12_400_000 },
            { month: '2026-08', amount: 15_800_000 },
            { month: '2026-09', amount: 19_200_000 },
            { month: '2026-10', amount: 22_500_000 },
            { month: '2026-11', amount: 24_100_000 },
            { month: '2026-12', amount: totalRevenueThisMonth + 25_000_000 },
          ],
          groupFill: MOCK_GROUPS.map((g) => ({
            groupId: g.id,
            groupName: g.name,
            enrolled: g.enrolledCount,
            max: g.maxStudents,
          })),
          recentPayments: MOCK_PAYMENTS.slice(0, 5),
        };
        return okResponse(payload);
      }

      if (authUser.role === 'TEACHER') {
        const myGroups = MOCK_GROUPS.filter((g) => g.teacher.id === authUser.id);
        const studentSet = new Set(
          MOCK_ENROLLMENTS.filter(
            (e) => e.status === 'ACTIVE' && myGroups.some((g) => g.id === e.groupId),
          ).map((e) => e.student.id),
        );
        const pendingSubs = MOCK_SUBMISSIONS.filter(
          (s) =>
            !s.graded &&
            MOCK_ASSIGNMENTS.some(
              (a) => a.id === s.assignmentId && myGroups.some((g) => g.id === a.groupId),
            ),
        ).length;

        const payload: TeacherDashboard = {
          role: 'TEACHER',
          groupsCount: myGroups.length,
          studentsCount: studentSet.size,
          pendingSubmissionsCount: pendingSubs,
          todayLessons: myGroups.map((g, idx) => ({
            groupId: g.id,
            groupName: g.name,
            startTime: g.schedule[0]?.startTime ?? '09:00',
            endTime: g.schedule[0]?.endTime ?? '10:30',
            lessonId: idx === 0 ? 2 : null,
          })),
          groups: myGroups.map((g) => ({
            groupId: g.id,
            groupName: g.name,
            enrolledCount: g.enrolledCount,
            averageAttendancePercent: 88,
            averageGradePercent: 89,
          })),
        };
        return okResponse(payload);
      }

      if (authUser.role === 'STUDENT') {
        const myEnrollments = MOCK_ENROLLMENTS.filter(
          (e) => e.student.id === authUser.id && e.status === 'ACTIVE',
        );
        const myGroups = myEnrollments
          .map((e) => MOCK_GROUPS.find((g) => g.id === e.groupId))
          .filter((g): g is NonNullable<typeof g> => Boolean(g));
        const debt = computeStudentDebt(authUser.id);
        const myGrades = MOCK_GRADES.filter((g) => g.studentId === authUser.id);
        const avgGrade =
          myGrades.length === 0
            ? 0
            : Math.round(
                (myGrades.reduce((s, g) => s + g.percent, 0) / myGrades.length) * 10,
              ) / 10;

        const payload: StudentDashboard = {
          role: 'STUDENT',
          attendancePercent: 83.3,
          averageGradePercent: avgGrade,
          totalDebt: debt.totalDebt,
          currency: debt.currency,
          groups: myGroups.map((g) => ({ groupId: g.id, groupName: g.name })),
          upcomingAssignments: MOCK_ASSIGNMENTS.filter((a) =>
            myGroups.some((g) => g.id === a.groupId),
          ).map((a) => ({
            assignmentId: a.id,
            title: a.title,
            groupName: myGroups.find((g) => g.id === a.groupId)?.name ?? '',
            deadline: a.deadline,
            submitted: MOCK_SUBMISSIONS.some(
              (s) => s.assignmentId === a.id && s.student.id === authUser.id,
            ),
          })),
        };
        return okResponse(payload);
      }

      // PARENT
      const childIds = Object.entries(MOCK_PARENT_LINKS)
        .filter(([, parentIds]) => parentIds.includes(authUser.id))
        .map(([studentId]) => Number(studentId));

      const payload: ParentDashboard = {
        role: 'PARENT',
        children: childIds.map((sid) => {
          const st = MOCK_USERS.find((u) => u.id === sid);
          const debt = computeStudentDebt(sid);
          return {
            studentId: sid,
            fullName: st ? `${st.firstName} ${st.lastName}` : `O'quvchi #${sid}`,
            attendancePercent: 83.3,
            averageGradePercent: 88.5,
            totalDebt: debt.totalDebt,
            currency: debt.currency,
          };
        }),
      };
      return okResponse(payload);
    }),

    // ---- REPORTS ----
    http.get(`${API_BASE}/reports/groups/:id/statistics`, ({ request, params }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/reports');
      const groupId = Number(params.id);
      const group = MOCK_GROUPS.find((g) => g.id === groupId);
      if (!group) return errorResponse(404, 'NOT_FOUND', 'Guruh topilmadi', `/api/v1/reports/groups/${groupId}/statistics`);

      const enrolled = MOCK_ENROLLMENTS.filter(
        (e) => e.groupId === groupId && e.status === 'ACTIVE',
      );
      const students = enrolled.map((e) => {
        const attCount = MOCK_ATTENDANCE.filter((a) => a.studentId === e.student.id).length;
        const grades = MOCK_GRADES.filter(
          (g) => g.studentId === e.student.id && g.groupId === groupId,
        );
        const avgGrade =
          grades.length === 0
            ? 0
            : Math.round((grades.reduce((s, g) => s + g.percent, 0) / grades.length) * 10) / 10;
        return {
          studentId: e.student.id,
          fullName: e.student.fullName,
          attendancePercent: attCount > 0 ? 85 : 0,
          averageGradePercent: avgGrade,
          markedLessons: attCount,
        };
      });

      const payload: GroupStatistics = {
        group: { id: group.id, name: group.name },
        enrolledCount: group.enrolledCount,
        maxStudents: group.maxStudents,
        averageAttendancePercent: 85,
        averageGradePercent: 88.5,
        students,
      };
      return okResponse(payload);
    }),

    http.get(`${API_BASE}/reports/attendance`, ({ request }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/reports/attendance');
      const url = new URL(request.url);
      const from = url.searchParams.get('from') ?? '2026-12-01';
      const to = url.searchParams.get('to') ?? '2026-12-31';
      const groupId = url.searchParams.get('groupId') ? Number(url.searchParams.get('groupId')) : null;

      const groups = MOCK_GROUPS.filter((g) => !groupId || g.id === groupId).map((g, idx) => ({
        groupId: g.id,
        groupName: g.name,
        presentCount: 18 - idx * 3,
        lateCount: 3 + idx,
        absentCount: 2 + idx,
        percent: Math.max(65, 91 - idx * 7),
      }));

      const averagePercent =
        groups.length === 0
          ? 0
          : Math.round((groups.reduce((s, g) => s + g.percent, 0) / groups.length) * 10) / 10;

      const payload: AttendanceReport = {
        from,
        to,
        averagePercent,
        groups,
      };
      return okResponse(payload);
    }),

    http.get(`${API_BASE}/reports/revenue`, ({ request }) => {
      const authUser = resolveUser(request);
      if (!authUser) return errorResponse(401, 'TOKEN_EXPIRED', 'Token muddati tugagan', '/api/v1/reports/revenue');
      const url = new URL(request.url);
      const from = url.searchParams.get('from') ?? '2026-07-01';
      const to = url.searchParams.get('to') ?? '2026-12-31';
      const groupBy = url.searchParams.get('groupBy') === 'day' ? 'day' : 'month';

      const items =
        groupBy === 'day'
          ? [
              { period: '2026-12-01', amount: 850_000 },
              { period: '2026-12-02', amount: 500_000 },
              { period: '2026-12-05', amount: 1_250_000 },
              { period: '2026-12-08', amount: 1_600_000 },
            ]
          : [
              { period: '2026-07', amount: 12_400_000 },
              { period: '2026-08', amount: 15_800_000 },
              { period: '2026-09', amount: 19_200_000 },
              { period: '2026-10', amount: 22_500_000 },
              { period: '2026-11', amount: 24_100_000 },
              { period: '2026-12', amount: 26_350_000 },
            ];

      const payload: RevenueReport = {
        from,
        to,
        groupBy,
        total: items.reduce((s, i) => s + i.amount, 0),
        items,
      };
      return okResponse(payload);
    }),
  ];
}
