import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarOff, Lock, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import {
  addCurrentCenterHolidayApi,
  deleteCurrentCenterHolidayApi,
  getCurrentCenterFeaturesApi,
  getCurrentCenterSettingsApi,
  listCurrentCenterHolidaysApi,
  updateCurrentCenterSettingsApi,
} from '@/api/centers.api';
import { handleFormApiError, parseApiError } from '@/api/errors';
import type { CenterHoliday, PaymentModel, TeacherSalaryModel } from '@/api/types';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useUnsavedChangesWarning } from '@/lib/useUnsavedChangesWarning';
import {
  FEATURE_LABELS,
  PAYMENT_MODEL_LABELS,
  TEACHER_SALARY_MODEL_LABELS,
} from '@/lib/enums';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

// Markaz sozlamalari formasi validatsiyasi (CenterSettingsRequest.java asosida)
const settingsSchema = z.object({
  paymentModel: z.enum(['MONTHLY', 'PER_LESSON', 'PER_COURSE']),
  teacherSalaryModel: z.enum(['PERCENT', 'FIXED']),
  lessonDurationMinutes: z.coerce
    .number({ invalid_type_error: "Son bo'lishi kerak" })
    .int()
    .min(30, 'Dars davomiyligi kamida 30 daqiqa')
    .max(300, "Dars davomiyligi ko'pi bilan 300 daqiqa"),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/, 'Valyuta 3 ta bosh harf bo‘lishi kerak (masalan UZS)'),
  lateWeight: z.coerce.number().min(0).max(1),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;

// To'lov modellari uchun qisqa tushuntirishlar
const PAYMENT_MODEL_DESCRIPTIONS: Record<PaymentModel, string> = {
  MONTHLY: "Har oy uchun belgilangan kurs narxi hisoblanadi.",
  PER_LESSON: "O'tilgan har bir dars soniga qarab hisoblanadi.",
  PER_COURSE: "Butun kurs davomiyligi uchun bir martalik summa.",
};

// O'qituvchi oyligi modellari uchun qisqa tushuntirishlar
const SALARY_MODEL_DESCRIPTIONS: Record<TeacherSalaryModel, string> = {
  PERCENT: "Guruh tushumidan belgilangan foiz asosida hisoblanadi.",
  FIXED: "Har oy uchun qat'iy belgilangan oylik summa.",
};

// A-12: Markaz sozlamalari va yoqilgan modullar (faqat o'qish) sahifasi
export function CenterSettingsPage() {
  const queryClient = useQueryClient();
  const [holidayDate, setHolidayDate] = useState('');
  const [holidayName, setHolidayName] = useState('');
  const [holidayError, setHolidayError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CenterHoliday | null>(null);

  const settingsQuery = useQuery({
    queryKey: ['current-center-settings'],
    queryFn: getCurrentCenterSettingsApi,
  });

  const featuresQuery = useQuery({
    queryKey: ['current-center-features'],
    queryFn: getCurrentCenterFeaturesApi,
  });

  const holidaysQuery = useQuery({
    queryKey: ['current-center-holidays'],
    queryFn: listCurrentCenterHolidaysApi,
  });

  const addHolidayMutation = useMutation({
    mutationFn: () =>
      addCurrentCenterHolidayApi({
        holidayDate,
        name: holidayName.trim(),
      }),
    onSuccess: () => {
      toast.success("Bayram / dam olish kuni qo'shildi");
      setHolidayDate('');
      setHolidayName('');
      setHolidayError(null);
      void queryClient.invalidateQueries({ queryKey: ['current-center-holidays'] });
    },
    onError: (err) => setHolidayError(parseApiError(err).message),
  });

  const deleteHolidayMutation = useMutation({
    mutationFn: (id: number) => deleteCurrentCenterHolidayApi(id),
    onSuccess: () => {
      toast.success("Bayram kuni o'chirildi");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['current-center-holidays'] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isDirty },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    mode: 'onBlur',
    defaultValues: {
      paymentModel: 'MONTHLY',
      teacherSalaryModel: 'PERCENT',
      lessonDurationMinutes: 90,
      currency: 'UZS',
      lateWeight: 0.5,
    },
  });

  useUnsavedChangesWarning(isDirty);

  useEffect(() => {
    if (settingsQuery.data) {
      reset(settingsQuery.data);
    }
  }, [settingsQuery.data, reset]);

  const mutation = useMutation({
    mutationFn: (values: SettingsFormValues) =>
      updateCurrentCenterSettingsApi({
        paymentModel: values.paymentModel,
        teacherSalaryModel: values.teacherSalaryModel,
        lessonDurationMinutes: values.lessonDurationMinutes,
        currency: values.currency.trim().toUpperCase(),
        lateWeight: values.lateWeight,
      }),
    onSuccess: () => {
      toast.success('Markaz sozlamalari saqlandi');
      void queryClient.invalidateQueries({ queryKey: ['current-center-settings'] });
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  const currentLateWeight = watch('lateWeight');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Markaz sozlamalari"
        description="To'lov modeli, dars davomiyligi, davomat vazni va faol modullar"
      />

      {settingsQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : settingsQuery.isError ? (
        <ErrorState
          message={parseApiError(settingsQuery.error).message}
          onRetry={() => void settingsQuery.refetch()}
        />
      ) : (
        <form
          onSubmit={handleSubmit((v) => mutation.mutate(v))}
          noValidate
          className="space-y-5"
        >
          {/* 1. To'lov turi (3 ta RadioCard) */}
          <Card className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-text">1. To'lov turi</h2>
              <p className="text-xs text-muted">
                O'quvchilar qarzdorligi qaysi qoida bo'yicha hisoblanishini belgilang.
              </p>
            </div>
            <Controller
              name="paymentModel"
              control={control}
              render={({ field }) => (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {(['MONTHLY', 'PER_LESSON', 'PER_COURSE'] as PaymentModel[]).map((model) => {
                    const selected = field.value === model;
                    return (
                      <label
                        key={model}
                        className={cn(
                          'cursor-pointer rounded-card border p-4 transition-colors',
                          selected
                            ? 'border-emerald-500/50 bg-primary-50'
                            : 'border-border bg-surface-2/40 hover:border-border-hover',
                        )}
                      >
                        <input
                          type="radio"
                          value={model}
                          checked={selected}
                          onChange={() => field.onChange(model)}
                          className="sr-only"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-text">
                            {PAYMENT_MODEL_LABELS[model]}
                          </span>
                          <span
                            className={cn(
                              'h-4 w-4 rounded-full border-2',
                              selected ? 'border-primary-600 bg-primary-600' : 'border-border-hover',
                            )}
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-muted">
                          {PAYMENT_MODEL_DESCRIPTIONS[model]}
                        </p>
                      </label>
                    );
                  })}
                </div>
              )}
            />
          </Card>

          {/* 2. O'qituvchi oyligi modeli */}
          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-text">2. O'qituvchi oyligi modeli</h2>
            <Controller
              name="teacherSalaryModel"
              control={control}
              render={({ field }) => (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(['PERCENT', 'FIXED'] as TeacherSalaryModel[]).map((model) => {
                    const selected = field.value === model;
                    return (
                      <label
                        key={model}
                        className={cn(
                          'cursor-pointer rounded-card border p-4 transition-colors',
                          selected
                            ? 'border-emerald-500/50 bg-primary-50'
                            : 'border-border bg-surface-2/40 hover:border-border-hover',
                        )}
                      >
                        <input
                          type="radio"
                          value={model}
                          checked={selected}
                          onChange={() => field.onChange(model)}
                          className="sr-only"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-text">
                            {TEACHER_SALARY_MODEL_LABELS[model]}
                          </span>
                          <span
                            className={cn(
                              'h-4 w-4 rounded-full border-2',
                              selected ? 'border-primary-600 bg-primary-600' : 'border-border-hover',
                            )}
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-muted">
                          {SALARY_MODEL_DESCRIPTIONS[model]}
                        </p>
                      </label>
                    );
                  })}
                </div>
              )}
            />
          </Card>

          {/* 3-5. Dars davomiyligi, Valyuta, Kech qolish vazni */}
          <Card className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                type="number"
                min={30}
                max={300}
                label="3. Dars davomiyligi (daqiqa)"
                required
                helperText="30 dan 300 daqiqagacha"
                error={errors.lessonDurationMinutes?.message}
                {...register('lessonDurationMinutes')}
              />
              <Input
                label="4. Valyuta"
                required
                maxLength={3}
                placeholder="UZS"
                helperText="3 ta bosh harf (masalan: UZS)"
                error={errors.currency?.message}
                {...register('currency')}
              />
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <label htmlFor="late-weight-slider" className="text-sm font-medium text-text">
                  5. Kech qolish vazni
                </label>
                <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-600 tabular-nums">
                  {Number(currentLateWeight).toFixed(2).replace('.', ',')}
                </span>
              </div>
              <Controller
                name="lateWeight"
                control={control}
                render={({ field }) => (
                  <input
                    id="late-weight-slider"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={field.value}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                    className="w-full accent-primary-600"
                  />
                )}
              />
              <p className="text-xs text-muted">
                Kech qolgan dars davomat foizida qancha hisoblanishi (standart: 0,50).
              </p>
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <Button type="submit" loading={mutation.isPending}>
                <Save className="h-4 w-4" />
                Sozlamalarni saqlash
              </Button>
            </div>
          </Card>
        </form>
      )}

      {/* 6. Modullar (faqat o'qish) */}
      <Card className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-text">6. Markaz modullari</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
              <Lock className="h-3.5 w-3.5" />
              Modulni yoqish uchun platforma egasiga murojaat qiling
            </p>
          </div>
        </div>

        {featuresQuery.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : featuresQuery.isError ? (
          <ErrorState
            message={parseApiError(featuresQuery.error).message}
            onRetry={() => void featuresQuery.refetch()}
          />
        ) : (
          <div className="divide-y divide-border rounded-card border border-border">
            {(featuresQuery.data ?? []).map((item) => {
              const info = FEATURE_LABELS[item.feature];
              return (
                <div
                  key={item.feature}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-medium text-text">{info.label}</div>
                    <div className="text-xs text-muted">{info.description}</div>
                  </div>
                  <Badge variant={item.enabled ? 'success' : 'muted'}>
                    {item.enabled ? 'Yoqilgan' : "O'chiq"}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* 7. Dam olish va bayram kunlari */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-text">
            7. Dam olish va bayram kunlari
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Yangi modul darslari avtomatik yaratilganda yoki jadval surilganda yakshanba va bu yerdagi
            bayram kunlari avtomatik tashlab o&apos;tiladi.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
          <Input
            type="date"
            label="Sana"
            value={holidayDate}
            onChange={(e) => {
              setHolidayDate(e.target.value);
              if (holidayError) setHolidayError(null);
            }}
          />
          <Input
            label="Bayram yoki dam olish nomi"
            placeholder="Masalan: Navro'z bayrami"
            value={holidayName}
            onChange={(e) => {
              setHolidayName(e.target.value);
              if (holidayError) setHolidayError(null);
            }}
          />
          <Button
            type="button"
            loading={addHolidayMutation.isPending}
            onClick={() => {
              if (!holidayDate || !holidayName.trim()) {
                setHolidayError('Sana va bayram nomini kiriting');
                return;
              }
              addHolidayMutation.mutate();
            }}
          >
            <Plus className="h-4 w-4" />
            Bayram qo&apos;shish
          </Button>
        </div>

        {holidayError && (
          <p className="text-xs font-medium text-danger">{holidayError}</p>
        )}

        {holidaysQuery.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : holidaysQuery.isError ? (
          <ErrorState
            message={parseApiError(holidaysQuery.error).message}
            onRetry={() => void holidaysQuery.refetch()}
          />
        ) : (holidaysQuery.data?.length ?? 0) === 0 ? (
          <EmptyState
            icon={<CalendarOff className="h-6 w-6" />}
            title="Hali bayram kunlari kiritilmagan"
            description="Davlat bayramlari yoki markaz dam olish kunlarini qo'shing."
          />
        ) : (
          <div className="divide-y divide-border rounded-card border border-border">
            {holidaysQuery.data!.map((holiday) => (
              <div
                key={holiday.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-text">{holiday.name}</div>
                  <div className="text-xs text-muted tabular-nums">
                    {formatDate(holiday.holidayDate)}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(holiday)}
                  aria-label={`${holiday.name} kunini o'chirish`}
                >
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Bayram kunini o'chirish"
        description={
          deleteTarget
            ? `${deleteTarget.name} (${formatDate(deleteTarget.holidayDate)}) ro'yxatdan o'chirilsinmi?`
            : ''
        }
        confirmLabel="O'chirish"
        variant="danger"
        loading={deleteHolidayMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteHolidayMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
