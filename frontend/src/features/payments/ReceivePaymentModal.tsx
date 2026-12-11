import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { listStudentGroupsApi } from '@/api/enrollments.api';
import { handleFormApiError } from '@/api/errors';
import { createPaymentApi, getStudentDebtApi } from '@/api/payments.api';
import type { PaymentMethod } from '@/api/types';
import type { Payment } from '@/api/types.planned';
import { listUsersApi } from '@/api/users.api';
import { Combobox } from '@/components/shared/Combobox';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { PAYMENT_METHOD_LABELS } from '@/lib/enums';
import { formatMoney, formatPhone, tashkentDateTimeToUtcIso } from '@/lib/format';

// To'lov qabul qilish formasi validatsiyasi (TZ 12.5)
const paymentSchema = z.object({
  studentId: z.coerce.number().min(1, "O'quvchi tanlanishi shart"),
  groupId: z.coerce.number().min(1, 'Guruh tanlanishi shart'),
  amount: z.coerce
    .number({ invalid_type_error: "Summa son bo'lishi kerak" })
    .min(1, 'Summa 0 dan katta bo‘lishi kerak'),
  method: z.enum(['CASH', 'CARD', 'TRANSFER']),
  paidAtLocal: z.string().optional(),
  note: z.string().trim().max(255, 'Izoh 255 belgidan oshmasligi kerak').optional(),
});
type PaymentFormValues = z.infer<typeof paymentSchema>;

// Hozirgi Toshkent vaqtini datetime-local formatida beradi
function currentTashkentDateTimeLocal(): string {
  const now = new Date(Date.now() + 5 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 16);
}

interface ReceivePaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultStudentId?: number;
  defaultGroupId?: number;
  onCreated?: (payment: Payment) => void;
}

