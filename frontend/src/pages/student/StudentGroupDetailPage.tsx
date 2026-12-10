import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { listGroupAssignmentsApi } from '@/api/assignments.api';
import { listStudentGroupsApi } from '@/api/enrollments.api';
import { parseApiError } from '@/api/errors';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState, FeatureDisabledState } from '@/components/shared/StateBlocks';
import { GroupStatusBadge } from '@/components/shared/StatusBadge';
import { Tabs, type TabItem } from '@/components/shared/Tabs';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { GroupMaterialsTab } from '@/features/materials/GroupMaterialsTab';
import { StudentAttendanceView } from '@/features/student/StudentAttendanceView';
import { formatDateTime, formatScore } from '@/lib/format';

// St-03: O'quvchi uchun guruh sahifasi (Vazifalar, Materiallar, Davomat)
export function StudentGroupDetailPage() {
  const { id } = useParams();
  const groupId = Number(id);
  const navigate = useNavigate();
  const { user, hasFeature } = useAuth();

  const groupsQuery = useQuery({
    queryKey: ['student-groups', user?.id],
    queryFn: () => listStudentGroupsApi(user!.id),
    enabled: Boolean(user),
  });

  const assignmentsQuery = useQuery({
    queryKey: ['group-assignments', groupId],
    queryFn: () => listGroupAssignmentsApi(groupId, { size: 50 }),
    enabled: Number.isFinite(groupId) && groupId > 0 && hasFeature('ASSIGNMENTS'),
  });

  if (!user) return null;

  const currentItem = (groupsQuery.data ?? []).find((g) => g.group.id === groupId);

  const tabItems: TabItem[] = [
    {
      key: 'vazifalar',
      label: 'Vazifalar',
      content: !hasFeature('ASSIGNMENTS') ? (
        <FeatureDisabledState />
      ) : assignmentsQuery.isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : assignmentsQuery.isError ? (
        <ErrorState
          message={parseApiError(assignmentsQuery.error).message}
          onRetry={() => void assignmentsQuery.refetch()}
        />
      ) : (assignmentsQuery.data?.content.length ?? 0) === 0 ? (
        <EmptyState title="Bu guruhda hali vazifalar yo'q" />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-border">
            {assignmentsQuery.data!.content.map((asg) => (
              <button
                key={asg.id}
                type="button"
                onClick={() => navigate(`/student/assignments/${asg.id}`)}
                className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.03] transition-colors"
              >
                <div>
                  <div className="text-sm font-semibold text-text">{asg.title}</div>
                  <div className="text-xs text-muted tabular-nums">
                    Muddat: {formatDateTime(asg.deadline)} · Maksimal: {formatScore(asg.maxScore)} ball
                  </div>
                </div>
                <Badge variant={asg.deadlinePassed ? 'danger' : 'info'}>
                  {asg.deadlinePassed ? "Muddat o'tgan" : 'Ochish'}
                </Badge>
              </button>
            ))}
          </div>
        </Card>
      ),
    },
    {
      key: 'materiallar',
      label: 'Materiallar',
      content: <GroupMaterialsTab groupId={groupId} />,
    },
    {
      key: 'davomat',
      label: 'Davomat',
      content: <StudentAttendanceView studentId={user.id} fixedGroupId={groupId} />,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={currentItem?.group.name ?? `Guruh #${groupId}`}
        description={
          currentItem
            ? `${currentItem.group.courseName} · ${currentItem.group.teacher.fullName}`
            : undefined
        }
        backTo="/student/groups"
        backLabel="Guruhlarim"
        actions={
          currentItem ? <GroupStatusBadge status={currentItem.group.status} /> : undefined
        }
      />

      <Tabs items={tabItems} defaultTab="vazifalar" />
    </div>
  );
}
