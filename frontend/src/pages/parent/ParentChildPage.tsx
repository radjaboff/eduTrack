import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, FeatureDisabledState } from '@/components/shared/StateBlocks';
import { Tabs, type TabItem } from '@/components/shared/Tabs';
import { useAuth } from '@/features/auth/useAuth';
import { StudentPaymentsView } from '@/features/payments/StudentPaymentsView';
import { StudentAttendanceView } from '@/features/student/StudentAttendanceView';
import { StudentGradesView } from '@/features/student/StudentGradesView';
import { StudentGroupsGrid } from '@/pages/student/StudentGroupsPage';

// P-02: Ota-ona uchun bog'langan farzand sahifasi (faqat o'qish, PARENT_PORTAL moduliga bog'liq)
export function ParentChildPage() {
  const { studentId } = useParams();
  const numericStudentId = Number(studentId);
  const { hasFeature } = useAuth();
  const [childName, setChildName] = useState(`Farzand #${numericStudentId}`);

  if (!hasFeature('PARENT_PORTAL')) {
    return (
      <FeatureDisabledState message="Ota-ona kabineti markazingiz uchun yoqilmagan" />
    );
  }

  if (!Number.isFinite(numericStudentId) || numericStudentId <= 0) {
    return <EmptyState title="Farzand topilmadi" />;
  }

  const tabItems: TabItem[] = [
    {
      key: 'davomat',
      label: 'Davomat',
      content: (
        <StudentAttendanceView
          studentId={numericStudentId}
          onLoadedStudentName={setChildName}
        />
      ),
    },
    {
      key: 'baholar',
      label: 'Baholar',
      content: !hasFeature('GRADES') ? (
        <FeatureDisabledState />
      ) : (
        <StudentGradesView
          studentId={numericStudentId}
          onLoadedStudentName={setChildName}
        />
      ),
    },
    {
      key: 'tolovlar',
      label: "To'lovlar",
      content: <StudentPaymentsView studentId={numericStudentId} />,
    },
    {
      key: 'guruhlar',
      label: 'Guruhlar',
      content: <StudentGroupsGrid studentId={numericStudentId} />,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={childName}
        description="Farzandingiz natijalari (faqat o'qish)"
        backTo="/parent/dashboard"
        backLabel="Farzandlarim"
      />
      <Tabs items={tabItems} defaultTab="davomat" />
    </div>
  );
}
