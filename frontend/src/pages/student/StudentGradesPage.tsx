import { PageHeader } from '@/components/shared/PageHeader';
import { useAuth } from '@/features/auth/useAuth';
import { StudentGradesView } from '@/features/student/StudentGradesView';

// St-07: O'quvchining o'z baholari sahifasi
export function StudentGradesPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Baholarim"
        description="Vazifa va imtihonlardan olingan ballar hamda vaznli o'rtacha baho"
      />
      <StudentGradesView studentId={user.id} />
    </div>
  );
}
