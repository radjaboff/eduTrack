import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react';
import { listStudentAssignmentsApi } from '@/api/assignments.api';
import { listStudentGroupsApi } from '@/api/enrollments.api';
import { parseApiError } from '@/api/errors';
import type { StudentAssignmentStatus } from '@/api/types.planned';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { formatDateTime, formatScore } from '@/lib/format';
import { cn } from '@/lib/utils';

type StatusFilter = '' | StudentAssignmentStatus;

const STATUS_SEGMENTS: { value: StatusFilter; label: string }[] = [
  { value: '', label: 'Barchasi' },
  { value: 'PENDING', label: 'Topshirilmagan' },
  { value: 'SUBMITTED', label: 'Topshirilgan' },
  { value: 'GRADED', label: 'Baholangan' },
];

// St-04: O'quvchining barcha vazifalari ro'yxati (segment va guruh filtri bilan)
export function StudentAssignmentsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlStatus = (searchParams.get('status') as StatusFilter | null) ?? '';
  const urlGroupId = searchParams.get('groupId') ?? '';
  const urlPage = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);

  const groupsQuery = useQuery({
    queryKey: ['student-groups', user?.id],
    queryFn: () => listStudentGroupsApi(user!.id),
    enabled: Boolean(user),
  });

  const assignmentsQuery = useQuery({
    queryKey: [
      'student-assignments',
      user?.id,
      { status: urlStatus, groupId: urlGroupId, page: urlPage },
    ],
    queryFn: () =>
      listStudentAssignmentsApi(user!.id, {
        status: urlStatus || undefined,
        groupId: urlGroupId ? Number(urlGroupId) : undefined,
        page: urlPage,
        size: 20,
      }),
    placeholderData: keepPreviousData,
    enabled: Boolean(user),
  });

  if (!user) return null;

  const updateParam = (key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      next.set('page', '0');
      return next;
    });
  };

  const pageData = assignmentsQuery.data;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vazifalar"
        description="Barcha guruhlaringiz bo'yicha uy vazifalari va muddatlar"
      />

      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-1 rounded-control border border-border bg-bg p-1">
            {STATUS_SEGMENTS.map((seg) => (
              <button
                key={seg.label}
                type="button"
                onClick={() => updateParam('status', seg.value)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors',
                  urlStatus === seg.value
                    ? 'bg-surface text-text shadow-sm'
                    : 'text-muted hover:text-text',
                )}
              >
                {seg.label}
              </button>
            ))}
          </div>

          <div className="w-full md:w-64">
            <Select
              aria-label="Guruh bo'yicha filtr"
              value={urlGroupId}
              onChange={(e) => updateParam('groupId', e.target.value)}
              placeholder="Barcha guruhlar"
              options={(groupsQuery.data ?? []).map((sg) => ({
                value: String(sg.group.id),
                label: sg.group.name,
              }))}
            />
          </div>
        </div>
      </Card>

      {assignmentsQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : assignmentsQuery.isError ? (
        <ErrorState
          message={parseApiError(assignmentsQuery.error).message}
          onRetry={() => void assignmentsQuery.refetch()}
        />
      ) : (pageData?.content.length ?? 0) === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="Vazifalar topilmadi"
          description="Tanlangan filtr bo'yicha vazifa mavjud emas."
        />
      ) : (
        <div className="space-y-3">
          {pageData!.content.map((item) => {
            const statusBadge =
              item.status === 'GRADED' ? (
                <Badge variant="info">
                  Baholangan
                  {item.submission?.score !== null && item.submission?.score !== undefined
                    ? ` (${formatScore(item.submission.score)} / ${formatScore(item.maxScore)})`
                    : ''}
                </Badge>
              ) : item.status === 'SUBMITTED' ? (
                <Badge variant="success">Topshirilgan</Badge>
              ) : (
                <Badge variant={item.deadlinePassed ? 'danger' : 'warning'}>
                  {item.deadlinePassed ? "Muddat o'tgan" : 'Topshirilmagan'}
                </Badge>
              );

            return (
              <Link key={item.assignmentId} to={`/student/assignments/${item.assignmentId}`}>
                <Card className="flex flex-col gap-2 hover:border-primary-600 transition-colors sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-text">{item.title}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted tabular-nums">
                      <span>{item.groupName}</span>
                      <span>·</span>
                      <span className={item.deadlinePassed ? 'font-medium text-danger' : ''}>
                        Muddat: {formatDateTime(item.deadline)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">{statusBadge}</div>
                </Card>
              </Link>
            );
          })}

          {pageData && pageData.totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={urlPage <= 0}
                onClick={() => updateParam('page', String(urlPage - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Oldingi
              </Button>
              <span className="text-xs font-medium tabular-nums">
                {urlPage + 1} / {pageData.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={urlPage + 1 >= pageData.totalPages}
                onClick={() => updateParam('page', String(urlPage + 1))}
              >
                Keyingi
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
