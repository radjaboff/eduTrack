import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import {
  RedirectIfAuthenticated,
  RequireAuth,
  RequireFeature,
  RequireRole,
} from './RouteGuards';
import { getHomeRouteForRole, useAuth } from '@/features/auth/useAuth';
import { ForbiddenPage } from '@/pages/ForbiddenPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { CenterSettingsPage } from '@/pages/admin/CenterSettingsPage';
import { CoursesPage } from '@/pages/admin/CoursesPage';
import { DebtorsPage } from '@/pages/admin/DebtorsPage';
import { GroupDetailPage } from '@/pages/admin/GroupDetailPage';
import { GroupsPage } from '@/pages/admin/GroupsPage';
import { ParentsPage } from '@/pages/admin/ParentsPage';
import { PaymentsPage } from '@/pages/admin/PaymentsPage';
import { ReportsPage } from '@/pages/admin/ReportsPage';
import { StudentDetailPage } from '@/pages/admin/StudentDetailPage';
import { StudentsPage } from '@/pages/admin/StudentsPage';
import { TeachersPage } from '@/pages/admin/TeachersPage';
import { ParentChildPage } from '@/pages/parent/ParentChildPage';
import { ParentChildrenPage } from '@/pages/parent/ParentChildrenPage';
import { ParentDashboardPage } from '@/pages/parent/ParentDashboardPage';
import { StudentAssignmentPage } from '@/pages/student/StudentAssignmentPage';
import { StudentAssignmentsPage } from '@/pages/student/StudentAssignmentsPage';
import { StudentAttendancePage } from '@/pages/student/StudentAttendancePage';
import { StudentDashboardPage } from '@/pages/student/StudentDashboardPage';
import { StudentGradesPage } from '@/pages/student/StudentGradesPage';
import { StudentGroupDetailPage } from '@/pages/student/StudentGroupDetailPage';
import { StudentGroupsPage } from '@/pages/student/StudentGroupsPage';
import { StudentPaymentsPage } from '@/pages/student/StudentPaymentsPage';
import { CenterDetailPage } from '@/pages/super/CenterDetailPage';
import { CentersPage } from '@/pages/super/CentersPage';
import { LessonAttendancePage } from '@/pages/teacher/LessonAttendancePage';
import { TeacherAssignmentPage } from '@/pages/teacher/TeacherAssignmentPage';
import { TeacherDashboardPage } from '@/pages/teacher/TeacherDashboardPage';
import { TeacherGroupDetailPage } from '@/pages/teacher/TeacherGroupDetailPage';
import { TeacherGroupsPage } from '@/pages/teacher/TeacherGroupsPage';

// Ildiz (/) manzilini foydalanuvchi holati va roliga qarab yo'naltiradi
function RootRedirect() {
  const { user, isBootstrapping } = useAuth();
  if (isBootstrapping) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getHomeRouteForRole(user.role)} replace />;
}

// Ilovaning barcha route'lari va rol/modul guard'lari (TZ 5-bo'lim)
export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Ochiq sahifa */}
      <Route
        path="/login"
        element={
          <RedirectIfAuthenticated>
            <LoginPage />
          </RedirectIfAuthenticated>
        }
      />

      {/* Xato sahifalari */}
      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/404" element={<NotFoundPage />} />

      {/* Himoyalangan sahifalar */}
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/profile" element={<ProfilePage />} />

          {/* SUPER_ADMIN yo'llari */}
          <Route element={<RequireRole allowedRoles={['SUPER_ADMIN']} />}>
            <Route path="/super/centers" element={<CentersPage />} />
            <Route path="/super/centers/:id" element={<CenterDetailPage />} />
          </Route>

          {/* ADMIN yo'llari */}
          <Route element={<RequireRole allowedRoles={['ADMIN']} />}>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/students" element={<StudentsPage />} />
            <Route path="/admin/students/:id" element={<StudentDetailPage />} />
            <Route path="/admin/teachers" element={<TeachersPage />} />
            <Route path="/admin/parents" element={<ParentsPage />} />
            <Route path="/admin/courses" element={<CoursesPage />} />
            <Route path="/admin/groups" element={<GroupsPage />} />
            <Route path="/admin/groups/:id" element={<GroupDetailPage />} />
            <Route path="/admin/payments" element={<PaymentsPage />} />
            <Route path="/admin/debtors" element={<DebtorsPage />} />
            <Route
              path="/admin/reports"
              element={
                <RequireFeature feature="REPORTS_ADVANCED">
                  <ReportsPage />
                </RequireFeature>
              }
            />
            <Route path="/admin/settings" element={<CenterSettingsPage />} />
          </Route>

          {/* TEACHER yo'llari */}
          <Route element={<RequireRole allowedRoles={['TEACHER']} />}>
            <Route path="/teacher/dashboard" element={<TeacherDashboardPage />} />
            <Route path="/teacher/groups" element={<TeacherGroupsPage />} />
            <Route path="/teacher/groups/:id" element={<TeacherGroupDetailPage />} />
            <Route path="/teacher/lessons/:lessonId/attendance" element={<LessonAttendancePage />} />
            <Route path="/teacher/assignments/:id" element={<TeacherAssignmentPage />} />
          </Route>

          {/* STUDENT yo'llari */}
          <Route element={<RequireRole allowedRoles={['STUDENT']} />}>
            <Route path="/student/dashboard" element={<StudentDashboardPage />} />
            <Route path="/student/groups" element={<StudentGroupsPage />} />
            <Route path="/student/groups/:id" element={<StudentGroupDetailPage />} />
            <Route
              path="/student/assignments"
              element={
                <RequireFeature feature="ASSIGNMENTS">
                  <StudentAssignmentsPage />
                </RequireFeature>
              }
            />
            <Route
              path="/student/assignments/:id"
              element={
                <RequireFeature feature="ASSIGNMENTS">
                  <StudentAssignmentPage />
                </RequireFeature>
              }
            />
            <Route path="/student/attendance" element={<StudentAttendancePage />} />
            <Route
              path="/student/grades"
              element={
                <RequireFeature feature="GRADES">
                  <StudentGradesPage />
                </RequireFeature>
              }
            />
            <Route path="/student/payments" element={<StudentPaymentsPage />} />
          </Route>

          {/* PARENT yo'llari */}
          <Route element={<RequireRole allowedRoles={['PARENT']} />}>
            <Route
              path="/parent/dashboard"
              element={
                <RequireFeature
                  feature="PARENT_PORTAL"
                  message="Ota-ona kabineti markazingiz uchun yoqilmagan"
                >
                  <ParentDashboardPage />
                </RequireFeature>
              }
            />
            <Route
              path="/parent/children"
              element={
                <RequireFeature
                  feature="PARENT_PORTAL"
                  message="Ota-ona kabineti markazingiz uchun yoqilmagan"
                >
                  <ParentChildrenPage />
                </RequireFeature>
              }
            />
            <Route
              path="/parent/children/:studentId"
              element={
                <RequireFeature
                  feature="PARENT_PORTAL"
                  message="Ota-ona kabineti markazingiz uchun yoqilmagan"
                >
                  <ParentChildPage />
                </RequireFeature>
              }
            />
          </Route>
        </Route>
      </Route>

      {/* Noma'lum manzillar */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
