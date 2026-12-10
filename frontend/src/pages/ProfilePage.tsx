import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { changePasswordApi, getMeApi } from '@/api/auth.api';
import { handleFormApiError, parseApiError } from '@/api/errors';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState } from '@/components/shared/StateBlocks';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { ROLE_LABELS } from '@/lib/enums';
import { formatPhone } from '@/lib/format';

// Parolni o'zgartirish formasi validatsiyasi (TZ 12.1)
const passwordChangeSchema = z
  .object({
    currentPassword: z.string().trim().min(1, 'Joriy parol kiritilishi shart'),
    newPassword: z
      .string()
      .trim()
      .min(8, "Yangi parol kamida 8 belgidan iborat bo'lishi kerak")
      .max(72, 'Yangi parol 72 belgidan oshmasligi kerak'),
    confirmPassword: z.string().trim().min(1, 'Tasdiqlash parolini kiriting'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Parollar bir xil emas',
    path: ['confirmPassword'],
  });

type PasswordChangeFormValues = z.infer<typeof passwordChangeSchema>;

// C-02: Foydalanuvchi profili va parolni o'zgartirish sahifasi
export function ProfilePage() {
  const { logout } = useAuth();

  const meQuery = useQuery({
    queryKey: ['auth-me'],
    queryFn: getMeApi,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<PasswordChangeFormValues>({
    resolver: zodResolver(passwordChangeSchema),
    mode: 'onBlur',
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: PasswordChangeFormValues) =>
      changePasswordApi({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: async () => {
      toast.success('Parol yangilandi. Qayta kiring.');
      reset();
      await logout();
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  return (
    <div className="space-y-5">
      <PageHeader title="Profil" description="Shaxsiy ma'lumotlar va parol xavfsizligi" />

      {meQuery.isLoading ? (
        <Skeleton className="h-36 w-full max-w-2xl" />
      ) : meQuery.isError ? (
        <ErrorState
          message={parseApiError(meQuery.error).message}
          onRetry={() => void meQuery.refetch()}
        />
      ) : meQuery.data ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card className="flex items-center gap-4 self-start">
            <Avatar
              id={meQuery.data.id}
              firstName={meQuery.data.firstName}
              lastName={meQuery.data.lastName}
              size="lg"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-text">
                  {meQuery.data.firstName} {meQuery.data.lastName}
                </h2>
                <Badge variant="primary">{ROLE_LABELS[meQuery.data.role]}</Badge>
              </div>
              <p className="text-sm text-muted tabular-nums">{formatPhone(meQuery.data.phone)}</p>
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary-600" />
              <h2 className="text-base font-semibold text-text">Parolni o'zgartirish</h2>
            </div>
            <p className="text-xs text-muted">
              Parol o'zgartirilgach barcha faol sessiyalar bekor qilinadi va qayta kirishingiz kerak bo'ladi.
            </p>

            <form
              onSubmit={handleSubmit((v) => mutation.mutate(v))}
              noValidate
              className="space-y-4"
            >
              <PasswordInput
                label="Joriy parol"
                required
                error={errors.currentPassword?.message}
                {...register('currentPassword')}
              />
              <PasswordInput
                label="Yangi parol"
                required
                placeholder="8–72 belgi"
                error={errors.newPassword?.message}
                {...register('newPassword')}
              />
              <PasswordInput
                label="Yangi parolni tasdiqlang"
                required
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
              <div className="flex justify-end">
                <Button type="submit" loading={mutation.isPending}>
                  Parolni yangilash
                </Button>
              </div>
            </form>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
