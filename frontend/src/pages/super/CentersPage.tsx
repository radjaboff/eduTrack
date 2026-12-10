import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Building2, ExternalLink, MoreVertical, PauseCircle, PlayCircle, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { listCentersApi, updateCenterStatusApi } from '@/api/centers.api';
import { parseApiError } from '@/api/errors';
import type { Center, CenterStatus } from '@/api/types';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable, type DataTableColumn, type SortState } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { CenterStatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { CreateCenterModal } from '@/features/centers/CreateCenterModal';
import { formatDate, formatPhone } from '@/lib/format';
import { useDebouncedValue } from '@/lib/useDebouncedValue';

// Ruxsat etilgan saralash maydonlari (TZ 14.2: createdAt, name, id)
const ALLOWED_SORT_FIELDS = ['createdAt', 'name', 'id'];

// URL query paramdan xavfsiz saralash holatini o'qiydi
function parseSortParam(raw: string | null): SortState {
  if (!raw) return { field: 'createdAt', direction: 'desc' };
  const [field, dir] = raw.split(',');
  if (!ALLOWED_SORT_FIELDS.includes(field)) {
    return { field: 'createdAt', direction: 'desc' };
  }
  return {
    field,
    direction: dir === 'asc' ? 'asc' : 'desc',
  };
}

// S-01: SUPER_ADMIN uchun barcha markazlar ro'yxati sahifasi
export function CentersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get('search') ?? '';
  const urlStatus = (searchParams.get('status') as CenterStatus | null) ?? '';
  const urlPage = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);
  const sortState = parseSortParam(searchParams.get('sort'));
  const sortParam = `${sortState.field},${sortState.direction}`;

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 400);

  const [createOpen, setCreateOpen] = useState(false);
  const [confirmCenter, setConfirmCenter] = useState<Center | null>(null);

  // Qidiruv matni 400 ms debounce dan keyin URL query ga yoziladi va page=0 ga qaytadi
  useEffect(() => {
    if (debouncedSearch === urlSearch) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (debouncedSearch.trim()) {
        next.set('search', debouncedSearch.trim());
      } else {
        next.delete('search');
      }
      next.set('page', '0');
      return next;
    });
  }, [debouncedSearch, urlSearch, setSearchParams]);

  // Markazlar ro'yxatini yuklash
  const centersQuery = useQuery({
    queryKey: ['centers', { search: urlSearch, status: urlStatus, page: urlPage, sort: sortParam }],
    queryFn: () =>
      listCentersApi({
        search: urlSearch || undefined,
        status: urlStatus || undefined,
        page: urlPage,
        size: 20,
        sort: sortParam,
      }),
    placeholderData: keepPreviousData,
  });

  // Markaz holatini o'zgartirish (ACTIVE <-> SUSPENDED)
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: CenterStatus }) =>
      updateCenterStatusApi(id, status),
    onSuccess: (updated) => {
      toast.success(
        updated.status === 'ACTIVE' ? 'Markaz faollashtirildi' : "Markaz to'xtatildi",
      );
      void queryClient.invalidateQueries({ queryKey: ['centers'] });
      void queryClient.invalidateQueries({ queryKey: ['center', updated.id] });
      setConfirmCenter(null);
    },
    onError: (err) => {
      toast.error(parseApiError(err).message);
    },
  });

  // Holat filtrini yangilaydi va sahifani 0 ga qaytaradi
  const handleStatusChange = (nextStatus: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextStatus) {
        next.set('status', nextStatus);
      } else {
        next.delete('status');
      }
      next.set('page', '0');
      return next;
    });
  };

  // Saralashni yangilaydi
  const handleSortChange = (nextSort: SortState) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('sort', `${nextSort.field},${nextSort.direction}`);
      next.set('page', '0');
      return next;
    });
  };

  // Sahifa raqamini yangilaydi
  const handlePageChange = (nextPage: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('page', String(nextPage));
      return next;
    });
  };

  // Holat almashtirish tugmasi bosilganda to'xtatish uchun tasdiq oynasini ochadi, faollashtirishda darhol bajaradi
  const triggerStatusToggle = (center: Center) => {
    if (center.status === 'ACTIVE') {
      setConfirmCenter(center);
    } else {
      statusMutation.mutate({ id: center.id, status: 'ACTIVE' });
    }
  };

  const columns: DataTableColumn<Center>[] = [
    {
      key: 'name',
      header: 'Nomi',
      sortField: 'name',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-primary-50 text-primary-600">
            <Building2 className="h-4 w-4" />
          </div>
          <span className="font-medium text-text">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'address',
      header: 'Manzil',
      render: (row) => <span className="text-muted">{row.address || '—'}</span>,
    },
    {
      key: 'phone',
      header: 'Telefon',
      render: (row) => (
        <span className="tabular-nums text-text">{formatPhone(row.phone)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Holat',
      render: (row) => <CenterStatusBadge status={row.status} />,
    },
    {
      key: 'createdAt',
      header: 'Yaratilgan sana',
      sortField: 'createdAt',
      render: (row) => (
        <span className="tabular-nums text-muted">{formatDate(row.createdAt.slice(0, 10))}</span>
      ),
    },
  ];

  // Har bir qator uchun uch nuqtali amallar menyusini chizadi
  const renderRowActions = (row: Center) => (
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
            onSelect={() => navigate(`/super/centers/${row.id}`)}
            className="flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-text outline-none hover:bg-white/5"
          >
            <ExternalLink className="h-4 w-4 text-muted" />
            Ochish
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={() => triggerStatusToggle(row)}
            className={
              row.status === 'ACTIVE'
                ? 'flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-danger outline-none hover:bg-danger-bg'
                : 'flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-success outline-none hover:bg-success-bg'
            }
          >
            {row.status === 'ACTIVE' ? (
              <>
                <PauseCircle className="h-4 w-4" />
                To'xtatish
              </>
            ) : (
              <>
                <PlayCircle className="h-4 w-4" />
                Faollashtirish
              </>
            )}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );

  const pageData = centersQuery.data;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Markazlar"
        description="Platformadagi barcha o'quv markazlar va ularning modullarini boshqarish"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Yangi markaz
          </Button>
        }
      />

      {/* Qidiruv va holat filtrlari */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Markaz nomi bo'yicha qidirish..."
              aria-label="Markazlarni qidirish"
              className="h-11 md:h-10 w-full rounded-control border border-border bg-sidebar pl-9 pr-3 text-sm text-text placeholder:text-muted/70 hover:border-border-hover focus:border-primary-600"
            />
          </div>
          <Select
            aria-label="Holat bo'yicha filtr"
            value={urlStatus}
            onChange={(e) => handleStatusChange(e.target.value)}
            placeholder="Barcha holatlar"
            options={[
              { value: 'ACTIVE', label: 'Faol' },
              { value: 'SUSPENDED', label: "To'xtatilgan" },
            ]}
          />
        </div>
      </Card>

      {/* Markazlar jadvali va mobil kartalari */}
      <DataTable
        data={pageData?.content ?? []}
        columns={columns}
        getRowKey={(row) => row.id}
        onRowClick={(row) => navigate(`/super/centers/${row.id}`)}
        renderActions={renderRowActions}
        renderMobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold text-text">{row.name}</div>
              <CenterStatusBadge status={row.status} />
            </div>
            {row.address && <p className="text-sm text-muted">{row.address}</p>}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span className="tabular-nums">{formatPhone(row.phone)}</span>
              <span className="tabular-nums">{formatDate(row.createdAt.slice(0, 10))}</span>
            </div>
          </div>
        )}
        isLoading={centersQuery.isLoading}
        isFetching={centersQuery.isFetching}
        isError={centersQuery.isError}
        errorMessage={centersQuery.error ? parseApiError(centersQuery.error).message : undefined}
        onRetry={() => void centersQuery.refetch()}
        emptyTitle="Hali markazlar yo'q"
        emptyDescription="Birinchi o'quv markazni yaratib, unga administrator biriktiring."
        emptyAction={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Yangi markaz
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

      {/* Yangi markaz yaratish modali */}
      <CreateCenterModal open={createOpen} onOpenChange={setCreateOpen} />

      {/* Markazni to'xtatish tasdiq oynasi */}
      <ConfirmDialog
        open={Boolean(confirmCenter)}
        onOpenChange={(open) => {
          if (!open) setConfirmCenter(null);
        }}
        title={confirmCenter ? `${confirmCenter.name} markazini to'xtatish` : ''}
        description="To'xtatilgan markaz foydalanuvchilari tizimga kira olmaydi"
        confirmLabel="To'xtatish"
        variant="danger"
        loading={statusMutation.isPending}
        onConfirm={() => {
          if (confirmCenter) {
            statusMutation.mutate({ id: confirmCenter.id, status: 'SUSPENDED' });
          }
        }}
      />
    </div>
  );
}
