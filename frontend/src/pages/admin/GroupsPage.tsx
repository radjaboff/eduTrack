import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Layers, Plus } from 'lucide-react';
import { listCoursesApi } from '@/api/courses.api';
import { parseApiError } from '@/api/errors';
import { listGroupsApi } from '@/api/groups.api';
import type { Group, GroupStatus } from '@/api/types';
import { listUsersApi } from '@/api/users.api';
import { DataTable, type DataTableColumn, type SortState } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { GroupStatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Select } from '@/components/ui/Select';
import { CreateGroupDrawer } from '@/features/groups/CreateGroupDrawer';
import { DAY_OF_WEEK_LABELS } from '@/lib/enums';
import { formatTime } from '@/lib/format';

// Ruxsat etilgan saralash maydonlari (TZ 14.2)
const ALLOWED_SORT_FIELDS = ['id', 'name', 'startDate', 'endDate', 'maxStudents', 'status', 'createdAt'];

// URL dan saralash holatini o'qiydi
function parseSortParam(raw: string | null): SortState {
  if (!raw) return { field: 'createdAt', direction: 'desc' };
  const [field, dir] = raw.split(',');
  if (!ALLOWED_SORT_FIELDS.includes(field)) {
    return { field: 'createdAt', direction: 'desc' };
  }
  return { field, direction: dir === 'asc' ? 'asc' : 'desc' };
}

