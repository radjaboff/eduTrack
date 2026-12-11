import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Ban,
  CheckCircle2,
  Download,
  ExternalLink,
  KeyRound,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/api/errors';
import type { User, UserStatus } from '@/api/types';
import { deleteUserApi, listUsersApi, updateUserStatusApi } from '@/api/users.api';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable, type DataTableColumn, type SortState } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { UserStatusBadge } from '@/components/shared/StatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { downloadCsvFile } from '@/lib/exportCsv';
import { formatDate, formatPhone, todayTashkentIso } from '@/lib/format';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { CreateUserModal, EditUserModal, ResetPasswordModal } from './UserModals';

// Ruxsat etilgan saralash maydonlari (TZ 14.2)
const ALLOWED_SORT_FIELDS = ['id', 'firstName', 'lastName', 'phone', 'role', 'status', 'createdAt'];

// URL dan saralash holatini ajratadi
function parseSortParam(raw: string | null): SortState {
  if (!raw) return { field: 'createdAt', direction: 'desc' };
  const [field, dir] = raw.split(',');
  if (!ALLOWED_SORT_FIELDS.includes(field)) {
    return { field: 'createdAt', direction: 'desc' };
  }
  return { field, direction: dir === 'asc' ? 'asc' : 'desc' };
}

interface UsersListViewProps {
  role: 'STUDENT' | 'TEACHER' | 'PARENT';
  title: string;
  description: string;
  createButtonLabel: string;
  createModalTitle: string;
  emptyTitle: string;
  emptyDescription: string;
  onOpenUser?: (user: User) => void;
}

