import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, CalendarCheck, ClipboardList, Layers, WalletCards } from 'lucide-react';
import { parseApiError } from '@/api/errors';
import { getDashboardApi } from '@/api/reports.api';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { formatDateTime, formatMoney, formatPercent } from '@/lib/format';

// St-01: O'quvchi bosh sahifasi (davomat, o'rtacha baho, qarz, yaqin muddatli vazifalar, guruhlar)
export function StudentDashboardPage() {
  const { hasFeature } = useAuth();

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', 'STUDENT'],
    queryFn: getDashboardApi,
  });

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (dashboardQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(dashboardQuery.error).message}
        onRetry={() => void dashboardQuery.refetch()}
      />
    );
  }

  const data = dashboardQuery.data;
  if (!data || data.role !== 'STUDENT') return null;

  return (
    <div className="space-y-5">
      <PageHeader title="Bosh sahifa" description="O'quv natijalaringiz va yaqin vazifalar" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>Davomat foizi</span>
            <CalendarCheck className="h-4 w-4 text-primary-600" />
          </div>
          <div className="text-2xl font-semibold text-text tabular-nums">
            {formatPercent(data.attendancePercent)}
          </div>
          <ProgressBar value={data.attendancePercent} />
        </Card>

        {hasFeature('GRADES') && (
          <Card className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-muted">
              <span>O'rtacha baho</span>
              <Award className="h-4 w-4 text-primary-600" />
            </div>
            <div className="text-2xl font-semibold text-text tabular-nums">
              {formatPercent(data.averageGradePercent)}
            </div>
            <ProgressBar value={data.averageGradePercent} />
          </Card>
        )}

        <StatCard
          title="To'lov holati"
          value={
            data.totalDebt > 0
              ? formatMoney(data.totalDebt, data.currency)
              : "To'langan"
          }
          subtitle={data.totalDebt > 0 ? 'Joriy qarz' : "Qarzdorlik yo'q"}
          icon={<WalletCards className="h-5 w-5" />}
          tone={data.totalDebt > 0 ? 'danger' : 'success'}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {hasFeature('ASSIGNMENTS') && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-text">
                <ClipboardList className="h-4 w-4 text-primary-600" />
                Yaqin muddatli vazifalar
              </h2>
              <Link
                to="/student/assignments"
                className="text-xs font-medium text-primary-600 hover:underline"
              >
                Barchasi
              </Link>
            </div>
            {data.upcomingAssignments.length === 0 ? (
              <EmptyState title="Yaqin vazifalar yo'q" />
            ) : (
              <div className="divide-y divide-border">
                {data.upcomingAssignments.map((a) => (
                  <Link
                    key={a.assignmentId}
                    to={`/student/assignments/${a.assignmentId}`}
                    className="flex items-center justify-between gap-3 py-3 hover:bg-white/[0.03] rounded-control px-2 -mx-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-text">{a.title}</div>
                      <div className="text-xs text-muted tabular-nums">
                        {a.groupName} · {formatDateTime(a.deadline)}
                      </div>
                    </div>
                    <Badge variant={a.submitted ? 'success' : 'warning'}>
                      {a.submitted ? 'Topshirilgan' : 'Topshirilmagan'}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        )}

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-text">
              <Layers className="h-4 w-4 text-primary-600" />
              Guruhlarim
            </h2>
            <Link
              to="/student/groups"
              className="text-xs font-medium text-primary-600 hover:underline"
            >
              Barchasi
            </Link>
          </div>
          {data.groups.length === 0 ? (
            <EmptyState title="Hali guruhlarga yozilmagansiz" />
          ) : (
            <div className="space-y-2">
              {data.groups.map((g) => (
                <Link
                  key={g.groupId}
                  to={`/student/groups/${g.groupId}`}
                  className="flex items-center justify-between rounded-control border border-border p-3 hover:border-primary-600 transition-colors"
                >
                  <span className="font-medium text-text">{g.groupName}</span>
                  <span className="text-xs font-medium text-primary-600">Ochish →</span>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
