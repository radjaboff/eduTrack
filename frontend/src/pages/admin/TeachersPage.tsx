import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Layers } from 'lucide-react';
import { listGroupsApi } from '@/api/groups.api';
import { parseApiError } from '@/api/errors';
import type { User } from '@/api/types';
import { Drawer } from '@/components/shared/Drawer';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { GroupStatusBadge, UserStatusBadge } from '@/components/shared/StatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { UsersListView } from '@/features/users/UsersListView';
import { DAY_OF_WEEK_LABELS } from '@/lib/enums';
import { formatPhone, formatTime } from '@/lib/format';

// A-04: Markaz o'qituvchilari ro'yxati va o'qituvchi guruhlari Drawer'i
export function TeachersPage() {
  const [selectedTeacher, setSelectedTeacher] = useState<User | null>(null);

  const teacherGroupsQuery = useQuery({
    queryKey: ['groups', { teacherId: selectedTeacher?.id, size: 100 }],
    queryFn: () => listGroupsApi({ teacherId: selectedTeacher!.id, size: 100 }),
    enabled: Boolean(selectedTeacher),
  });

  return (
    <>
      <UsersListView
        role="TEACHER"
        title="O'qituvchilar"
        description="Markaz o'qituvchilari ro'yxati va ularning guruhlari"
        createButtonLabel="Yangi o'qituvchi"
        createModalTitle="Yangi o'qituvchi qo'shish"
        emptyTitle="Hali o'qituvchilar yo'q"
        emptyDescription="Guruh ochishdan oldin kamida bitta o'qituvchi qo'shing."
        onOpenUser={(user) => setSelectedTeacher(user)}
      />

      <Drawer
        open={Boolean(selectedTeacher)}
        onOpenChange={(open) => {
          if (!open) setSelectedTeacher(null);
        }}
        title={
          selectedTeacher
            ? `${selectedTeacher.firstName} ${selectedTeacher.lastName}`
            : "O'qituvchi ma'lumoti"
        }
        description="O'qituvchi profili va biriktirilgan guruhlar"
      >
        {selectedTeacher && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 rounded-card border border-border bg-bg p-4">
              <div className="flex items-center gap-3">
                <Avatar
                  id={selectedTeacher.id}
                  firstName={selectedTeacher.firstName}
                  lastName={selectedTeacher.lastName}
                  size="lg"
                />
                <div>
                  <div className="font-semibold text-text">
                    {selectedTeacher.firstName} {selectedTeacher.lastName}
                  </div>
                  <div className="text-sm text-muted tabular-nums">
                    {formatPhone(selectedTeacher.phone)}
                  </div>
                </div>
              </div>
              <UserStatusBadge status={selectedTeacher.status} />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-text">Biriktirilgan guruhlar</h3>
              {teacherGroupsQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : teacherGroupsQuery.isError ? (
                <ErrorState
                  message={parseApiError(teacherGroupsQuery.error).message}
                  onRetry={() => void teacherGroupsQuery.refetch()}
                />
              ) : (teacherGroupsQuery.data?.content.length ?? 0) === 0 ? (
                <EmptyState
                  icon={<Layers className="h-5 w-5" />}
                  title="Guruhlar yo'q"
                  description="Bu o'qituvchiga hali guruh biriktirilmagan."
                />
              ) : (
                <div className="space-y-2.5">
                  {teacherGroupsQuery.data!.content.map((group) => (
                    <Link
                      key={group.id}
                      to={`/admin/groups/${group.id}`}
                      className="block rounded-card border border-border bg-surface p-3.5 hover:border-primary-600 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 font-semibold text-text">
                            <span>{group.name}</span>
                            <ExternalLink className="h-3.5 w-3.5 text-muted" />
                          </div>
                          <div className="text-xs text-muted">{group.course.name}</div>
                        </div>
                        <GroupStatusBadge status={group.status} />
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {group.schedule.map((slot) => (
                          <Badge key={slot.dayOfWeek} variant="primary">
                            {DAY_OF_WEEK_LABELS[slot.dayOfWeek].short}{' '}
                            {formatTime(slot.startTime)}-{formatTime(slot.endTime)}
                          </Badge>
                        ))}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