// O'quvchi, O'qituvchi va Ota-onalar sahifalari uchun umumiy ro'yxat va CRUD komponenti (TZ A-02..A-05)
export function UsersListView({
  role,
  title,
  description,
  createButtonLabel,
  createModalTitle,
  emptyTitle,
  emptyDescription,
  onOpenUser,
}: UsersListViewProps) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get('search') ?? '';
  const urlStatus = (searchParams.get('status') as UserStatus | null) ?? '';
  const urlPage = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);
  const sortState = parseSortParam(searchParams.get('sort'));
  const sortParam = `${sortState.field},${sortState.direction}`;

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 400);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [resetUser, setResetUser] = useState<User | null>(null);
  const [blockTarget, setBlockTarget] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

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

  const usersQuery = useQuery({
    queryKey: ['users', { role, search: urlSearch, status: urlStatus, page: urlPage, sort: sortParam }],
    queryFn: () =>
      listUsersApi({
        role,
        search: urlSearch || undefined,
        status: urlStatus || undefined,
        page: urlPage,
        size: 20,
        sort: sortParam,
      }),
    placeholderData: keepPreviousData,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: UserStatus }) =>
      updateUserStatusApi(id, status),
    onSuccess: (updated) => {
      toast.success(
        updated.status === 'ACTIVE' ? 'Foydalanuvchi faollashtirildi' : 'Foydalanuvchi bloklandi',
      );
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      setBlockTarget(null);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteUserApi(id),
    onSuccess: () => {
      toast.success("Foydalanuvchi o'chirildi");
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  // Holat filtrini URL ga yozadi
  const handleStatusChange = (nextStatus: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextStatus) next.set('status', nextStatus);
      else next.delete('status');
      next.set('page', '0');
      return next;
    });
  };

  // Saralashni URL ga yozadi
  const handleSortChange = (nextSort: SortState) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('sort', `${nextSort.field},${nextSort.direction}`);
      next.set('page', '0');
      return next;
    });
  };

  // Sahifani URL ga yozadi
  const handlePageChange = (nextPage: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('page', String(nextPage));
      return next;
    });
  };

  const columns: DataTableColumn<User>[] = [
    {
      key: 'fullName',
      header: 'F.I.Sh',
      sortField: 'firstName',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar id={row.id} firstName={row.firstName} lastName={row.lastName} size="sm" />
          <span className="font-medium text-text">
            {row.firstName} {row.lastName}
          </span>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Telefon',
      sortField: 'phone',
      render: (row) => <span className="tabular-nums text-text">{formatPhone(row.phone)}</span>,
    },
    {
      key: 'status',
      header: 'Holat',
      sortField: 'status',
      render: (row) => <UserStatusBadge status={row.status} />,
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

  // Har qatorning uch nuqtali menyusini chizadi
  const renderRowActions = (row: User) => (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`${row.firstName} ${row.lastName} amallari`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-control text-muted hover:bg-white/10 hover:text-text"
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-[190px] rounded-card border border-border bg-surface p-1.5 shadow-modal"
        >
          {onOpenUser && (
            <DropdownMenu.Item
              onSelect={() => onOpenUser(row)}
              className="flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-text outline-none hover:bg-white/5"
            >
              <ExternalLink className="h-4 w-4 text-muted" />
              Ochish
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item asChild>
            <a
              href={`tel:${row.phone}`}
              className="flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-text outline-none hover:bg-white/5"
            >
              <Phone className="h-4 w-4 text-muted" />
              Qo&apos;ng&apos;iroq qilish
            </a>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={() => setEditingUser(row)}
            className="flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-text outline-none hover:bg-white/5"
          >
            <Pencil className="h-4 w-4 text-muted" />
            Tahrirlash
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={() => setResetUser(row)}
            className="flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-text outline-none hover:bg-white/5"
          >
            <KeyRound className="h-4 w-4 text-muted" />
            Parolni tiklash
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={() => {
              if (row.status === 'ACTIVE') {
                setBlockTarget(row);
              } else {
                statusMutation.mutate({ id: row.id, status: 'ACTIVE' });
              }
            }}
            className={
              row.status === 'ACTIVE'
                ? 'flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-warning outline-none hover:bg-warning-bg'
                : 'flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-success outline-none hover:bg-success-bg'
            }
          >
            {row.status === 'ACTIVE' ? (
              <>
                <Ban className="h-4 w-4" />
                Bloklash
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Faollashtirish
              </>
            )}
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            onSelect={() => setDeleteTarget(row)}
            className="flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-danger outline-none hover:bg-danger-bg"
          >
            <Trash2 className="h-4 w-4" />
            O'chirish
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );

  const pageData = usersQuery.data;
  const pageItems = pageData?.content ?? [];

  const handleExportCsv = () => {
    if (pageItems.length === 0) return;
    downloadCsvFile(
      `${role.toLowerCase()}_${todayTashkentIso()}.csv`,
      ['ID', 'Ism', 'Familiya', 'Telefon', 'Holat', 'Yaratilgan sana'],
      pageItems.map((u) => [
        u.id,
        u.firstName,
        u.lastName,
        formatPhone(u.phone),
        u.status === 'ACTIVE' ? 'Faol' : 'Bloklangan',
        formatDate(u.createdAt.slice(0, 10)),
      ]),
    );
    toast.success("Ro'yxat CSV faylga yuklandi");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description={description}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={pageItems.length === 0}
              onClick={handleExportCsv}
            >
              <Download className="h-4 w-4" />
              CSV eksport
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              {createButtonLabel}
            </Button>
          </div>
        }
      />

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
              placeholder="Ism, familiya yoki telefon bo'yicha qidirish..."
              aria-label={`${title} qidirish`}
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
              { value: 'BLOCKED', label: 'Bloklangan' },
            ]}
          />
        </div>
      </Card>

      <DataTable
        data={pageData?.content ?? []}
        columns={columns}
        getRowKey={(row) => row.id}
        onRowClick={onOpenUser}
        renderActions={renderRowActions}
        renderMobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Avatar id={row.id} firstName={row.firstName} lastName={row.lastName} size="sm" />
                <span className="font-semibold text-text">
                  {row.firstName} {row.lastName}
                </span>
              </div>
              <UserStatusBadge status={row.status} />
            </div>
            <div className="flex items-center justify-between text-xs text-muted">
              <span className="tabular-nums">{formatPhone(row.phone)}</span>
              <span className="tabular-nums">{formatDate(row.createdAt.slice(0, 10))}</span>
            </div>
          </div>
        )}
        isLoading={usersQuery.isLoading}
        isFetching={usersQuery.isFetching}
        isError={usersQuery.isError}
        errorMessage={usersQuery.error ? parseApiError(usersQuery.error).message : undefined}
        onRetry={() => void usersQuery.refetch()}
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
        emptyAction={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {createButtonLabel}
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

      <CreateUserModal
        role={role}
        title={createModalTitle}
        open={createOpen}
        onOpenChange={setCreateOpen}
      />

      <EditUserModal
        user={editingUser}
        open={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
      />

      <ResetPasswordModal
        user={resetUser}
        open={Boolean(resetUser)}
        onOpenChange={(open) => {
          if (!open) setResetUser(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(blockTarget)}
        onOpenChange={(open) => {
          if (!open) setBlockTarget(null);
        }}
        title="Foydalanuvchini bloklash"
        description={
          blockTarget
            ? `${blockTarget.firstName} ${blockTarget.lastName} bloklansa tizimga kira olmaydi.`
            : ''
        }
        confirmLabel="Bloklash"
        variant="danger"
        loading={statusMutation.isPending}
        onConfirm={() => {
          if (blockTarget) statusMutation.mutate({ id: blockTarget.id, status: 'BLOCKED' });
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Foydalanuvchini o'chirish"
        description={
          deleteTarget
            ? `${deleteTarget.firstName} ${deleteTarget.lastName} ro'yxatdan o'chiriladi.`
            : ''
        }
        confirmLabel="O'chirish"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
