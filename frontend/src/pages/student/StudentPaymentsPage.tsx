import { PageHeader } from '@/components/shared/PageHeader';
import { useAuth } from '@/features/auth/useAuth';
import { StudentPaymentsView } from '@/features/payments/StudentPaymentsView';

// St-08: O'quvchining qarzdorlik holati va to'lovlar tarixi sahifasi
export function StudentPaymentsPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="To'lovlarim"
        description="Guruhlar bo'yicha kutilayotgan, to'langan summalar va to'lovlar tarixi"
      />
      <StudentPaymentsView studentId={user.id} />
    </div>
  );
}
