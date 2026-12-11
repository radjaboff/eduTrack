import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Plus, Receipt, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/api/errors';
import { listGroupsApi } from '@/api/groups.api';
import { cancelPaymentApi, listPaymentsApi } from '@/api/payments.api';
import type { PaymentMethod } from '@/api/types';
import type { Payment } from '@/api/types.planned';
import { listUsersApi } from '@/api/users.api';
import { Combobox } from '@/components/shared/Combobox';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable, type DataTableColumn, type SortState } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { PaymentReceiptModal } from '@/features/payments/PaymentReceiptModal';
import { ReceivePaymentModal } from '@/features/payments/ReceivePaymentModal';
import { PAYMENT_METHOD_LABELS } from '@/lib/enums';
import { downloadCsvFile } from '@/lib/exportCsv';
import { formatDateTime, formatMoney, formatPhone, todayTashkentIso } from '@/lib/format';

const ALLOWED_SORT_FIELDS = ['id', 'paidAt', 'amount', 'createdAt'];

// URL dan saralash holatini ajratadi
function parseSortParam(raw: string | null): SortState {
  if (!raw) return { field: 'paidAt', direction: 'desc' };
  const [field, dir] = raw.split(',');
  if (!ALLOWED_SORT_FIELDS.includes(field)) {
    return { field: 'paidAt', direction: 'desc' };
  }
  return { field, direction: dir === 'asc' ? 'asc' : 'desc' };
}

