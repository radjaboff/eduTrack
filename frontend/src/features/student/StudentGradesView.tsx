import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listStudentGroupsApi } from '@/api/enrollments.api';
import { parseApiError } from '@/api/errors';
import { getStudentGradesApi } from '@/api/grades.api';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { GRADE_KIND_LABELS } from '@/lib/enums';
import { formatDateTime, formatPercent, formatScore } from '@/lib/format';

interface StudentGradesViewProps {
  studentId: number;
  fixedGroupId?: number;
  onLoadedStudentName?: (fullName: string) => void;
}

// St-07 va P-02 uchun umumiy baholar va o'rtacha baho ko'rinishi
export function StudentGradesView({
  studentId,
  fixedGroupId,
  onLoadedStudentName,
}: StudentGradesViewProps) {
  const [groupId, setGroupId] = useState(fixedGroupId ? String(fixedGroupId) : '');

  const groupsQuery = useQuery({
    queryKey: ['student-groups', studentId],
    queryFn: () => listStudentGroupsApi(studentId),
    enabled: !fixedGroupId && Number.isFinite(studentId) && studentId > 0,
  });

  const gradesQuery = useQuery({
    queryKey: ['student-grades', studentId, { groupId }],
    queryFn: async () => {
      const data = await getStudentGradesApi(studentId, groupId ? Number(groupId) : undefined);
      onLoadedStudentName?.(data.student.fullName);
      return data;
    },
    enabled: Number.isFinite(studentId) && studentId > 0,
  });

  const data = gradesQuery.data;

  return (
    <div className="space-y-4">
      {!fixedGroupId && (
        <Card className="p-4">
          <div className="max-w-xs">
            <Select
              label="Guruh bo'yicha filtr"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="Barcha guruhlar"
              options={(groupsQuery.data ?? []).map((item) => ({
                value: String(item.group.id),
                label: item.group.name,
              }))}
            />
          </div>
        </Card>
      )}

      {gradesQuery.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : gradesQuery.isError ? (
        <ErrorState
          message={parseApiError(gradesQuery.error).message}
          onRetry={() => void gradesQuery.refetch()}
        />
      ) : data ? (
        <>
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-medium text-muted">Vaznli o'rtacha baho</div>
                <div className="text-xs text-muted tabular-nums">
                  Jami baholar soni: {data.gradesCount}
                </div>
              </div>
              <span className="text-2xl font-semibold text-text tabular-nums">
                {formatPercent(data.averagePercent)}
              </span>
            </div>
            <ProgressBar value={data.averagePercent} />
          </Card>

          {data.grades.length === 0 ? (
            <EmptyState title="Hali baholar yo'q" />
          ) : (
            <div className="space-y-3">
              {data.grades.map((g) => (
                <Card key={g.id} className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-text">{g.title}</h3>
                        <Badge variant="info">{GRADE_KIND_LABELS[g.kind]}</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {g.groupName} · Vazn: {formatScore(g.weight)} ·{' '}
                        <span className="tabular-nums">{formatDateTime(g.gradedAt)}</span>
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-base font-semibold text-text">
                        {formatScore(g.score)} / {formatScore(g.maxScore)}
                      </div>
                      <div className="text-xs text-muted">{formatPercent(g.percent)}</div>
                    </div>
                  </div>
                  <ProgressBar value={g.percent} />
                  {g.comment && (
                    <p className="rounded-control bg-bg px-3 py-2 text-xs text-text">
                      {g.comment}
                    </p>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
