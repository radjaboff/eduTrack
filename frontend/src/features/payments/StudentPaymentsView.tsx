import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Receipt } from 'lucide-react';
import { parseApiError } from '@/api/errors';
import { getStudentDebtApi, getStudentPaymentsApi } from '@/api/payments.api';
import type { Payment } from '@/api/types.planned';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { PAYMENT_METHOD_LABELS, PAYMENT_MODEL_LABELS } from '@/lib/enums';
import { formatDateTime, formatMoney } from '@/lib/format';
import { PaymentReceiptModal } from './PaymentReceiptModal';
import { ReceivePaymentModal } from './ReceivePaymentModal';

interface StudentPaymentsViewProps {
  studentId: number;
  canReceivePayment?: boolean;
}

// St-08, A-03 va P-02 uchun umumiy O'quvchi qarzi va to'lovlar tarixi ko'rinishi
export function StudentPaymentsView({
  studentId,
  canReceivePayment = false,
}: StudentPaymentsViewProps) {
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [receiptTarget, setReceiptTarget] = useState<Payment | null>(null);

  const debtQuery = useQuery({
    queryKey: ['student-debt', studentId],
    queryFn: () => getStudentDebtApi(studentId),
    enabled: Number.isFinite(studentId) && studentId > 0,
  });

  const paymentsQuery = useQuery({
    queryKey: ['student-payments', studentId],
    queryFn: () => getStudentPaymentsApi(studentId),
    enabled: Number.isFinite(studentId) && studentId > 0,
  });

  if (debtQuery.isLoading || paymentsQuery.isLoading) {
    return <Skeleton className="h-56 w-full" />;
  }

  if (debtQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(debtQuery.error).message}
        onRetry={() => void debtQuery.refetch()}
      />
    );
  }

  if (paymentsQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(paymentsQuery.error).message}
        onRetry={() => void paymentsQuery.refetch()}
      />
    );
  }

  const debt = debtQuery.data;
  const payments = paymentsQuery.data;
  const currency = debt?.currency ?? 'UZS';
  const totalDebt = debt?.totalDebt ?? 0;

  return (
    <div className="space-y-4">
      {canReceivePayment && (
        <div className="flex justify-end">
          <Button onClick={() => setReceiveOpen(true)}>
            <Plus className="h-4 w-4" />
            To'lov qabul qilish
          </Button>
        </div>
      )}

      {/* Umumiy qarz kartasi (qizil / yashil To'langan / Oldindan to'langan) */}
      {debt && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-muted">Umumiy balans holati</div>
              <div className="mt-1 flex items-center gap-2">
                {totalDebt > 0 ? (
                  <>
                    <span className="text-2xl font-semibold text-danger tabular-nums">
                      {formatMoney(totalDebt, currency)}
                    </span>
                    <Badge variant="danger">Qarz</Badge>
                  </>
                ) : totalDebt === 0 ? (
                  <>
                    <span className="text-2xl font-semibold text-success tabular-nums">
                      {formatMoney(0, currency)}
                    </span>
                    <Badge variant="success">✓ To'langan</Badge>
                  </>
                ) : (
                  <>
                    <span className="text-2xl font-semibold text-success tabular-nums">
                      {formatMoney(Math.abs(totalDebt), currency)}
                    </span>
                    <Badge variant="success">Oldindan to'langan</Badge>
                  </>
                )}
              </div>
            </div>

            <div className="flex gap-6 text-xs tabular-nums">
              <div>
                <div className="text-muted">Kutilgan</div>
                <div className="font-semibold text-text">{formatMoney(debt.totalExpected, currency)}</div>
              </div>
              <div>
                <div className="text-muted">To'langan</div>
                <div className="font-semibold text-success">{formatMoney(debt.totalPaid, currency)}</div>
              </div>
            </div>
          </div>

          {debt.groups.length > 0 && (
            <div className="divide-y divide-border rounded-card border border-border">
              {debt.groups.map((g) => (
                <div
                  key={g.groupId}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div>
                    <div className="font-medium text-text">{g.groupName}</div>
                    <div className="text-xs text-muted">
                      {g.courseName} · {PAYMENT_MODEL_LABELS[g.paymentModel]}
                    </div>
                  </div>
                  <div className="text-right text-xs tabular-nums">
                    <div className="text-muted">
                      Kutilgan: {formatMoney(g.expected, currency)} · To'langan:{' '}
                      {formatMoney(g.paid, currency)}
                    </div>
                    <div
                      className={
                        g.debt > 0
                          ? 'font-semibold text-danger'
                          : 'font-semibold text-success'
                      }
                    >
                      {g.debt > 0
                        ? `Qarz: ${formatMoney(g.debt, currency)}`
                        : g.debt === 0
                          ? "To'langan"
                          : `Oldindan: ${formatMoney(Math.abs(g.debt), currency)}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* To'lovlar tarixi */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-text">To'lovlar tarixi</h3>
        {(payments?.items.length ?? 0) === 0 ? (
          <EmptyState title="Hali to'lovlar yo'q" />
        ) : (
          <Card className="p-0 overflow-hidden">
            <div className="divide-y divide-border">
              {payments!.items.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-text tabular-nums">
                        {formatMoney(p.amount, currency)}
                      </span>
                      <Badge variant="info">{PAYMENT_METHOD_LABELS[p.method]}</Badge>
                    </div>
                    <div className="mt-0.5 text-xs text-muted">
                      {p.group.name}
                      {p.note ? ` · ${p.note}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted tabular-nums">
                      {formatDateTime(p.paidAt)}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-label={`#${p.id} kvitansiyasini ko'rish`}
                      onClick={() => setReceiptTarget(p)}
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      Chek
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {canReceivePayment && (
        <ReceivePaymentModal
          open={receiveOpen}
          onOpenChange={setReceiveOpen}
          defaultStudentId={studentId}
          onCreated={(created) => setReceiptTarget(created)}
        />
      )}

      <PaymentReceiptModal
        payment={receiptTarget}
        onClose={() => setReceiptTarget(null)}
      />
    </div>
  );
}
