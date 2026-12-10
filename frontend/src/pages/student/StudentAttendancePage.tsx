import { PageHeader } from '@/components/shared/PageHeader';
import { useAuth } from '@/features/auth/useAuth';
import { StudentAttendanceView } from '@/features/student/StudentAttendanceView';

// St-06: O'quvchining o'z davomati sahifasi
export function StudentAttendancePage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Davomatim"
        description="Barcha guruhlar bo'yicha davomat foizi va dars yozuvlari"
      />
      <StudentAttendanceView studentId={user.id} />
    </div>
  );
}