// A-07: Admin uchun guruhlar ro'yxati sahifasi
export function GroupsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const urlCourseId = searchParams.get('courseId') ?? '';
  const urlTeacherId = searchParams.get('teacherId') ?? '';
  const urlStatus = (searchParams.get('status') as GroupStatus | null) ?? '';
  const urlPage = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);
  const sortState = parseSortParam(searchParams.get('sort'));
  const sortParam = `${sortState.field},${sortState.direction}`;

  const coursesQuery = useQuery({
    queryKey: ['courses', { size: 100 }],
    queryFn: () => listCoursesApi({ size: 100 }),
  });

  const teachersQuery = useQuery({
    queryKey: ['users', { role: 'TEACHER', status: 'ACTIVE', size: 100 }],
    queryFn: () => listUsersApi({ role: 'TEACHER', status: 'ACTIVE', size: 100 }),
  });

  const groupsQuery = useQuery({
    queryKey: [
      'groups',
      {
        courseId: urlCourseId,
        teacherId: urlTeacherId,
        status: urlStatus,
        page: urlPage,
        sort: sortParam,
      },
    ],
    queryFn: () =>
      listGroupsApi({
        courseId: urlCourseId ? Number(urlCourseId) : undefined,
        teacherId: urlTeacherId ? Number(urlTeacherId) : undefined,
        status: urlStatus || undefined,
        page: urlPage,
        size: 20,
        sort: sortParam,
      }),
    placeholderData: keepPreviousData,
  });

  // Filtr parametrini URL ga yozib sahifani 0 ga qaytaradi
  const updateFilter = (key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      next.set('page', '0');
      return next;
    });
  };

  const handleSortChange = (nextSort: SortState) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('sort', `${nextSort.field},${nextSort.direction}`);
      next.set('page', '0');
      return next;
    });
  };

  const handlePageChange = (nextPage: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('page', String(nextPage));
      return next;
    });
  };

  const columns: DataTableColumn<Group>[] = [
    {
      key: 'name',
      header: 'Guruh',
      sortField: 'name',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-primary-50 text-primary-600">
            <Layers className="h-4 w-4" />
          </div>
          <span className="font-semibold text-text">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'course',
      header: 'Kurs',
      render: (row) => <span className="text-text">{row.course.name}</span>,
    },
    {
      key: 'teacher',
      header: "O'qituvchi",
      render: (row) => <span className="text-muted">{row.teacher.fullName}</span>,
    },
    {
      key: 'schedule',
      header: 'Jadval',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.schedule.map((slot) => (
            <Badge key={slot.dayOfWeek} variant="primary">
              {DAY_OF_WEEK_LABELS[slot.dayOfWeek].short} {formatTime(slot.startTime)}-
              {formatTime(slot.endTime)}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'capacity',
      header: "O'quvchilar",
      sortField: 'maxStudents',
      render: (row) => {
        const percent = row.maxStudents > 0 ? (row.enrolledCount / row.maxStudents) * 100 : 0;
        return (
          <div className="w-28 space-y-1">
            <div className="text-xs font-medium text-text tabular-nums">
              {row.enrolledCount} / {row.maxStudents}
            </div>
            <ProgressBar value={percent} tone="primary" />
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Holat',
      sortField: 'status',
      render: (row) => <GroupStatusBadge status={row.status} />,
    },
  ];

  const pageData = groupsQuery.data;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Guruhlar"
        description="O'quv guruhlari, dars jadvali va o'quvchi sig'imi nazorati"
        actions={
          <Button onClick={() => setDrawerOpen(true)}>
            <Plus className="h-4 w-4" />
            Yangi guruh
          </Button>
        }
      />

      {/* Filtrlar: kurs, o'qituvchi, holat */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Select
            aria-label="Kurs bo'yicha filtr"
            value={urlCourseId}
            onChange={(e) => updateFilter('courseId', e.target.value)}
            placeholder="Barcha kurslar"
            options={(coursesQuery.data?.content ?? []).map((c) => ({
              value: String(c.id),
              label: c.name,
            }))}
          />
          <Select
            aria-label="O'qituvchi bo'yicha filtr"
            value={urlTeacherId}
            onChange={(e) => updateFilter('teacherId', e.target.value)}
            placeholder="Barcha o'qituvchilar"
            options={(teachersQuery.data?.content ?? []).map((t) => ({
              value: String(t.id),
              label: `${t.firstName} ${t.lastName}`,
            }))}
          />
          <Select
            aria-label="Holat bo'yicha filtr"
            value={urlStatus}
            onChange={(e) => updateFilter('status', e.target.value)}
            placeholder="Barcha holatlar"
            options={[
              { value: 'ACTIVE', label: 'Faol' },
              { value: 'FINISHED', label: 'Tugagan' },
            ]}
          />
        </div>
      </Card>

      <DataTable
        data={pageData?.content ?? []}
        columns={columns}
        getRowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/admin/groups/${row.id}`)}
        renderMobileCard={(row) => {
          const percent = row.maxStudents > 0 ? (row.enrolledCount / row.maxStudents) * 100 : 0;
          return (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-text">{row.name}</div>
                  <div className="text-xs text-muted">
                    {row.course.name} · {row.teacher.fullName}
                  </div>
                </div>
                <GroupStatusBadge status={row.status} />
              </div>
              <div className="flex flex-wrap gap-1">
                {row.schedule.map((slot) => (
                  <Badge key={slot.dayOfWeek} variant="primary">
                    {DAY_OF_WEEK_LABELS[slot.dayOfWeek].short} {formatTime(slot.startTime)}-
                    {formatTime(slot.endTime)}
                  </Badge>
                ))}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted tabular-nums">
                  <span>To'liqlik</span>
                  <span className="font-medium text-text">
                    {row.enrolledCount} / {row.maxStudents}
                  </span>
                </div>
                <ProgressBar value={percent} tone="primary" />
              </div>
            </div>
          );
        }}
        isLoading={groupsQuery.isLoading}
        isFetching={groupsQuery.isFetching}
        isError={groupsQuery.isError}
        errorMessage={groupsQuery.error ? parseApiError(groupsQuery.error).message : undefined}
        onRetry={() => void groupsQuery.refetch()}
        emptyTitle="Hali guruhlar yo'q"
        emptyDescription="Yangi guruh ochib, o'quvchilarni yozishni boshlang."
        emptyAction={
          <Button onClick={() => setDrawerOpen(true)}>
            <Plus className="h-4 w-4" />
            Yangi guruh
          </Button>
        }
        sort={sortState}
        onSortChange={handleSortChange}
        page={pageData?.page ?? urlPage}
        size={pageData?.size ?? 20}
        totalElements={pageData?.totalElements ?? 0}
        totalPages={pageData?.totalPages ?? 0}
        onPageChange={handlePageChange}
      />

      <CreateGroupDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
    </div>
  );
}