// A-09, A-10 va A-03 uchun umumiy To'lov qabul qilish modali
export function ReceivePaymentModal({
  open,
  onOpenChange,
  defaultStudentId,
  defaultGroupId,
  onCreated,
}: ReceivePaymentModalProps) {
  const queryClient = useQueryClient();
  const [studentSearch, setStudentSearch] = useState('');

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    mode: 'onBlur',
    defaultValues: {
      studentId: defaultStudentId ?? 0,
      groupId: defaultGroupId ?? 0,
      amount: 0,
      method: 'CASH',
      paidAtLocal: currentTashkentDateTimeLocal(),
      note: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        studentId: defaultStudentId ?? 0,
        groupId: defaultGroupId ?? 0,
        amount: 0,
        method: 'CASH',
        paidAtLocal: currentTashkentDateTimeLocal(),
        note: '',
      });
    }
  }, [open, defaultStudentId, defaultGroupId, reset]);

  const selectedStudentId = watch('studentId');
  const selectedGroupId = watch('groupId');

  const studentsQuery = useQuery({
    queryKey: ['users', { role: 'STUDENT', search: studentSearch, size: 20 }],
    queryFn: () =>
      listUsersApi({
        role: 'STUDENT',
        search: studentSearch || undefined,
        status: 'ACTIVE',
        size: 20,
      }),
    enabled: open && !defaultStudentId,
  });

  const studentGroupsQuery = useQuery({
    queryKey: ['student-groups', selectedStudentId],
    queryFn: () => listStudentGroupsApi(selectedStudentId),
    enabled: open && selectedStudentId > 0,
  });

  const debtQuery = useQuery({
    queryKey: ['student-debt', selectedStudentId, selectedGroupId],
    queryFn: () => getStudentDebtApi(selectedStudentId, selectedGroupId),
    enabled: open && selectedStudentId > 0 && selectedGroupId > 0,
  });

  const mutation = useMutation({
    mutationFn: (values: PaymentFormValues) =>
      createPaymentApi({
        studentId: values.studentId,
        groupId: values.groupId,
        amount: values.amount,
        method: values.method as PaymentMethod,
        paidAt: values.paidAtLocal
          ? tashkentDateTimeToUtcIso(values.paidAtLocal)
          : undefined,
        note: values.note?.trim() || undefined,
      }),
    onSuccess: (created) => {
      toast.success("To'lov qabul qilindi");
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
      void queryClient.invalidateQueries({ queryKey: ['debtors'] });
      void queryClient.invalidateQueries({ queryKey: ['student-payments'] });
      void queryClient.invalidateQueries({ queryKey: ['student-debt'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onOpenChange(false);
      onCreated?.(created);
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  const currentGroupDebt = debtQuery.data?.groups.find((g) => g.groupId === selectedGroupId);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="To'lov qabul qilish"
      footer={
        <>
          <Button variant="secondary" disabled={mutation.isPending} onClick={() => onOpenChange(false)}>
            Bekor qilish
          </Button>
          <Button type="submit" form="receive-payment-form" loading={mutation.isPending}>
            Saqlash
          </Button>
        </>
      }
    >
      <form
        id="receive-payment-form"
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        noValidate
        className="space-y-4"
      >
        {!defaultStudentId && (
          <Controller
            name="studentId"
            control={control}
            render={({ field }) => (
              <Combobox
                label="O'quvchi"
                required
                placeholder="O'quvchi ismi yoki telefonini qidiring..."
                value={field.value ? String(field.value) : ''}
                onChange={(val) => {
                  const id = Number(val) || 0;
                  field.onChange(id);
                  setValue('groupId', 0);
                }}
                onSearchChange={setStudentSearch}
                isLoading={studentsQuery.isFetching}
                error={errors.studentId?.message}
                options={(studentsQuery.data?.content ?? []).map((st) => ({
                  value: String(st.id),
                  label: `${st.firstName} ${st.lastName}`,
                  description: formatPhone(st.phone),
                }))}
              />
            )}
          />
        )}

        <Select
          label="Guruh"
          required
          disabled={!selectedStudentId}
          placeholder="O'quvchi guruhini tanlang..."
          error={errors.groupId?.message}
          options={(studentGroupsQuery.data ?? []).map((sg) => ({
            value: String(sg.group.id),
            label: `${sg.group.name} (${sg.group.courseName})`,
          }))}
          {...register('groupId')}
        />

        {currentGroupDebt && (
          <div className="rounded-control border border-border bg-bg p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted">Joriy qarz:</span>
              <div className="flex items-center gap-2">
                <span
                  className={
                    currentGroupDebt.debt > 0
                      ? 'font-semibold text-danger tabular-nums'
                      : 'font-semibold text-success tabular-nums'
                  }
                >
                  {currentGroupDebt.debt > 0
                    ? formatMoney(currentGroupDebt.debt, debtQuery.data?.currency)
                    : currentGroupDebt.debt === 0
                      ? "To'langan"
                      : `Oldindan to'langan (${formatMoney(Math.abs(currentGroupDebt.debt), debtQuery.data?.currency)})`}
                </span>
                {currentGroupDebt.debt > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setValue('amount', currentGroupDebt.debt, { shouldValidate: true })
                    }
                    className="rounded-control border border-primary-600/40 bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-sky-300 hover:bg-primary-100 transition-colors"
                  >
                    Qarzni to'ldirish
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            type="number"
            min={1}
            step="1000"
            label="Summa"
            required
            error={errors.amount?.message}
            {...register('amount')}
          />
          <Select
            label="To'lov usuli"
            required
            error={errors.method?.message}
            options={(['CASH', 'CARD', 'TRANSFER'] as PaymentMethod[]).map((m) => ({
              value: m,
              label: PAYMENT_METHOD_LABELS[m],
            }))}
            {...register('method')}
          />
        </div>

        <Input
          type="datetime-local"
          label="To'lov vaqti (Toshkent vaqti)"
          error={errors.paidAtLocal?.message}
          {...register('paidAtLocal')}
        />

        <Input
          label="Izoh"
          placeholder="Masalan: Dekabr oyi to'lovi"
          error={errors.note?.message}
          {...register('note')}
        />
      </form>
    </Modal>
  );
}
