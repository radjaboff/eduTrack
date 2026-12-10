import { useQuery } from '@tanstack/react-query';
import { Award, CalendarCheck, Users } from 'lucide-react';
import { parseApiError } from '@/api/errors';
import { getGroupStatisticsApi } from '@/api/reports.api';
import { StatCard } from '@/components/shared/StatCard';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatPercent } from '@/lib/format';

// A-08 va T-03 uchun umumiy Guruh statistikasi yorlig'i
export function GroupStatisticsTab({ groupId }: { groupId: number }) {
  const statsQuery = useQuery({
    queryKey: ['group-statistics', groupId],
    queryFn: () => getGroupStatisticsApi(groupId),
    enabled: Number.isFinite(groupId) && groupId > 0,
  });

  if (statsQuery.isLoading) {
    return <Skeleton className="h-56 w-full" />;
  }

  if (statsQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(statsQuery.error).message}
        onRetry={() => void statsQuery.refetch()}
      />
    );
  }

  const data = statsQuery.data;
  if (!data) return null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="O'quvchilar"
          value={`${data.enrolledCount} / ${data.maxStudents}`}
          icon={<Users className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          title="O'rtacha davomat"
          value={formatPercent(data.averageAttendancePercent)}
          icon={<CalendarCheck className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          title="O'rtacha baho"
          value={formatPercent(data.averageGradePercent)}
          icon={<Award className="h-5 w-5" />}
          tone="primary"
        />
      </div>

      {data.students.length === 0 ? (
        <EmptyState title="Guruhda hali o'quvchilar yo'q" />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-2/80 text-xs font-semibold uppercase text-muted">
                  <th className="px-4 py-3">O'quvchi</th>
                  <th className="px-4 py-3">Davomat</th>
                  <th className="px-4 py-3">O'rtacha baho</th>
                  <th className="px-4 py-3 text-right">Darslar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.students.map((st) => (
                  <tr key={st.studentId}>
                    <td className="px-4 py-3 font-medium text-text">{st.fullName}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-24">
                          <ProgressBar value={st.attendancePercent} />
                        </div>
                        <span className="text-xs font-medium tabular-nums">
                          {formatPercent(st.attendancePercent)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-24">
                          <ProgressBar value={st.averageGradePercent} />
                        </div>
                        <span className="text-xs font-medium tabular-nums">
                          {formatPercent(st.averageGradePercent)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-muted">
                      {st.markedLessons}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