// A-09: Admin uchun to'lovlar ro'yxati, filtrlari va to'lov qabul qilish sahifasi
export function PaymentsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [studentSearch, setStudentSearch] = useState('');
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Payment | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<Payment | null>(null);

  const urlStudentId = searchParams.get('studentId') ?? '';
  const urlGroupId = searchParams.get('groupId') ?? '';
  const urlMethod = (searchParams.get('method') as PaymentMethod | null) ?? '';
  const urlFrom = searchParams.get('from') ?? '';
  const urlTo = searchParams.get('to') ?? '';
  const urlPage = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);
  const sortState = parseSortParam(searchParams.get('sort'));
  const sortParam = `${sortState.field},${sortState.direction}`;

  const studentsQuery = useQuery({
    queryKey: ['users', { role: 'STUDENT', search: studentSearch, size: 20 }],
    queryFn: () =>
      listUsersApi({ role: 'STUDENT', search: studentSearch || undefined, size: 20 }),
  });

  const groupsQuery = useQuery({
    queryKey: ['groups', { size: 100 }],
    queryFn: () => listGroupsApi({ size: 100 }),
  });

  const paymentsQuery = useQuery({
    queryKey: [
      'payments',
      {
        studentId: urlStudentId,
        groupId: urlGroupId,
        method: urlMethod,
        from: urlFrom,
        to: urlTo,
        page: urlPage,
        sort: sortParam,
      },
    ],
    queryFn: () =>
      listPaymentsApi({
        studentId: urlStudentId ? Number(urlStudentId) : undefined,
        groupId: urlGroupId ? Number(urlGroupId) : undefined,
        method: urlMethod || undefined,
        from: urlFrom || undefined,
        to: urlTo || undefined,
        page: urlPage,
        size: 20,
        sort: sortParam,
      }),
    placeholderData: keepPreviousData,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => cancelPaymentApi(id),
    onSuccess: () => {
      toast.success("To'lov bekor qilindi");
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
      void queryClient.invalidateQueries({ queryKey: ['debtors'] });
      void queryClient.invalidateQueries({ queryKey: ['student-payments'] });
      void queryClient.invalidateQueries({ queryKey: ['student-debt'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setCancelTarget(null);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const updateFilter = (key: string, val: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (val) next.set(key, val);
      else next.delete(key);
      next.set('page', '0');
      return next;
    });
  };

  const columns: DataTableColumn<Payment>[] = [
    {
      key: 'paidAt',
      header: 'Sana',
      sortField: 'paidAt',
      render: (row) => (
        <span className="tabular-nums text-muted">{formatDateTime(row.paidAt)}</span>
      ),
    },
    {
      key: 'student',
      header: "O'quvchi",
      render: (row) => (
        <Link
          to={`/admin/students/${row.student.id}`}
          className="font-medium text-primary-600 hover:underline"
        >
          {row.student.fullName}
        </Link>
      ),
    },
    {
      key: 'group',
      header: 'Guruh',
      render: (row) => <span className="text-text">{row.group.name}</span>,
    },
    {
      key: 'amount',
      header: 'Summa',
      sortField: 'amount',
      render: (row) => (
        <span className="font-semibold text-text tabular-nums">{formatMoney(row.amount)}</span>
      ),
    },
    {
      key: 'method',
      header: 'Usul',
      render: (row) => <Badge variant="info">{PAYMENT_METHOD_LABELS[row.method]}</Badge>,
    },
    {
      key: 'note',
      header: 'Izoh',
      render: (row) => <span className="text-muted">{row.note || '—'}</span>,
    },
  ];

  const pageData = paymentsQuery.data;
  const pageItems = pageData?.content ?? [];
  const pageTotalAmount = pageItems.reduce((sum, item) => sum + item.amount, 0);

  const handleExportCsv = () => {
    if (pageItems.length === 0) return;
    downloadCsvFile(
      `tolovlar_${todayTashkentIso()}.csv`,
      ['ID', 'Sana', "O'quvchi", 'Telefon', 'Guruh', 'Summa', 'Usul', 'Izoh'],
      pageItems.map((p) => [
        p.id,
        formatDateTime(p.paidAt),
        p.student.fullName,
        formatPhone(p.student.phone),
        p.group.name,
        p.amount,
        PAYMENT_METHOD_LABELS[p.method],
        p.note ?? '',
      ]),
    );
    toast.success("To'lovlar ro'yxati CSV faylga yuklandi");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="To'lovlar"
        description="O'quvchilardan qabul qilingan barcha to'lovlar tarixi"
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
            <Button onClick={() => setReceiveOpen(true)}>
              <Plus className="h-4 w-4" />
              To'lov qabul qilish
            </Button>
          </div>
        }
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Combobox
            label="O'quvchi"
            placeholder="Barcha o'quvchilar"
            value={urlStudentId}
            onChange={(val) => updateFilter('studentId', val)}
            onSearchChange={setStudentSearch}
            isLoading={studentsQuery.isFetching}
            options={(studentsQuery.data?.content ?? []).map((st) => ({
              value: String(st.id),
              label: `${st.firstName} ${st.lastName}`,
              description: formatPhone(st.phone),
            }))}
          />
          <Select
            label="Guruh"
            value={urlGroupId}
            onChange={(e) => updateFilter('groupId', e.target.value)}
            placeholder="Barcha guruhlar"
            options={(groupsQuery.data?.content ?? []).map((g) => ({
              value: String(g.id),
              label: g.name,
            }))}
          />
          <Select
            label="Usul"
            value={urlMethod}
            onChange={(e) => updateFilter('method', e.target.value)}
            placeholder="Barcha usullar"
            options={(['CASH', 'CARD', 'TRANSFER'] as PaymentMethod[]).map((m) => ({
              value: m,
              label: PAYMENT_METHOD_LABELS[m],
            }))}
          />
          <Input
            type="date"
            label="Dan"
            value={urlFrom}
            onChange={(e) => updateFilter('from', e.target.value)}
          />
          <Input
            type="date"
            label="Gacha"
            value={urlTo}
            onChange={(e) => updateFilter('to', e.target.value)}
          />
        </div>
      </Card>

      {pageItems.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 text-sm">
          <span className="text-muted">
            Ko&apos;rsatilmoqda: <strong className="text-text">{pageItems.length}</strong> ta to&apos;lov (jami {pageData?.totalElements ?? pageItems.length} ta)
          </span>
          <span className="text-muted">
            Sahifa jami:{' '}
            <strong className="text-success tabular-nums">{formatMoney(pageTotalAmount)}</strong>
          </span>
        </div>
      )}

      <DataTable
        data={pageItems}
        columns={columns}
        getRowKey={(row) => row.id}
        renderActions={(row) => (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              aria-label="Kvitansiyani ko'rish"
              onClick={() => setReceiptTarget(row)}
            >
              <Receipt className="h-4 w-4" />
              Chek
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-danger hover:bg-danger-bg"
              aria-label="To'lovni bekor qilish"
              onClick={() => setCancelTarget(row)}
            >
              <Trash2 className="h-4 w-4" />
              Bekor qilish
            </Button>
          </div>
        )}
        renderMobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-text">{row.student.fullName}</div>
                <div className="text-xs text-muted">{row.group.name}</div>
              </div>
              <Badge variant="info">{PAYMENT_METHOD_LABELS[row.method]}</Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-text tabular-nums">{formatMoney(row.amount)}</span>
              <span className="text-xs text-muted tabular-nums">{formatDateTime(row.paidAt)}</span>
            </div>
            {row.note && <p className="text-xs text-muted">{row.note}</p>}
            <div className="flex justify-end pt-1">
              <Button size="sm" variant="secondary" onClick={() => setReceiptTarget(row)}>
                <Receipt className="h-3.5 w-3.5" />
                Chek
              </Button>
            </div>
          </div>
        )}
        isLoading={paymentsQuery.isLoading}
        isFetching={paymentsQuery.isFetching}
        isError={paymentsQuery.isError}
        errorMessage={paymentsQuery.error ? parseApiError(paymentsQuery.error).message : undefined}
        onRetry={() => void paymentsQuery.refetch()}
        emptyTitle="To'lovlar topilmadi"
        emptyDescription="Yangi to'lov qabul qiling yoki filtrlarni o'zgartiring."
        emptyAction={
          <Button onClick={() => setReceiveOpen(true)}>
            <Plus className="h-4 w-4" />
            To'lov qabul qilish
          </Button>
        }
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
        open={receiveOpen}
        onOpenChange={setReceiveOpen}
        onCreated={(created) => setReceiptTarget(created)}
      />

      <PaymentReceiptModal
        payment={receiptTarget}
        onClose={() => setReceiptTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        title="To'lovni bekor qilish"
        description={
          cancelTarget
            ? `${cancelTarget.student.fullName} (${formatMoney(cancelTarget.amount)}) to'lovi bekor qilinadi va qarzdorlik qayta hisoblanadi.`
            : ''
        }
        confirmLabel="Bekor qilish"
        variant="danger"
        loading={cancelMutation.isPending}
        onConfirm={() => {
          if (cancelTarget) cancelMutation.mutate(cancelTarget.id);
        }}
      />
    </div>
  );
}
