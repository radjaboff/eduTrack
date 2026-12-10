import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Archive, BookOpen, MoreVertical, Pencil, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { archiveCourseApi, listCoursesApi } from '@/api/courses.api';
import { parseApiError } from '@/api/errors';
import type { Course, CourseStatus } from '@/api/types';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable, type DataTableColumn, type SortState } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { CourseStatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CourseModal } from '@/features/courses/CourseModal';
import { formatMoney } from '@/lib/format';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { cn } from '@/lib/utils';

// Ruxsat etilgan saralash maydonlari (TZ 14.2)
const ALLOWED_SORT_FIELDS = ['id', 'name', 'price', 'durationMonths', 'status', 'createdAt'];

// URL dan saralash holatini o'qiydi
function parseSortParam(raw: string | null): SortState {
  if (!raw) return { field: 'createdAt', direction: 'desc' };
  const [field, dir] = raw.split(',');
  if (!ALLOWED_SORT_FIELDS.includes(field)) {
    return { field: 'createdAt', direction: 'desc' };
  }
  return { field, direction: dir === 'asc' ? 'asc' : 'desc' };
}

// A-06: Kurslar katalogi (Faol / Arxiv segmenti bilan) sahifasi
export function CoursesPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get('search') ?? '';
  const urlStatus: CourseStatus =
    searchParams.get('status') === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE';
  const urlPage = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);
  const sortState = parseSortParam(searchParams.get('sort'));
  const sortParam = `${sortState.field},${sortState.direction}`;

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 400);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Course | null>(null);

  useEffect(() => {
    if (debouncedSearch === urlSearch) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (debouncedSearch.trim()) next.set('search', debouncedSearch.trim());
      else next.delete('search');
      next.set('page', '0');
      return next;
    });
  }, [debouncedSearch, urlSearch, setSearchParams]);

  const coursesQuery = useQuery({
    queryKey: ['courses', { search: urlSearch, status: urlStatus, page: urlPage, sort: sortParam }],
    queryFn: () =>
      listCoursesApi({
        search: urlSearch || undefined,
        status: urlStatus,
        page: urlPage,
        size: 20,
        sort: sortParam,
      }),
    placeholderData: keepPreviousData,
  });

  const archiveMutation = useMutation({
    mutationFn: (id: number) => archiveCourseApi(id),
    onSuccess: () => {
      toast.success('Kurs arxivlandi');
      void queryClient.invalidateQueries({ queryKey: ['courses'] });
      setArchiveTarget(null);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  // Faol / Arxiv segmentini o'zgartiradi
  const handleStatusSegment = (nextStatus: CourseStatus) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('status', nextStatus);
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

  const columns: DataTableColumn<Course>[] = [
    {
      key: 'name',
      header: 'Nomi',
      sortField: 'name',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-primary-50 text-primary-600">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <div className="font-medium text-text">{row.name}</div>
            {row.description && (
              <div className="line-clamp-1 max-w-md text-xs text-muted">{row.description}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Narx',
      sortField: 'price',
      render: (row) => <span className="tabular-nums font-medium">{formatMoney(row.price)}</span>,
    },
    {
      key: 'durationMonths',
      header: 'Davomiylik',
      sortField: 'durationMonths',
      render: (row) => <span className="tabular-nums text-muted">{row.durationMonths} oy</span>,
    },
    {
      key: 'status',
      header: 'Holat',
      render: (row) => <CourseStatusBadge status={row.status} />,
    },
  ];

  const renderRowActions = (row: Course) => (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`${row.name} amallari`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-control text-muted hover:bg-white/10 hover:text-text"
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-[180px] rounded-card border border-border bg-surface p-1.5 shadow-modal"
        >
          <DropdownMenu.Item
            onSelect={() => {
              setEditingCourse(row);
              setModalOpen(true);
            }}
            className="flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-text outline-none hover:bg-white/5"
          >
            <Pencil className="h-4 w-4 text-muted" />
            Tahrirlash
          </DropdownMenu.Item>
          {row.status === 'ACTIVE' && (
            <DropdownMenu.Item
              onSelect={() => setArchiveTarget(row)}
              className="flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-danger outline-none hover:bg-danger-bg"
            >
              <Archive className="h-4 w-4" />
              Arxivlash
            </DropdownMenu.Item>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );

  const pageData = coursesQuery.data;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Kurslar"
        description="O'quv markazdagi o'quv yo'nalishlari, narxlari va davomiyligi"
        actions={
          <Button
            onClick={() => {
              setEditingCourse(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Yangi kurs
          </Button>
        }
      />

      {/* Faol/Arxiv segmenti va qidiruv */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-control border border-border bg-bg p-1 self-start">
            {(['ACTIVE', 'ARCHIVED'] as CourseStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => handleStatusSegment(st)}
                className={cn(
                  'rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors',
                  urlStatus === st
                    ? 'bg-surface text-text shadow-sm'
                    : 'text-muted hover:text-text',
                )}
              >
                {st === 'ACTIVE' ? 'Faol' : 'Arxiv'}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Kurs nomi bo'yicha qidirish..."
              aria-label="Kurslarni qidirish"
              className="h-11 md:h-10 w-full rounded-control border border-border bg-sidebar pl-9 pr-3 text-sm text-text placeholder:text-muted/70 hover:border-border-hover focus:border-primary-600"
            />
          </div>
        </div>
      </Card>

      <DataTable
        data={pageData?.content ?? []}
        columns={columns}
        getRowKey={(row) => row.id}
        renderActions={renderRowActions}
        renderMobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold text-text">{row.name}</div>
              <CourseStatusBadge status={row.status} />
            </div>
            {row.description && <p className="text-xs text-muted line-clamp-2">{row.description}</p>}
            <div className="flex items-center justify-between text-xs text-muted tabular-nums">
              <span className="font-medium text-text">{formatMoney(row.price)}</span>
              <span>{row.durationMonths} oy</span>
            </div>
          </div>
        )}
        isLoading={coursesQuery.isLoading}
        isFetching={coursesQuery.isFetching}
        isError={coursesQuery.isError}
        errorMessage={coursesQuery.error ? parseApiError(coursesQuery.error).message : undefined}
        onRetry={() => void coursesQuery.refetch()}
        emptyTitle={urlStatus === 'ACTIVE' ? 'Hali faol kurslar yo‘q' : 'Arxivlangan kurslar yo‘q'}
        emptyDescription="Yangi kurs yaratib, unga guruhlar ochishingiz mumkin."
        emptyAction={
          urlStatus === 'ACTIVE' ? (
            <Button
              onClick={() => {
                setEditingCourse(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Yangi kurs
            </Button>
          ) : undefined
        }
        sort={sortState}
        onSortChange={handleSortChange}
        page={pageData?.page ?? urlPage}
        size={pageData?.size ?? 20}
        totalElements={pageData?.totalElements ?? 0}
        totalPages={pageData?.totalPages ?? 0}
        onPageChange={handlePageChange}
      />

      <CourseModal course={editingCourse} open={modalOpen} onOpenChange={setModalOpen} />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
        title={archiveTarget ? `${archiveTarget.name} kursini arxivlash` : 'Kursni arxivlash'}
        description="Arxivlangan kursga yangi guruh ochib bo'lmaydi, mavjud guruhlar saqlanadi"
        confirmLabel="Arxivlash"
        variant="danger"
        loading={archiveMutation.isPending}
        onConfirm={() => {
          if (archiveTarget) archiveMutation.mutate(archiveTarget.id);
        }}
      />
    </div>
  );
}
