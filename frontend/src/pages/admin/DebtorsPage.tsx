import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Copy, Download, Phone, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/api/errors';
import { listGroupsApi } from '@/api/groups.api';
import { listDebtorsApi } from '@/api/payments.api';
import type { Debtor } from '@/api/types.planned';
import { DataTable, type DataTableColumn, type SortState } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/features/auth/useAuth';
import { ReceivePaymentModal } from '@/features/payments/ReceivePaymentModal';
import { downloadCsvFile } from '@/lib/exportCsv';
import { formatDateTime, formatMoney, formatPhone, todayTashkentIso } from '@/lib/format';

const ALLOWED_SORT_FIELDS = ['debt', 'lastPaymentAt'];

// URL dan saralash holatini o'qiydi
function parseSortParam(raw: string | null): SortState {
  if (!raw) return { field: 'debt', direction: 'desc' };
  const [field, dir] = raw.split(',');
  if (!ALLOWED_SORT_FIELDS.includes(field)) {
    return { field: 'debt', direction: 'desc' };
  }
  return { field, direction: dir === 'asc' ? 'asc' : 'desc' };
}

// A-10: Qarzdor o'quvchilar ro'yxati sahifasi
export function DebtorsPage() {
  const { center } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [payTarget, setPayTarget] = useState<{ studentId: number; groupId: number } | null>(null);

  const urlGroupId = searchParams.get('groupId') ?? '';
  const urlPage = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);
  const sortState = parseSortParam(searchParams.get('sort'));
  const sortParam = `${sortState.field},${sortState.direction}`;

  const groupsQuery = useQuery({
    queryKey: ['groups', { size: 100 }],
    queryFn: () => listGroupsApi({ size: 100 }),
  });

  const debtorsQuery = useQuery({
    queryKey: ['debtors', { groupId: urlGroupId, page: urlPage, sort: sortParam }],
    queryFn: () =>
      listDebtorsApi({
        groupId: urlGroupId ? Number(urlGroupId) : undefined,
        page: urlPage,
        size: 20,
        sort: sortParam,
      }),
    placeholderData: keepPreviousData,
  });

  const columns: DataTableColumn<Debtor>[] = [
    {
      key: 'student',
      header: "O'quvchi",
      render: (row) => (
        <Link
          to={`/admin/students/${row.student.id}?tab=tolovlar`}
          className="font-medium text-primary-600 hover:underline"
        >
          {row.student.fullName}
        </Link>
      ),
    },
    {
      key: 'phone',
      header: 'Telefon',
      render: (row) => (
        <span className="tabular-nums text-muted">{formatPhone(row.student.phone)}</span>
      ),
    },
    {
      key: 'group',
      header: 'Guruh',
      render: (row) => <span className="text-text">{row.groupName}</span>,
    },
    {
      key: 'expected',
      header: 'Kutilgan',
      render: (row) => <span className="tabular-nums text-muted">{formatMoney(row.expected)}</span>,
    },
    {
      key: 'paid',
      header: "To'langan",
      render: (row) => <span className="tabular-nums text-success">{formatMoney(row.paid)}</span>,
    },
    {
      key: 'debt',
      header: 'Qarz',
      sortField: 'debt',
      render: (row) => (
        <span className="font-semibold text-danger tabular-nums">{formatMoney(row.debt)}</span>
      ),
    },
    {
      key: 'lastPaymentAt',
      header: "Oxirgi to'lov",
      sortField: 'lastPaymentAt',
      render: (row) => (
        <span className="tabular-nums text-muted">{formatDateTime(row.lastPaymentAt)}</span>
      ),
    },
  ];

  const pageData = debtorsQuery.data;
  const pageItems = pageData?.content ?? [];
  const pageTotalDebt = pageItems.reduce((sum, row) => sum + row.debt, 0);
  const centerName = center?.name ?? "o'quv markazi";

  // Telegram/SMS orqali yuborish uchun eslatma matnini buferga nusxalaydi
  const handleCopyReminder = async (row: Debtor) => {
    const text = `Assalomu alaykum, ${row.student.fullName}! "${centerName}" dagi "${row.groupName}" guruhi bo'yicha ${formatMoney(row.debt)} qarzdorlikni to'lashingizni eslatib o'tamiz.`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Eslatma matni buferga nusxalandi");
    } catch {
      toast.error("Matnni nusxalab bo'lmadi");
    }
  };

  // Qarzdorlar ro'yxatini CSV faylga yuklaydi
  const handleExportCsv = () => {
    if (pageItems.length === 0) return;
    downloadCsvFile(
      `qarzdorlar_${todayTashkentIso()}.csv`,
      ["O'quvchi", 'Telefon', 'Guruh', 'Kutilgan', "To'langan", 'Qarz', "Oxirgi to'lov"],
      pageItems.map((row) => [
        row.student.fullName,
        formatPhone(row.student.phone),
        row.groupName,
        row.expected,
        row.paid,
        row.debt,
        formatDateTime(row.lastPaymentAt),
      ]),
    );
    toast.success("Qarzdorlar ro'yxati CSV faylga yuklandi");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Qarzdorlar"
        description="To'lov qarzi mavjud o'quvchi-guruh juftliklari"
        actions={
          <Button
            variant="secondary"
            disabled={pageItems.length === 0}
            onClick={handleExportCsv}
          >
            <Download className="h-4 w-4" />
            CSV eksport
          </Button>
        }
      />

      <Card className="p-4">
        <div className="max-w-xs">
          <Select
            label="Guruh bo'yicha filtr"
            value={urlGroupId}
            onChange={(e) =>
              setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (e.target.value) next.set('groupId', e.target.value);
                else next.delete('groupId');
                next.set('page', '0');
                return next;
              })
            }
            placeholder="Barcha guruhlar"
            options={(groupsQuery.data?.content ?? []).map((g) => ({
              value: String(g.id),
              label: g.name,
            }))}
          />
        </div>
      </Card>

      {pageItems.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 text-sm">
          <span className="text-muted">
            Qarzdorlar: <strong className="text-text">{pageData?.totalElements ?? pageItems.length}</strong> ta
          </span>
          <span className="text-muted">
            Sahifadagi jami qarz:{' '}
            <strong className="text-danger tabular-nums">{formatMoney(pageTotalDebt)}</strong>
          </span>
        </div>
      )}

      <DataTable
        data={pageItems}
        columns={columns}
        getRowKey={(row) => `${row.student.id}-${row.groupId}`}
        renderActions={(row) => (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              aria-label={`${row.student.fullName} uchun eslatma nusxalash`}
              onClick={() => void handleCopyReminder(row)}
            >
              <Copy className="h-3.5 w-3.5" />
              Eslatma
            </Button>
            <a
              href={`tel:${row.student.phone}`}
              aria-label={`${row.student.fullName} ga qo'ng'iroq qilish`}
              className="inline-flex h-9 items-center gap-1.5 rounded-control border border-border bg-surface-2 px-3 text-xs font-medium text-text hover:bg-white/5"
            >
              <Phone className="h-3.5 w-3.5 text-muted" />
              Qo'ng'iroq
            </a>
            <Button
              size="sm"
              onClick={() =>
                setPayTarget({ studentId: row.student.id, groupId: row.groupId })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              To'lov qabul qilish
            </Button>
          </div>
        )}
        renderMobileCard={(row) => (
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-text">{row.student.fullName}</div>
                <div className="text-xs text-muted">
                  {row.groupName} · {formatPhone(row.student.phone)}
                </div>
              </div>
              <span className="text-sm font-semibold text-danger tabular-nums">
                {formatMoney(row.debt)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-muted tabular-nums">
              <span>Kutilgan: {formatMoney(row.expected)}</span>
              <span>To'langan: {formatMoney(row.paid)}</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void handleCopyReminder(row)}
              >
                <Copy className="h-3.5 w-3.5" />
                Eslatma
              </Button>
              <Button
                size="sm"
                onClick={() =>
                  setPayTarget({ studentId: row.student.id, groupId: row.groupId })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                To'lov
              </Button>
            </div>
          </div>
        )}
        isLoading={debtorsQuery.isLoading}
        isFetching={debtorsQuery.isFetching}
        isError={debtorsQuery.isError}
        errorMessage={debtorsQuery.error ? parseApiError(debtorsQuery.error).message : undefined}
        onRetry={() => void debtorsQuery.refetch()}
        emptyTitle="Qarzdorlar yo'q"
        emptyDescription="Barcha o'quvchilar to'lovlari o'z vaqtida amalga oshirilgan."
        sort={sortState}
        onSortChange={(nextSort) =>
          setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set('sort', `${nextSort.field},${nextSort.direction}`);
            next.set('page', '0');
            return next;
          })
        }
        page={pageData?.page ?? urlPage}
        size={pageData?.size ?? 20}
        totalElements={pageData?.totalElements ?? 0}
        totalPages={pageData?.totalPages ?? 0}
        onPageChange={(nextPage) =>
          setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set('page', String(nextPage));
            return next;
          })
        }
      />

      <ReceivePaymentModal
        open={Boolean(payTarget)}
        onOpenChange={(open) => {
          if (!open) setPayTarget(null);
        }}
        defaultStudentId={payTarget?.studentId}
        defaultGroupId={payTarget?.groupId}
      />
    </div>
  );
}
