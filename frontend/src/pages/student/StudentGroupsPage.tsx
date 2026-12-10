import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Layers } from 'lucide-react';
import { listStudentGroupsApi } from '@/api/enrollments.api';
import { parseApiError } from '@/api/errors';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { GroupStatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { DAY_OF_WEEK_LABELS } from '@/lib/enums';
import { formatTime } from '@/lib/format';

interface StudentGroupsGridProps {
  studentId: number;
  linkBase?: string;
}

// St-02 va P-02 uchun o'quvchi guruhlari kartalar ro'yxati
export function StudentGroupsGrid({ studentId, linkBase }: StudentGroupsGridProps) {
  const groupsQuery = useQuery({
    queryKey: ['student-groups', studentId],
    queryFn: () => listStudentGroupsApi(studentId),
    enabled: Number.isFinite(studentId) && studentId > 0,
  });

  if (groupsQuery.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (groupsQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(groupsQuery.error).message}
        onRetry={() => void groupsQuery.refetch()}
      />
    );
  }

  const items = groupsQuery.data ?? [];
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Layers className="h-6 w-6" />}
        title="Hali guruhlar yo'q"
        description="Hozircha faol guruhlarga yozilish mavjud emas."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {items.map((item) => {
        const cardContent = (
          <Card className="space-y-3 hover:border-primary-600 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-text">{item.group.name}</h2>
                <p className="text-xs text-muted">
                  {item.group.courseName} · {item.group.teacher.fullName}
                </p>
              </div>
              <GroupStatusBadge status={item.group.status} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {item.group.schedule.map((slot) => (
                <Badge key={slot.dayOfWeek} variant="primary">
                  {DAY_OF_WEEK_LABELS[slot.dayOfWeek].short} {formatTime(slot.startTime)}-
                  {formatTime(slot.endTime)}
                </Badge>
              ))}
            </div>
          </Card>
        );

        return linkBase ? (
          <Link key={item.enrollmentId} to={`${linkBase}/${item.group.id}`}>
            {cardContent}
          </Link>
        ) : (
          <div key={item.enrollmentId}>{cardContent}</div>
        );
      })}
    </div>
  );
}

// St-02: O'quvchining guruhlari sahifasi
export function StudentGroupsPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Guruhlarim"
        description="Siz o'qiyotgan faol guruhlar va dars jadvali"
      />
      <StudentGroupsGrid studentId={user.id} linkBase="/student/groups" />
    </div>
  );
}
