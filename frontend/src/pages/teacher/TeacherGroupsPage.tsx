import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Layers, Users } from 'lucide-react';
import { parseApiError } from '@/api/errors';
import { listGroupsApi } from '@/api/groups.api';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { GroupStatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { DAY_OF_WEEK_LABELS } from '@/lib/enums';
import { formatTime } from '@/lib/format';

// T-02: O'qituvchining o'z guruhlari kartalar ko'rinishida
export function TeacherGroupsPage() {
  const navigate = useNavigate();

  const groupsQuery = useQuery({
    queryKey: ['teacher-groups'],
    queryFn: () => listGroupsApi({ size: 100 }),
  });

  const groups = groupsQuery.data?.content ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Guruhlarim"
        description="Siz dars berayotgan guruhlar, jadval va o'quvchilar soni"
      />

      {groupsQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-44 w-full" />
          ))}
        </div>
      ) : groupsQuery.isError ? (
        <ErrorState
          message={parseApiError(groupsQuery.error).message}
          onRetry={() => void groupsQuery.refetch()}
        />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title="Hali sizga guruh biriktirilmagan"
          description="Markaz administratori sizni guruhga biriktirgach, u shu yerda ko'rinadi."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => {
            const fillPercent =
              group.maxStudents > 0 ? (group.enrolledCount / group.maxStudents) * 100 : 0;
            return (
              <Card
                key={group.id}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/teacher/groups/${group.id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/teacher/groups/${group.id}`);
                  }
                }}
                className="cursor-pointer space-y-3 hover:border-primary-600 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold text-text">{group.name}</h2>
                    <p className="truncate text-sm text-muted">{group.course.name}</p>
                  </div>
                  <GroupStatusBadge status={group.status} />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {group.schedule.map((slot) => (
                    <Badge key={slot.dayOfWeek} variant="primary">
                      {DAY_OF_WEEK_LABELS[slot.dayOfWeek].short} {formatTime(slot.startTime)}-
                      {formatTime(slot.endTime)}
                    </Badge>
                  ))}
                </div>

                <div className="space-y-1.5 border-t border-border pt-3">
                  <div className="flex items-center justify-between text-xs text-muted tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      O'quvchilar
                    </span>
                    <span className="font-medium text-text">
                      {group.enrolledCount} / {group.maxStudents}
                    </span>
                  </div>
                  <ProgressBar value={fillPercent} tone="primary" />
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
