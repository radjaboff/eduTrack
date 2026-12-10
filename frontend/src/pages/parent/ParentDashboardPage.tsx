import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { parseApiError } from '@/api/errors';
import { getDashboardApi } from '@/api/reports.api';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState, FeatureDisabledState } from '@/components/shared/StateBlocks';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { formatMoney, formatPercent } from '@/lib/format';

// P-01: Ota-ona bosh sahifasi (farzandlar kartalari: davomat, o'rtacha baho, qarz)
export function ParentDashboardPage() {
  const { hasFeature } = useAuth();

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', 'PARENT'],
    queryFn: getDashboardApi,
    enabled: hasFeature('PARENT_PORTAL'),
  });

  if (!hasFeature('PARENT_PORTAL')) {
    return <FeatureDisabledState message="Ota-ona kabineti markazingiz uchun yoqilmagan" />;
  }

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-44 w-full" />
        </div>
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
  if (!data || data.role !== 'PARENT') return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bosh sahifa"
        description="Bog'langan farzandlaringizning davomati, baholari va to'lov holati"
      />

      {data.children.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Farzandingiz hali bog'lanmagan"
          description="Farzandingiz hali bog'lanmagan, markaz administratoriga murojaat qiling."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.children.map((child) => (
            <Link key={child.studentId} to={`/parent/children/${child.studentId}`}>
              <Card className="space-y-4 hover:border-primary-600 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-text">{child.fullName}</h2>
                  {child.totalDebt > 0 ? (
                    <Badge variant="danger">
                      Qarz: {formatMoney(child.totalDebt, child.currency)}
                    </Badge>
                  ) : (
                    <Badge variant="success">✓ To'langan</Badge>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted">Davomat</span>
                      <span className="font-medium tabular-nums">
                        {formatPercent(child.attendancePercent)}
                      </span>
                    </div>
                    <ProgressBar value={child.attendancePercent} />
                  </div>

                  {hasFeature('GRADES') && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted">O'rtacha baho</span>
                        <span className="font-medium tabular-nums">
                          {formatPercent(child.averageGradePercent)}
                        </span>
                      </div>
                      <ProgressBar value={child.averageGradePercent} />
                    </div>
                  )}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
